import { InvalidFieldError } from './book.errors';

export const MAX_COVER_BYTES = 5 * 1024 * 1024;

/** Error de tamano: se traduce a 413 (SPEC CA-17). */
export class CoverTooLargeError extends InvalidFieldError {
  constructor() {
    super('cover', 'La portada no puede superar 5 MB', 'TOO_LARGE');
  }
}

/** Error de tipo: se traduce a 415 (SPEC CA-16). */
export class UnsupportedCoverTypeError extends InvalidFieldError {
  constructor() {
    super('cover', 'Solo se admiten los formatos JPG, JPEG y PNG', 'UNSUPPORTED_TYPE');
  }
}

/**
 * Detecta el tipo real por BYTES MAGICOS, no por extension ni por el MIME declarado
 * (SPEC RN-9). Un `.pdf` renombrado a `.jpg` se rechaza aqui.
 *
 * Recibe `Uint8Array` y no `Buffer` para no acoplar el dominio a Node.
 */
export function detectImageType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((byte, i) => bytes[i] === byte)) {
    return 'image/png';
  }
  return null;
}

export function assertAcceptableCover(bytes: Uint8Array): 'image/jpeg' | 'image/png' {
  if (bytes.length > MAX_COVER_BYTES) throw new CoverTooLargeError();
  const type = detectImageType(bytes);
  if (type === null) throw new UnsupportedCoverTypeError();
  return type;
}
