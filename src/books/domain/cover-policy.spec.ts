import { describe, expect, it } from 'vitest';
import { assertAcceptableCover, detectImageType } from './cover-policy';
import { InvalidFieldError } from './book.errors';

function detailsOf(action: () => void): Array<{ field: string; code: string }> {
  try {
    action();
  } catch (error) {
    return (error as InvalidFieldError).details;
  }
  throw new Error('se esperaba un error de dominio y no se lanzó ninguno');
}

const jpeg = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const pdf = () => new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);

describe('cover-policy', () => {
  it('reconoce JPEG y PNG por sus bytes mágicos', () => {
    expect(detectImageType(jpeg())).toBe('image/jpeg');
    expect(detectImageType(png())).toBe('image/png');
  });

  it('rechaza un PDF aunque venga con nombre .jpg (CA-16)', () => {
    expect(detectImageType(pdf())).toBeNull();
    expect(detailsOf(() => assertAcceptableCover(pdf()))).toContainEqual({
      field: 'cover',
      code: 'UNSUPPORTED_TYPE',
    });
  });

  it('rechaza un archivo de más de 5 MB (CA-17)', () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set(png());
    expect(detailsOf(() => assertAcceptableCover(big))).toContainEqual({
      field: 'cover',
      code: 'TOO_LARGE',
    });
  });
});
