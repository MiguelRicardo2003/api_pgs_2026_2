import { InvalidFieldError } from './book.errors';

/**
 * Ubicacion fisica en estanteria. Ej.: "Sala A - Estante 03".
 *
 * Es el campo que convierte el catalogo en una biblioteca GESTIONADA, y el diccionario
 * lo exige para publicar (SPEC §3.3). Se valida como texto normalizado de <= 100
 * caracteres: el diccionario da un ejemplo, no impone un formato (SPEC §12.2-7).
 */
export class ShelfLocation {
  private constructor(readonly value: string) {}

  static create(raw: string): ShelfLocation {
    const value = raw.trim().replace(/\s+/g, ' ');

    if (value.length === 0) {
      throw new InvalidFieldError('shelfLocation', 'La ubicación no puede estar vacía', 'REQUIRED');
    }
    if (value.length > 100) {
      throw new InvalidFieldError(
        'shelfLocation',
        'La ubicación no puede superar 100 caracteres',
        'TOO_LONG',
      );
    }

    return new ShelfLocation(value);
  }

  toString(): string {
    return this.value;
  }
}
