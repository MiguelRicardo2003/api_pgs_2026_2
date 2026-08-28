/**
 * Base de los errores de dominio.
 *
 * El dominio no conoce HTTP: expone un `code` estable que el filtro de excepciones
 * (infraestructura) traduce a un estado HTTP. Ver SPEC §2.4.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly details: ErrorDetail[];

  protected constructor(message: string, details: ErrorDetail[] = []) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}

export type ErrorDetail = { field: string; code: string };
