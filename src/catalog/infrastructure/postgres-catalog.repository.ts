import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../shared/database/postgres.provider';
import { Category, CatalogRepository } from '../domain/catalog.repository';

type CategoryRow = { id_categoria: number; slug: string; nombre: string };

const toCategory = (row: CategoryRow): Category => ({
  id: row.id_categoria,
  slug: row.slug,
  name: row.nombre,
});

@Injectable()
export class PostgresCatalogRepository implements CatalogRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async listCategories(): Promise<Category[]> {
    const { rows } = await this.pool.query<CategoryRow>(
      `SELECT id_categoria, slug, nombre FROM categorias ORDER BY orden ASC, nombre ASC`,
    );
    return rows.map(toCategory);
  }

  async findCategoriesByIds(ids: number[]): Promise<Category[]> {
    if (ids.length === 0) return [];
    const { rows } = await this.pool.query<CategoryRow>(
      `SELECT id_categoria, slug, nombre FROM categorias
        WHERE id_categoria = ANY($1::int[]) ORDER BY orden ASC`,
      [ids],
    );
    return rows.map(toCategory);
  }

  async listLanguages(): Promise<string[]> {
    const { rows } = await this.pool.query<{ nombre: string }>(
      `SELECT nombre FROM idiomas ORDER BY nombre ASC`,
    );
    return rows.map((row) => row.nombre);
  }

  async listPublishers(search?: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ nombre: string }>(
      `SELECT nombre FROM editoriales
        WHERE $1::text IS NULL OR nombre ILIKE '%' || $1 || '%'
        ORDER BY nombre ASC`,
      [search ?? null],
    );
    return rows.map((row) => row.nombre);
  }
}
