import { describe, expect, it } from 'vitest';
import { Book } from './book';
import { BookStatus } from './book-status';
import { BookNotPublishableError, BookNotPublishedError, InvalidFieldError } from './book.errors';

const YEAR = 2026;

/** Borrador que cumple el contrato de publicacion del diccionario (SPEC §6.2). */
const completeDraft = () =>
  Book.create({
    title: 'Argonauta',
    isbn: '9788412345674',
    publicationYear: 2025,
    publisher: 'Letrame',
    language: 'Español',
    shelfLocation: 'Sala A - Estante 03',
    author: 'eVEm',
  });

/** Captura el error y devuelve sus `details`. Mas legible que un matcher asimetrico. */
function detailsOf(action: () => void): Array<{ field: string; code: string }> {
  try {
    action();
  } catch (error) {
    return (error as BookNotPublishableError).details;
  }
  throw new Error('se esperaba un error de dominio y no se lanzó ninguno');
}

describe('Book', () => {
  it('nace como borrador exigiendo solo el título (CA-9)', () => {
    const book = Book.create({ title: 'Sin terminar' });
    expect(book.status).toBe(BookStatus.Draft);
    expect(book.toSnapshot().isbn).toBeNull();
  });

  it('reúne TODOS los campos faltantes en un solo error al publicar (CA-10)', () => {
    const book = Book.create({ title: 'Incompleto', publisher: 'Letrame' });

    try {
      book.publish(YEAR);
      expect.unreachable('debería haber lanzado');
    } catch (error) {
      expect(error).toBeInstanceOf(BookNotPublishableError);
      const fields = (error as BookNotPublishableError).details.map((d) => d.field);
      expect(fields).toEqual(
        expect.arrayContaining(['isbn', 'publicationYear', 'language', 'shelfLocation', 'author']),
      );
      expect(fields).not.toContain('publisher');
    }
    expect(book.status).toBe(BookStatus.Draft);
  });

  it('exige la ubicación para publicar, pese a que el mockup no la marca (CA-8)', () => {
    const book = completeDraft();
    book.update({ shelfLocation: null });

    expect(detailsOf(() => book.publish(YEAR))).toContainEqual({
      field: 'shelfLocation',
      code: 'REQUIRED_TO_PUBLISH',
    });
  });

  it('rechaza un año de publicación posterior al actual (CA-4)', () => {
    const book = completeDraft();
    book.update({ publicationYear: YEAR + 1 });

    expect(detailsOf(() => book.publish(YEAR))).toContainEqual({
      field: 'publicationYear',
      code: 'FUTURE_YEAR',
    });
  });

  it('publica un borrador completo y fija la fecha de publicación (CA-11)', () => {
    const book = completeDraft();
    book.publish(YEAR);

    expect(book.status).toBe(BookStatus.Published);
    expect(book.toSnapshot().publishedAt).toBeInstanceOf(Date);
  });

  it('conserva la fecha original al republicar (CA-12)', () => {
    const book = completeDraft();
    book.publish(YEAR);
    const original = book.toSnapshot().publishedAt;

    book.unpublish();
    book.publish(YEAR);

    expect(book.toSnapshot().publishedAt).toEqual(original);
  });

  it('al despublicar deja de estar destacado (CA-14)', () => {
    const book = completeDraft();
    book.publish(YEAR);
    book.setFeatured(true, 1);

    book.unpublish();

    const snapshot = book.toSnapshot();
    expect(snapshot.isFeatured).toBe(false);
    expect(snapshot.featuredPosition).toBeNull();
  });

  it('rechaza vaciar un campo obligatorio de un libro ya publicado (CA-13)', () => {
    const book = completeDraft();
    book.publish(YEAR);

    expect(() => book.update({ shelfLocation: null })).toThrow(BookNotPublishableError);
  });

  it('no permite marcar como favorito ni destacar un borrador (CA-30)', () => {
    const book = Book.create({ title: 'Borrador' });
    expect(() => book.setFavorite(true)).toThrow(BookNotPublishedError);
    expect(() => book.setFeatured(true, 1)).toThrow(BookNotPublishedError);
  });

  it('rechaza un título de más de 200 caracteres sin truncar (CA-7)', () => {
    expect(() => Book.create({ title: 'a'.repeat(201) })).toThrow(InvalidFieldError);
  });

  it('rechaza un número de páginas igual a 0 (CA-6)', () => {
    expect(() => Book.create({ title: 'X', pageCount: 0 })).toThrow(InvalidFieldError);
  });
});
