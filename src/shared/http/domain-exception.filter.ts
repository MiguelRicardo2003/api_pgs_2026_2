import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { DomainError } from '../domain/domain-error';

/**
 * Unico punto del sistema donde un error de dominio se convierte en un codigo HTTP.
 *
 * Gracias a esto el dominio puede lanzar `BookNotPublishableError` sin conocer el 422:
 * la regla de dependencia se mantiene intacta (SPEC §2.4).
 */
const STATUS_BY_CODE: Record<string, HttpStatus> = {
  BOOK_NOT_FOUND: HttpStatus.NOT_FOUND,
  BOOK_NOT_PUBLISHABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  BOOK_NOT_PUBLISHED: HttpStatus.CONFLICT,
  DUPLICATE_ISBN: HttpStatus.CONFLICT,
  INVALID_FIELD: HttpStatus.UNPROCESSABLE_ENTITY,
  SHARE_LINK_NOT_AVAILABLE: HttpStatus.GONE,
};

/** Los errores de portada tienen su propio estado: 413 por tamano, 415 por tipo. */
const STATUS_BY_DETAIL: Record<string, HttpStatus> = {
  TOO_LARGE: HttpStatus.PAYLOAD_TOO_LARGE,
  UNSUPPORTED_TYPE: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
};

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    const detailStatus = error.details
      .map((detail) => STATUS_BY_DETAIL[detail.code])
      .find((status): status is HttpStatus => status !== undefined);

    const status =
      detailStatus ?? STATUS_BY_CODE[error.code] ?? HttpStatus.UNPROCESSABLE_ENTITY;

    this.logger.warn(`${error.code}: ${error.message}`);

    response.status(status).json({
      statusCode: status,
      error: HttpStatus[status],
      message: error.message,
      details: error.details,
    });
  }
}
