import { Controller, Get, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/postgres.provider';

@Controller()
export class HealthController {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  @Get('health')
  liveness() {
    return { status: 'ok' };
  }

  @Get('health/ready')
  async readiness() {
    await this.pool.query('SELECT 1');
    return { status: 'ready' };
  }
}
