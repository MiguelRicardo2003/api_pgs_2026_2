import { DomainError, ErrorDetail } from '../../shared/domain/domain-error';

export class BookNotFoundError extends DomainError {
  readonly code = 'BOOK_NOT_FOUND';
  constructor(id: number) {
    super(`No existe el libro ${id}`);
  }
}

/** Faltan campos del contrato de publicacion (SPEC §6.2). Lista TODOS los que faltan. */
export class BookNotPublishableError extends DomainError {
  readonly code = 'BOOK_NOT_PUBLISHABLE';
  constructor(details: ErrorDetail[]) {
    super('El libro no puede publicarse mientras esté incompleto', details);
  }
}

/** La operacion exige un libro publicado: favorito, destacado o enlace compartido. */
export class BookNotPublishedError extends DomainError {
  readonly code = 'BOOK_NOT_PUBLISHED';
  constructor(action: string) {
    super(`No se puede ${action} un libro que no está publicado`);
  }
}

export class DuplicateIsbnError extends DomainError {
  readonly code = 'DUPLICATE_ISBN';
  constructor(isbn: string) {
    super(`Ya existe un libro con el ISBN ${isbn}`, [{ field: 'isbn', code: 'DUPLICATE' }]);
  }
}

export class InvalidFieldError extends DomainError {
  readonly code = 'INVALID_FIELD';
  constructor(field: string, message: string, reason = 'INVALID') {
    super(message, [{ field, code: reason }]);
  }
}

export class ShareLinkNotAvailableError extends DomainError {
  readonly code = 'SHARE_LINK_NOT_AVAILABLE';
  constructor() {
    super('El enlace compartido ha caducado o ha sido revocado');
  }
}
