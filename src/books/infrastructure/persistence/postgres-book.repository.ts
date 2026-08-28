import { Inject, Injectable } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { PG_POOL } from '../../../shared/database/postgres.provider';
import { Book } from '../../domain/book';
import { BookStatus } from '../../domain/book-status';
import { BookRepository, CatalogQuery, ManageQuery } from '../../domain/book.repository';
import { DuplicateIsbnError, InvalidFieldError } from '../../domain/book.errors';
import { Paginated } from '../../../shared/domain/paginated';
import { BookRow, WRITABLE_COLUMNS, toColumns, toDomain } from './book.mapper';

/** Agrega las categorias en una sola consulta: evita el N+1 exigido en SPEC §10. */
const SELECT_BOOK = `
  SELECT l.*,
         COALESCE(
           array_agg(lc.id_categoria) FILTER (WHERE lc.id_categoria IS NOT NULL),
           '{}'
         ) AS categorias
  FROM libros l
  LEFT JOIN libro_categorias lc ON lc.id_libro = l.id_libro
`;

@Injectable()
export class PostgresBookRepository implements BookRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findById(id: number): Promise<Book | null> {
    const { rows } = await this.pool.query<BookRow>(
      `${SELECT_BOOK} WHERE l.id_libro = $1 AND l.eliminado_en IS NULL GROUP BY l.id_libro`,
      [id],
    );
    return rows[0] ? toDomain(rows[0]) : null;
  }

  async findByNormalizedIsbn(normalizedIsbn: string): Promise<Book | null> {
    const { rows } = await this.pool.query<BookRow>(
      `${SELECT_BOOK}
        WHERE replace(replace(l.isbn, '-', ''), ' ', '') = $1
          AND l.eliminado_en IS NULL
        GROUP BY l.id_libro`,
      [normalizedIsbn],
    );
    return rows[0] ? toDomain(rows[0]) : null;
  }

  async searchCatalog(query: CatalogQuery): Promise<Paginated<Book>> {
    const where: string[] = [`l.eliminado_en IS NULL`, `l.estado = 'publicado'`];
    const params: unknown[] = [];

    if (query.text) {
      params.push(query.text);
      where.push(`l.busqueda @@ plainto_tsquery('es_unaccent', $${params.length})`);
    }
    if (query.categoryId !== undefined) {
      params.push(query.categoryId);
      const idx = params.length;
      where.push(`EXISTS (
        SELECT 1 FROM libro_categorias f WHERE f.id_libro = l.id_libro AND f.id_categoria = $${idx}
      )`);
    }
    if (query.language) {
      params.push(query.language);
      where.push(`l.idioma = $${params.length}`);
    }
    if (query.publisher) {
      params.push(query.publisher);
      where.push(`l.editorial = $${params.length}`);
    }

    // El id_libro final garantiza un orden estable entre paginas (SPEC CA-27).
    const order =
      query.sort === 'title'
        ? `l.titulo ASC, l.id_libro ASC`
        : query.sort === 'featured'
          ? `l.es_destacado DESC, l.orden_destacado ASC NULLS LAST, l.fecha_publicacion DESC NULLS LAST, l.id_libro ASC`
          : `l.fecha_publicacion DESC NULLS LAST, l.id_libro ASC`;

    return this.paginate(where.join(' AND '), params, order, query.page, query.limit);
  }

  async listManaged(query: ManageQuery): Promise<Paginated<Book>> {
    const where: string[] = [`l.eliminado_en IS NULL`];
    const params: unknown[] = [];

    if (query.status) {
      params.push(query.status === BookStatus.Published ? 'publicado' : 'borrador');
      where.push(`l.estado = $${params.length}`);
    }

    return this.paginate(
      where.join(' AND '),
      params,
      `l.actualizado_en DESC, l.id_libro ASC`,
      query.page,
      query.limit,
    );
  }

  async findFeatured(limit: number): Promise<Book[]> {
    const { rows } = await this.pool.query<BookRow>(
      `${SELECT_BOOK}
        WHERE l.eliminado_en IS NULL AND l.estado = 'publicado' AND l.es_destacado = true
        GROUP BY l.id_libro
        ORDER BY l.orden_destacado ASC
        LIMIT $1`,
      [limit],
    );
    return rows.map(toDomain);
  }

  async nextFeaturedPosition(): Promise<number> {
    const { rows } = await this.pool.query<{ next: number }>(
      `SELECT COALESCE(MAX(orden_destacado), 0) + 1 AS next
         FROM libros WHERE es_destacado = true AND eliminado_en IS NULL`,
    );
    return rows[0]?.next ?? 1;
  }

  async save(book: Book): Promise<Book> {
    const snapshot = book.toSnapshot();
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const id = snapshot.id === null
        ? await this.insert(client, book)
        : await this.updateRow(client, snapshot.id, book);

      await this.syncCategories(client, id, snapshot.categoryIds);
      await client.query('COMMIT');

      const saved = await this.findById(id);
      return saved!;
    } catch (error) {
      await client.query('ROLLBACK');
      throw this.translate(error, book);
    } finally {
      client.release();
    }
  }

  async softDelete(id: number): Promise<void> {
    await this.pool.query(
      `UPDATE libros
          SET eliminado_en = now(), es_destacado = false, orden_destacado = NULL
        WHERE id_libro = $1 AND eliminado_en IS NULL`,
      [id],
    );
  }

  // --- privados -------------------------------------------------------------

  private async paginate(
    where: string,
    params: unknown[],
    order: string,
    page: number,
    limit: number,
  ): Promise<Paginated<Book>> {
    const countResult = await this.pool.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM libros l WHERE ${where}`,
      params,
    );

    const { rows } = await this.pool.query<BookRow>(
      `${SELECT_BOOK} WHERE ${where}
        GROUP BY l.id_libro
        ORDER BY ${order}
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    );

    return {
      items: rows.map(toDomain),
      page,
      limit,
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  }

  private async insert(client: PoolClient, book: Book): Promise<number> {
    const values = toColumns(book.toSnapshot());
    const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

    const { rows } = await client.query<{ id_libro: number }>(
      `INSERT INTO libros (${WRITABLE_COLUMNS.join(', ')})
       VALUES (${placeholders})
       RETURNING id_libro`,
      values,
    );
    return rows[0].id_libro;
  }

  private async updateRow(client: PoolClient, id: number, book: Book): Promise<number> {
    const values = toColumns(book.toSnapshot());
    const assignments = WRITABLE_COLUMNS.map((col, i) => `${col} = $${i + 1}`).join(', ');

    await client.query(
      `UPDATE libros SET ${assignments}, actualizado_en = now()
        WHERE id_libro = $${values.length + 1} AND eliminado_en IS NULL`,
      [...values, id],
    );
    return id;
  }

  private async syncCategories(
    client: PoolClient,
    bookId: number,
    categoryIds: number[],
  ): Promise<void> {
    await client.query(`DELETE FROM libro_categorias WHERE id_libro = $1`, [bookId]);
    if (categoryIds.length === 0) return;

    await client.query(
      `INSERT INTO libro_categorias (id_libro, id_categoria)
       SELECT $1, unnest($2::int[])`,
      [bookId, categoryIds],
    );
  }

  /**
   * Traduce errores del motor a errores de dominio. Las restricciones de base son la red
   * de seguridad (SPEC §10): si saltan, el caso de uso debe recibir el mismo error que
   * habria producido la validacion previa, no un fallo opaco de driver.
   */
  private translate(error: unknown, book: Book): unknown {
    const pgError = error as { code?: string; constraint?: string };

    if (pgError.code === '23505' && pgError.constraint === 'libros_isbn_uq') {
      return new DuplicateIsbnError(book.normalizedIsbn ?? '');
    }
    if (pgError.code === '23503') {
      const field = pgError.constraint?.includes('idioma') ? 'language' : 'publisher';
      return new InvalidFieldError(
        field,
        field === 'language'
          ? 'El idioma indicado no existe'
          : 'Debe corresponder a una editorial válida',
        'NOT_FOUND',
      );
    }
    return error;
  }
}
