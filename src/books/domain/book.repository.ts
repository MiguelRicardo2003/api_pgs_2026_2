import { Paginated, PageRequest } from '../../shared/domain/paginated';
import { Book } from './book';
import { BookStatus } from './book-status';

/** Filtros del catalogo publico (vista Inicio). */
export type CatalogQuery = PageRequest & {
  text?: string;
  categoryId?: number;
  language?: string;
  publisher?: string;
  sort: 'recent' | 'title' | 'featured';
};

/** Filtros de la vista de gestion (Tus libros). Incluye borradores. */
export type ManageQuery = PageRequest & { status?: BookStatus };

/**
 * PUERTO. Lo define el dominio; lo implementa la infraestructura (DIP).
 *
 * `findById` devuelve `null` cuando no existe: no lanza. Es parte del contrato y
 * permite sustituir la implementacion sin sorpresas (LSP, SPEC §2.3).
 */
export interface BookRepository {
  findById(id: number): Promise<Book | null>;
  findByNormalizedIsbn(normalizedIsbn: string): Promise<Book | null>;
  searchCatalog(query: CatalogQuery): Promise<Paginated<Book>>;
  listManaged(query: ManageQuery): Promise<Paginated<Book>>;
  findFeatured(limit: number): Promise<Book[]>;
  nextFeaturedPosition(): Promise<number>;
  save(book: Book): Promise<Book>;
  softDelete(id: number): Promise<void>;
}

export const BOOK_REPOSITORY = Symbol('BookRepository');
