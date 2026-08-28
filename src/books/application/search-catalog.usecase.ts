import { Inject, Injectable } from '@nestjs/common';
import { Book } from '../domain/book';
import { BOOK_REPOSITORY, BookRepository, CatalogQuery } from '../domain/book.repository';
import { Paginated, normalizePage } from '../../shared/domain/paginated';

export type SearchCatalogInput = {
  q?: string;
  categoryId?: number;
  language?: string;
  publisher?: string;
  sort?: CatalogQuery['sort'];
  page?: number;
  limit?: number;
};

/** Catalogo publico (vista Inicio). Nunca devuelve borradores (SPEC CA-28). */
@Injectable()
export class SearchCatalogUseCase {
  constructor(@Inject(BOOK_REPOSITORY) private readonly books: BookRepository) {}

  async execute(input: SearchCatalogInput): Promise<Paginated<Book>> {
    const { page, limit } = normalizePage(input.page, input.limit);
    const text = input.q?.trim() ?? '';

    return this.books.searchCatalog({
      // Menos de 2 caracteres no filtra: devuelve el catalogo completo (SPEC RN-10).
      text: text.length >= 2 ? text : undefined,
      categoryId: input.categoryId,
      language: input.language,
      publisher: input.publisher,
      sort: input.sort ?? 'recent',
      page,
      limit,
    });
  }
}
