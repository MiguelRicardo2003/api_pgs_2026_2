/** PUERTO. Aisla el disco: un detalle volatil y dificil de testear (SPEC §2.2). */
export interface CoverStorage {
  /** Devuelve la ruta relativa a persistir en `libros.portada` (<= 255 caracteres). */
  save(file: IncomingCover): Promise<string>;
  remove(path: string): Promise<void>;
}

export type IncomingCover = {
  buffer: Buffer;
  originalName: string;
  declaredMimeType: string;
};

export const COVER_STORAGE = Symbol('CoverStorage');
