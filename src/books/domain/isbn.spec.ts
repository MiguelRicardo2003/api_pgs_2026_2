import { describe, expect, it } from 'vitest';
import { Isbn } from './isbn';
import { InvalidFieldError } from './book.errors';

describe('Isbn', () => {
  it('acepta un ISBN-13 con guiones y lo normaliza (CA-1)', () => {
    const isbn = Isbn.create('978-84-1234-567-4');
    expect(isbn.value).toBe('978-84-1234-567-4');
    expect(isbn.normalized).toBe('9788412345674');
  });

  it('considera iguales el mismo ISBN con y sin guiones (CA-2)', () => {
    expect(Isbn.create('978-84-1234-567-4').equals(Isbn.create('9788412345674'))).toBe(true);
  });

  it('rechaza un dígito de control inválido (CA-3)', () => {
    expect(() => Isbn.create('9788412345670')).toThrow(InvalidFieldError);
  });

  it('acepta un ISBN-10 terminado en X', () => {
    expect(Isbn.create('080442957X').normalized).toBe('080442957X');
  });

  it('rechaza una longitud que no sea 10 ni 13 dígitos', () => {
    expect(() => Isbn.create('12345')).toThrow(/10 o 13 dígitos/);
  });
});
