/** PUERTO segregado: compartir no tiene nada que ver con persistir libros (ISP). */
export interface ShareLinkRepository {
  create(bookId: number, token: string, expiresAt: Date): Promise<void>;
  findActiveByToken(token: string): Promise<{ bookId: number } | null>;
  revokeAllForBook(bookId: number): Promise<void>;
}

export const SHARE_LINK_REPOSITORY = Symbol('ShareLinkRepository');
