import { Inject, Injectable } from '@nestjs/common';
import { Book, BookAttributes } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { DuplicateIsbnError } from '../domain/book.errors';

export type CreateBookInput = BookAttributes & { title: string };

/** Alta de libro. Siempre borrador; solo exige titulo (SPEC CA-9). */
@Injectable()
export class CreateBookUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(input: CreateBookInput): Promise<Book> {
    const book = Book.create(input);

    const isbn = book.normalizedIsbn;
    if (isbn && (await this.books.findByNormalizedIsbn(isbn))) {
      throw new DuplicateIsbnError(isbn);
    }

    return this.books.save(book);
  }
}
