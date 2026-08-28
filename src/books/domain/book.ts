import { BookStatus } from './book-status';
import { BookNotPublishableError, BookNotPublishedError, InvalidFieldError } from './book.errors';
import { Isbn } from './isbn';
import { ShelfLocation } from './shelf-location';
import { ErrorDetail } from '../../shared/domain/domain-error';

/** Estado plano del agregado. Es lo que cruza la frontera hacia persistencia y HTTP. */
export type BookSnapshot = {
  id: number | null;
  isbn: string | null;
  title: string;
  subtitle: string | null;
  publicationYear: number | null;
  edition: string | null;
  publisher: string | null;
  language: string | null;
  description: string | null;
  pageCount: number | null;
  shelfLocation: string | null;
  cover: string | null;
  status: BookStatus;
  author: string | null;
  isFavorite: boolean;
  isFeatured: boolean;
  featuredPosition: number | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: number[];
};

/** Campos que el usuario puede modificar. `status` NO esta aqui a proposito (SPEC RN-1). */
export type BookAttributes = Partial<
  Pick<
    BookSnapshot,
    | 'isbn'
    | 'title'
    | 'subtitle'
    | 'publicationYear'
    | 'edition'
    | 'publisher'
    | 'language'
    | 'description'
    | 'pageCount'
    | 'shelfLocation'
    | 'cover'
    | 'author'
    | 'categoryIds'
  >
>;

const MAX_LENGTH = {
  title: 200,
  subtitle: 200,
  edition: 30,
  publisher: 100,
  language: 30,
  author: 120,
  cover: 255,
} as const;

/**
 * Agregado Libro. Concentra el ciclo de vida y el contrato de publicacion.
 *
 * Sin imports de framework: es la regla de dependencia de la arquitectura hexagonal
 * (SPEC §2.1) y se verifica en CI (CA-41).
 */
export class Book {
  private constructor(private state: BookSnapshot) {}

  /** Alta. Nace siempre como borrador y solo exige titulo (SPEC §6.2). */
  static create(attributes: BookAttributes & { title: string }): Book {
    const now = new Date();
    const book = new Book({
      id: null,
      isbn: null,
      title: '',
      subtitle: null,
      publicationYear: null,
      edition: null,
      publisher: null,
      language: null,
      description: null,
      pageCount: null,
      shelfLocation: null,
      cover: null,
      status: BookStatus.Draft,
      author: null,
      isFavorite: false,
      isFeatured: false,
      featuredPosition: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
      categoryIds: [],
    });
    book.update(attributes);
    return book;
  }

  /** Rehidratacion desde el adaptador de persistencia. No revalida: ya se valido al escribir. */
  static fromSnapshot(snapshot: BookSnapshot): Book {
    return new Book({ ...snapshot, categoryIds: [...snapshot.categoryIds] });
  }

  toSnapshot(): BookSnapshot {
    return { ...this.state, categoryIds: [...this.state.categoryIds] };
  }

  get id(): number | null {
    return this.state.id;
  }

  get status(): BookStatus {
    return this.state.status;
  }

  get isPublished(): boolean {
    return this.state.status === BookStatus.Published;
  }

  get normalizedIsbn(): string | null {
    return this.state.isbn ? Isbn.create(this.state.isbn).normalized : null;
  }

  /**
   * Aplica cambios parciales. `undefined` significa "no tocar"; `null` significa "limpiar".
   * Un cambio que dejaria incompleto un libro ya publicado se rechaza (SPEC RN-5).
   */
  update(attributes: BookAttributes): void {
    const next: BookSnapshot = { ...this.state, categoryIds: [...this.state.categoryIds] };

    if (attributes.title !== undefined) {
      next.title = Book.requireText('title', attributes.title, MAX_LENGTH.title);
    }
    if (attributes.isbn !== undefined) {
      next.isbn = attributes.isbn === null ? null : Isbn.create(attributes.isbn).value;
    }
    if (attributes.shelfLocation !== undefined) {
      next.shelfLocation =
        attributes.shelfLocation === null
          ? null
          : ShelfLocation.create(attributes.shelfLocation).value;
    }
    if (attributes.publicationYear !== undefined) {
      next.publicationYear = Book.optionalYear(attributes.publicationYear);
    }
    if (attributes.pageCount !== undefined) {
      next.pageCount = Book.optionalPageCount(attributes.pageCount);
    }
    if (attributes.subtitle !== undefined) {
      next.subtitle = Book.optionalText('subtitle', attributes.subtitle, MAX_LENGTH.subtitle);
    }
    if (attributes.edition !== undefined) {
      next.edition = Book.optionalText('edition', attributes.edition, MAX_LENGTH.edition);
    }
    if (attributes.publisher !== undefined) {
      next.publisher = Book.optionalText('publisher', attributes.publisher, MAX_LENGTH.publisher);
    }
    if (attributes.language !== undefined) {
      next.language = Book.optionalText('language', attributes.language, MAX_LENGTH.language);
    }
    if (attributes.author !== undefined) {
      next.author = Book.optionalText('author', attributes.author, MAX_LENGTH.author);
    }
    if (attributes.cover !== undefined) {
      next.cover = Book.optionalText('cover', attributes.cover, MAX_LENGTH.cover);
    }
    if (attributes.description !== undefined) {
      next.description = attributes.description === null ? null : attributes.description.trim();
    }
    if (attributes.categoryIds !== undefined) {
      next.categoryIds = [...new Set(attributes.categoryIds)];
    }

    if (next.status === BookStatus.Published) {
      const missing = Book.missingToPublish(next);
      if (missing.length > 0) throw new BookNotPublishableError(missing);
    }

    next.updatedAt = new Date();
    this.state = next;
  }

