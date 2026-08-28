import { Inject, Injectable } from '@nestjs/common';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError } from '../domain/book.errors';

/** Idempotente (SPEC CA-29). Marcador global: sin cuentas no hay sujeto (SPEC §4). */
@Injectable()
export class SetFavoriteUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number, value: boolean): Promise<void> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);
    book.setFavorite(value);
    await this.books.save(book);
  }
}
