import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { SHARE_LINK_REPOSITORY, ShareLinkRepository } from '../domain/share-link.repository';
import { BookNotFoundError } from '../domain/book.errors';

/** Despublicar retira del catalogo, quita el destacado y revoca los enlaces (RN-3, CA-14). */
@Injectable()
export class UnpublishBookUseCase {
  constructor(
    @Inject(BOOK_REPOSITORY) private readonly books: BookRepository,
    @Inject(SHARE_LINK_REPOSITORY) private readonly shareLinks: ShareLinkRepository,
  ) {}

  async execute(id: number): Promise<Book> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);

    book.unpublish();
    const saved = await this.books.save(book);
    await this.shareLinks.revokeAllForBook(id);
    return saved;
  }
}
