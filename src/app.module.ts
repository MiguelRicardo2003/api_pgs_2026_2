import { Module } from '@nestjs/common';
import { DatabaseModule } from './shared/database/postgres.provider';
import { BooksModule } from './books/books.module';
import { CatalogModule } from './catalog/catalog.module';
import { HealthController } from './shared/http/health.controller';

@Module({
  imports: [DatabaseModule, CatalogModule, BooksModule],
  controllers: [HealthController],
})
export class AppModule {}
