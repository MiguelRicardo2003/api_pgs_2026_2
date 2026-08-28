import { Inject, Injectable } from '@nestjs/common';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError } from '../domain/book.errors';

/** Borrado logico (SPEC §5.4). El registro permanece; deja de ser visible. */
@Injectable()
export class DeleteBookUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number): Promise<void> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);
    await this.books.softDelete(id);
  }
}
