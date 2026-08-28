import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';

export const PG_POOL = Symbol('PgPool');

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: (): Pool =>
        new Pool({
          connectionString:
            process.env.DATABASE_URL ?? 'postgres://smd:smd@localhost:5432/smd_library',
          max: 10,
        }),
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule {}
