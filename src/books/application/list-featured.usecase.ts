import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';

export const FEATURED_LIMIT = 10;

/** Libros Destacados de la vista Inicio. Maximo 10 (SPEC CA-26). */
@Injectable()
export class ListFeaturedUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  execute(): Promise<Book[]> {
    return this.books.findFeatured(FEATURED_LIMIT);
  }
}
