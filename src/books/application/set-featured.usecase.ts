import { Inject, Injectable } from '@nestjs/common';
import { BOOK_REPOSITORY, BookRepository } from '../domain/book.repository';
import { BookNotFoundError } from '../domain/book.errors';

@Injectable()
export class SetFeaturedUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(id: number, value: boolean): Promise<void> {
    const book = await this.books.findById(id);
    if (!book) throw new BookNotFoundError(id);

    const position = value ? await this.books.nextFeaturedPosition() : null;
    book.setFeatured(value, position);
    await this.books.save(book);
  }
}
