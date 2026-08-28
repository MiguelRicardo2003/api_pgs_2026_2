import { Book } from '../../domain/book';

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';

/**
 * Dominio -> payload de API. Resuelve la portada a URL absoluta: la columna guarda una
 * ruta relativa de <= 255 caracteres (SPEC RN-9).
 */
export function toSummary(book: Book) {
  const s = book.toSnapshot();
  return {
    id: s.id,
    title: s.title,
    subtitle: s.subtitle,
    author: s.author,
    cover: s.cover ? `${PUBLIC_BASE_URL}${s.cover}` : null,
    status: s.status,
    publicationYear: s.publicationYear,
    edition: s.edition,
    language: s.language,
    pageCount: s.pageCount,
    isFavorite: s.isFavorite,
    isFeatured: s.isFeatured,
  };
}

export function toDetail(book: Book, categories: CategoryView[] = []) {
  const s = book.toSnapshot();
  return {
    ...toSummary(book),
    isbn: s.isbn,
    description: s.description,
    publisher: s.publisher,
    shelfLocation: s.shelfLocation,
    categories,
    publishedAt: s.publishedAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

export type CategoryView = { id: number; slug: string; name: string };
