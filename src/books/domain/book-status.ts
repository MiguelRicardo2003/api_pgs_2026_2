/** Estado del ciclo de vida. Persistido como el enum `estado_libro` en espanol. */
export const BookStatus = {
  Draft: 'draft',
  Published: 'published',
} as const;

export type BookStatus = (typeof BookStatus)[keyof typeof BookStatus];
