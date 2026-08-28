import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { SHARE_LINK_REPOSITORY, ShareLinkRepository } from '../domain/share-link.repository';
import { ShareLinkNotAvailableError } from '../domain/book.errors';

/**
 * Resuelve un enlace compartido. Un token caducado, revocado o cuyo libro dejo de estar
 * publicado devuelve el mismo error: no se filtra si el libro existe (SPEC CA-31, CA-33).
 */
@Injectable()
export class FindSharedBookUseCase {
  constructor(
    @Inject(BOOK_REPOSITORY) private readonly books: BookRepository,
    @Inject(SHARE_LINK_REPOSITORY) private readonly shareLinks: ShareLinkRepository,
  ) {}

  async execute(token: string): Promise<Book> {
    const link = await this.shareLinks.findActiveByToken(token);
    if (!link) throw new ShareLinkNotAvailableError();

    const book = await this.books.findById(link.bookId);
    if (!book || !book.isPublished) throw new ShareLinkNotAvailableError();
    return book;
  }
}
