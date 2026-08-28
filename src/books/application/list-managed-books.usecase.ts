import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookStatus } from '../domain/book-status';
import { Paginated, normalizePage } from '../../shared/domain/paginated';

export type ManagedStatusFilter = 'all' | 'published' | 'draft';

/** Vista Tus libros: pestanas Todos / Publicados / Borradores. */
@Injectable()
export class ListManagedBooksUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(
    status: ManagedStatusFilter = 'all',
    page?: number,
    limit?: number,
  ): Promise<Paginated<Book>> {
    const paging = normalizePage(page, limit);
    const filter =
      status === 'published'
        ? BookStatus.Published
        : status === 'draft'
          ? BookStatus.Draft
          : undefined;

    return this.books.listManaged({ status: filter, ...paging });
  }
}
