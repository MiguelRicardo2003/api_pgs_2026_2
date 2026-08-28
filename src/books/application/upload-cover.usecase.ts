import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { COVER_STORAGE, CoverStorage, IncomingCover } from '../domain/cover-storage';
import { BookNotFoundError } from '../domain/book.errors';
import { assertAcceptableCover } from '../domain/cover-policy';

@Injectable()
export class UploadCoverUseCase {
  constructor(
    @Inject(BOOK_REPOSITORY) private readonly books: BookRepository,
    @Inject(COVER_STORAGE) private readonly storage: CoverStorage,
  ) {}

  async execute(id: number, file: IncomingCover): Promise<Book> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);

    // Tamano y bytes magicos ANTES de tocar el disco.
    assertAcceptableCover(file.buffer);

    const previous = book.toSnapshot().cover;
    const path = await this.storage.save(file);
    book.update({ cover: path });
    const saved = await this.books.save(book);

    if (previous && previous !== path) {
      await this.storage.remove(previous).catch(() => undefined);
    }
    return saved;
  }
}