  /**
   * Publica. Reune TODOS los campos faltantes antes de fallar (SPEC CA-10): el usuario
   * no debe descubrirlos de uno en uno.
   *
   * `currentYear` se inyecta en lugar de leer el reloj: mantiene el dominio determinista.
   */
  publish(currentYear: number): void {
    const missing = Book.missingToPublish(this.state);

    if (this.state.publicationYear !== null && this.state.publicationYear > currentYear) {
      missing.push({ field: 'publicationYear', code: 'FUTURE_YEAR' });
    }
    if (missing.length > 0) throw new BookNotPublishableError(missing);

    this.state = {
      ...this.state,
      status: BookStatus.Published,
      // Solo en la primera publicacion: republicar conserva el valor original (SPEC RN-2).
      publishedAt: this.state.publishedAt ?? new Date(),
      updatedAt: new Date(),
    };
  }

  /** Despublica: sale del catalogo y deja de estar destacado (SPEC RN-3). */
  unpublish(): void {
    this.state = {
      ...this.state,
      status: BookStatus.Draft,
      isFeatured: false,
      featuredPosition: null,
      updatedAt: new Date(),
    };
  }

  setFavorite(value: boolean): void {
    if (value && !this.isPublished) throw new BookNotPublishedError('marcar como favorito');
    this.state = { ...this.state, isFavorite: value, updatedAt: new Date() };
  }

  setFeatured(value: boolean, position: number | null): void {
    if (value && !this.isPublished) throw new BookNotPublishedError('destacar');
    this.state = {
      ...this.state,
      isFeatured: value,
      featuredPosition: value ? position : null,
      updatedAt: new Date(),
    };
  }

  /** Contrato de publicacion del diccionario de datos (SPEC §6.2). */
  private static missingToPublish(state: BookSnapshot): ErrorDetail[] {
    const required: Array<[keyof BookSnapshot, string]> = [
      ['isbn', 'isbn'],
      ['title', 'title'],
      ['publicationYear', 'publicationYear'],
      ['publisher', 'publisher'],
      ['language', 'language'],
      ['shelfLocation', 'shelfLocation'],
      ['author', 'author'],
    ];

    return required
      .filter(([key]) => state[key] === null || state[key] === '')
      .map(([, field]) => ({ field, code: 'REQUIRED_TO_PUBLISH' }));
  }

  private static requireText(field: string, raw: string, max: number): string {
    const value = raw.trim();
    if (value.length === 0) {
      throw new InvalidFieldError(field, `El campo ${field} no puede estar vacío`, 'REQUIRED');
    }
    if (value.length > max) {
      throw new InvalidFieldError(
        field,
        `El campo ${field} no puede superar ${max} caracteres`,
        'TOO_LONG',
      );
    }
    return value;
  }

  private static optionalText(field: string, raw: string | null, max: number): string | null {
    if (raw === null) return null;
    const value = raw.trim();
    return value.length === 0 ? null : Book.requireText(field, value, max);
  }

  private static optionalYear(raw: number | null): number | null {
    if (raw === null) return null;
    if (!Number.isInteger(raw) || raw < 1450 || raw > 2200) {
      throw new InvalidFieldError('publicationYear', 'El año de publicación no es válido', 'RANGE');
    }
    return raw;
  }

  private static optionalPageCount(raw: number | null): number | null {
    if (raw === null) return null;
    if (!Number.isInteger(raw) || raw <= 0) {
      throw new InvalidFieldError('pageCount', 'El número de páginas debe ser mayor que 0', 'RANGE');
    }
    return raw;
  }
}
