import { Controller, Get, Inject, Query } from '@nestjs/common';
import { CATALOG_REPOSITORY, CatalogRepository } from '../domain/catalog.repository';

@Controller()
export class CatalogController {
  constructor(@Inject(CATALOG_REPOSITORY) private readonly catalog: CatalogRepository) {}

  @Get('categories')
  async categories() {
    return { items: await this.catalog.listCategories() };
  }

  @Get('languages')
  async languages() {
    return { items: await this.catalog.listLanguages() };
  }

  @Get('publishers')
  async publishers(@Query('q') q?: string) {
    return { items: await this.catalog.listPublishers(q) };
  }
}
