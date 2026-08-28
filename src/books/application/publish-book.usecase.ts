import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError, DuplicateIsbnError } from '../domain/book.errors';

@Injectable()
export class PublishBookUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number): Promise<Book> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);

    // El reloj se lee aqui, no en el dominio: el agregado sigue siendo determinista.
    book.publish(new Date().getFullYear());

    const isbn = book.normalizedIsbn!;
    const other = await this.books.findByNormalizedIsbn(isbn);
    if (other && other.id !== id) throw new DuplicateIsbnError(isbn);

    return this.books.save(book);
  }
}
