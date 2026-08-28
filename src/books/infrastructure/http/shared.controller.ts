import { Controller, Get, Inject, Param } from '@nestjs/common';
import { FindSharedBookUseCase } from '../../application/find-shared-book.usecase';
import { CATALOG_REPOSITORY, CatalogRepository } from '../../../catalog/domain/catalog.repository';
import { toDetail } from './book.presenter';

/** Vista publica de solo lectura de un enlace compartido (SPEC CA-32). */
@Controller('shared')
export class SharedController {
  constructor(
    private readonly findShared: FindSharedBookUseCase,
    @Inject(CATALOG_REPOSITORY) private readonly catalog: CatalogRepository,
  ) {}

  @Get(':token')
  async show(@Param('token') token: string) {
    const book = await this.findShared.execute(token);
    const categories = await this.catalog.findCategoriesByIds(book.toSnapshot().categoryIds);
    return toDetail(book, categories);
  }
}
