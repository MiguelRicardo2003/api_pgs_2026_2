import { InvalidFieldError } from './book.errors';

/**
 * ISBN-10 o ISBN-13.
 *
 * La base de datos solo puede validar la FORMA (SPEC §5.3). El digito de control es
 * aritmetica, y su sitio es el dominio. La columna es varchar(17): admite guiones.
 */
export class Isbn {
  private constructor(
    /** Tal como lo escribio el usuario, con guiones. Es lo que se persiste. */
    readonly value: string,
    /** Solo digitos. Es lo que participa en la restriccion de unicidad. */
    readonly normalized: string,
  ) {}

  static create(raw: string): Isbn {
    const value = raw.trim();
    if (value.length > 17) {
      throw new InvalidFieldError('isbn', 'El ISBN no puede superar 17 caracteres', 'TOO_LONG');
    }

    const normalized = value.replace(/[-\s]/g, '').toUpperCase();
    const isIsbn10 = /^[0-9]{9}[0-9X]$/.test(normalized);
    const isIsbn13 = /^[0-9]{13}$/.test(normalized);

    if (!isIsbn10 && !isIsbn13) {
      throw new InvalidFieldError('isbn', 'El ISBN debe tener 10 o 13 dígitos', 'FORMAT');
    }

    const valid = isIsbn10 ? Isbn.isValidIsbn10(normalized) : Isbn.isValidIsbn13(normalized);
    if (!valid) {
      throw new InvalidFieldError('isbn', 'El dígito de control del ISBN no es válido', 'CHECKSUM');
    }

    return new Isbn(value, normalized);
  }

  /** Suma ponderada 10..1, modulo 11. La 'X' vale 10. */
  private static isValidIsbn10(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < 10; i += 1) {
      const char = digits[i];
      const value = char === 'X' ? 10 : Number(char);
      sum += value * (10 - i);
    }
    return sum % 11 === 0;
  }

  /** Pesos alternos 1/3, modulo 10. */
  private static isValidIsbn13(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < 13; i += 1) {
      sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
    }
    return sum % 10 === 0;
  }

  equals(other: Isbn): boolean {
    return this.normalized === other.normalized;
  }

  toString(): string {
    return this.value;
  }
}
