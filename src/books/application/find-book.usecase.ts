import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError } from '../domain/book.errors';

/** Detalle. Devuelve tambien borradores: sin autenticacion no hay a quien ocultarlos (SPEC §4). */
@Injectable()
export class FindBookUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number): Promise<Book> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);
    return book;
  }
}
