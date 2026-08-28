import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Book } from '../../domain/book';
import { CATALOG_REPOSITORY, CatalogRepository } from '../../../catalog/domain/catalog.repository';
import { CreateBookUseCase } from '../../application/create-book.usecase';
import { UpdateBookUseCase } from '../../application/update-book.usecase';
import { PublishBookUseCase } from '../../application/publish-book.usecase';
import { UnpublishBookUseCase } from '../../application/unpublish-book.usecase';
import { DeleteBookUseCase } from '../../application/delete-book.usecase';
import { FindBookUseCase } from '../../application/find-book.usecase';
import { SearchCatalogUseCase } from '../../application/search-catalog.usecase';
import { ListManagedBooksUseCase } from '../../application/list-managed-books.usecase';
import { ListFeaturedUseCase } from '../../application/list-featured.usecase';
import { SetFavoriteUseCase } from '../../application/set-favorite.usecase';
import { SetFeaturedUseCase } from '../../application/set-featured.usecase';
import { UploadCoverUseCase } from '../../application/upload-cover.usecase';
import { ShareBookUseCase } from '../../application/share-book.usecase';
import { CatalogQueryDto, CreateBookDto, ManageQueryDto, UpdateBookDto } from './dto/book.dto';
import { toDetail, toSummary } from './book.presenter';

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';

/**
 * Adaptador HTTP. No contiene reglas de negocio: traduce peticion -> caso de uso ->
 * payload. Si aparece un `if` de negocio aqui, esta en la capa equivocada.
 */
@Controller('books')
export class BooksController {
  constructor(
    private readonly createBook: CreateBookUseCase,
    private readonly updateBook: UpdateBookUseCase,
    private readonly publishBook: PublishBookUseCase,
    private readonly unpublishBook: UnpublishBookUseCase,
    private readonly deleteBook: DeleteBookUseCase,
    private readonly findBook: FindBookUseCase,
    private readonly searchCatalog: SearchCatalogUseCase,
    private readonly listManaged: ListManagedBooksUseCase,
    private readonly listFeatured: ListFeaturedUseCase,
    private readonly setFavorite: SetFavoriteUseCase,
    private readonly setFeatured: SetFeaturedUseCase,
    private readonly uploadCover: UploadCoverUseCase,
    private readonly shareBook: ShareBookUseCase,
    @Inject(CATALOG_REPOSITORY) private readonly catalog: CatalogRepository,
  ) {}

  // Las rutas literales van ANTES de :id, o 'featured' se interpretaria como un id.

  @Get('featured')
  async featured() {
    const books = await this.listFeatured.execute();
    return { items: books.map(toSummary) };
  }

  @Get('manage')
  async manage(@Query() query: ManageQueryDto) {
    const result = await this.listManaged.execute(query.status, query.page, query.limit);
    return { ...result, items: result.items.map(toSummary) };
  }

  @Get()
  async search(@Query() query: CatalogQueryDto) {
    const result = await this.searchCatalog.execute(query);
    return { ...result, items: result.items.map(toSummary) };
  }

  @Get(':id')
  async detail(@Param('id', ParseIntPipe) id: number) {
    return this.present(await this.findBook.execute(id));
  }

  @Post()
  async create(@Body() dto: CreateBookDto) {
    return this.present(await this.createBook.execute(dto));
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookDto) {
    return this.present(await this.updateBook.execute(id, dto));
  }

  @Post(':id/publish')
  @HttpCode(200)
  async publish(@Param('id', ParseIntPipe) id: number) {
    return this.present(await this.publishBook.execute(id));
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  async unpublish(@Param('id', ParseIntPipe) id: number) {
    return this.present(await this.unpublishBook.execute(id));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.deleteBook.execute(id);
  }

  @Post(':id/cover')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file'))
  async cover(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string },
  ) {
    const book = await this.uploadCover.execute(id, {
      buffer: file.buffer,
      originalName: file.originalname,
      declaredMimeType: file.mimetype,
    });
    return { cover: toSummary(book).cover };
  }

  @Put(':id/favorite')
  @HttpCode(204)
  async favorite(@Param('id', ParseIntPipe) id: number) {
    await this.setFavorite.execute(id, true);
  }

  @Delete(':id/favorite')
  @HttpCode(204)
  async unfavorite(@Param('id', ParseIntPipe) id: number) {
    await this.setFavorite.execute(id, false);
  }

  @Put(':id/featured')
  @HttpCode(204)
  async feature(@Param('id', ParseIntPipe) id: number) {
    await this.setFeatured.execute(id, true);
  }

  @Delete(':id/featured')
  @HttpCode(204)
  async unfeature(@Param('id', ParseIntPipe) id: number) {
    await this.setFeatured.execute(id, false);
  }

  @Post(':id/share')
  async share(@Param('id', ParseIntPipe) id: number) {
    const { token, expiresAt } = await this.shareBook.execute(id);
    return {
      token,
      url: `${PUBLIC_BASE_URL}/api/v1/shared/${token}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Resuelve los nombres de categoria en una sola consulta antes de presentar. */
  private async present(book: Book) {
    const categories = await this.catalog.findCategoriesByIds(book.toSnapshot().categoryIds);
    return toDetail(book, categories);
  }
}
