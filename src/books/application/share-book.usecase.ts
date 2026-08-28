import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { SHARE_LINK_REPOSITORY, ShareLinkRepository } from '../domain/share-link.repository';
import { BookNotFoundError, BookNotPublishedError } from '../domain/book.errors';

export const SHARE_LINK_DAYS = 7;

export type ShareResult = { token: string; expiresAt: Date };

@Injectable()
export class ShareBookUseCase {
  constructor(
    @Inject(BOOK_REPOSITORY) private readonly books: BookRepository,
    @Inject(SHARE_LINK_REPOSITORY) private readonly shareLinks: ShareLinkRepository,
  ) {}

  async execute(id: number): Promise<ShareResult> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);
    if (!book.isPublished) throw new BookNotPublishedError('compartir');

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SHARE_LINK_DAYS * 24 * 60 * 60 * 1000);

    await this.shareLinks.create(id, token, expiresAt);
    return { token, expiresAt };
  }
}
