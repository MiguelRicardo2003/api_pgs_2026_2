import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { BOOK_REPOSITORY } from './domain/book.repository';
import { COVER_STORAGE } from './domain/cover-storage';
import { SHARE_LINK_REPOSITORY } from './domain/share-link.repository';
import { PostgresBookRepository } from './infrastructure/persistence/postgres-book.repository';
import { PostgresShareLinkRepository } from './infrastructure/persistence/postgres-share-link.repository';
import { LocalCoverStorage } from './infrastructure/storage/local-cover.storage';
import { BooksController } from './infrastructure/http/books.controller';
import { SharedController } from './infrastructure/http/shared.controller';
import { CreateBookUseCase } from './application/create-book.usecase';
import { UpdateBookUseCase } from './application/update-book.usecase';
import { PublishBookUseCase } from './application/publish-book.usecase';
import { UnpublishBookUseCase } from './application/unpublish-book.usecase';
import { DeleteBookUseCase } from './application/delete-book.usecase';
import { FindBookUseCase } from './application/find-book.usecase';
import { SearchCatalogUseCase } from './application/search-catalog.usecase';
import { ListManagedBooksUseCase } from './application/list-managed-books.usecase';
import { ListFeaturedUseCase } from './application/list-featured.usecase';
import { SetFavoriteUseCase } from './application/set-favorite.usecase';
import { SetFeaturedUseCase } from './application/set-featured.usecase';
import { UploadCoverUseCase } from './application/upload-cover.usecase';
import { ShareBookUseCase } from './application/share-book.usecase';
import { FindSharedBookUseCase } from './application/find-shared-book.usecase';

/**
 * Raiz de composicion del modulo: el UNICO sitio donde los puertos se atan a sus
 * adaptadores. Sustituir Postgres o el disco local se hace aqui, en una linea (OCP).
 */
@Module({
  imports: [CatalogModule],
  controllers: [BooksController, SharedController],
  providers: [
    { provide: BOOK_REPOSITORY, useClass: PostgresBookRepository },
    { provide: SHARE_LINK_REPOSITORY, useClass: PostgresShareLinkRepository },
    { provide: COVER_STORAGE, useClass: LocalCoverStorage },
    CreateBookUseCase,
    UpdateBookUseCase,
    PublishBookUseCase,
    UnpublishBookUseCase,
    DeleteBookUseCase,
    FindBookUseCase,
    SearchCatalogUseCase,
    ListManagedBooksUseCase,
    ListFeaturedUseCase,
    SetFavoriteUseCase,
    SetFeaturedUseCase,
    UploadCoverUseCase,
    ShareBookUseCase,
    FindSharedBookUseCase,
  ],
})
export class BooksModule {}
