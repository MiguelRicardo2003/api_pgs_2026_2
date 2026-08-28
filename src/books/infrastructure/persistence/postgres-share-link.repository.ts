import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../../../shared/database/postgres.provider';
import { ShareLinkRepository } from '../../domain/share-link.repository';

@Injectable()
export class PostgresShareLinkRepository implements ShareLinkRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(bookId: number, token: string, expiresAt: Date): Promise<void> {
    await this.pool.query(
      `INSERT INTO enlaces_compartidos (id_libro, token, expira_en) VALUES ($1, $2, $3)`,
      [bookId, token, expiresAt],
    );
  }

  /** Un token caducado o revocado simplemente no se encuentra: el caso de uso decide el 410. */
  async findActiveByToken(token: string): Promise<{ bookId: number } | null> {
    const { rows } = await this.pool.query<{ id_libro: number }>(
      `SELECT id_libro FROM enlaces_compartidos
        WHERE token = $1 AND revocado_en IS NULL AND expira_en > now()`,
      [token],
    );
    return rows[0] ? { bookId: rows[0].id_libro } : null;
  }

  async revokeAllForBook(bookId: number): Promise<void> {
    await this.pool.query(
      `UPDATE enlaces_compartidos SET revocado_en = now()
        WHERE id_libro = $1 AND revocado_en IS NULL`,
      [bookId],
    );
  }
}
