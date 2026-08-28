import { Inject, Injectable } from '@nestjs/common';
import { Book, BookAttributes } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError, DuplicateIsbnError } from '../domain/book.errors';

@Injectable()
export class UpdateBookUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number, attributes: BookAttributes): Promise<Book> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);

    // El agregado rechaza un cambio que dejaria incompleto un libro publicado (RN-5).
    book.update(attributes);

    const isbn = book.normalizedIsbn;
    if (isbn) {
      const other = await this.books.findByNormalizedIsbn(isbn);
      if (other && other.id !== id) throw new DuplicateIsbnError(isbn);
    }

    return this.books.save(book);
  }
}
