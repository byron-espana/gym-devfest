import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Responde todos los errores con el formato RFC 9457 (Problem Details),
 * para que el panel y cualquier otro cliente los entiendan igual. Nunca expone el detalle
 * de un error 500: ese solo va al log.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      this.logger.error(exception);
    }

    const { detail, errors } = this.describe(exception, status);

    response
      .status(status)
      .type('application/problem+json')
      .json({
        type: 'about:blank',
        title: HttpStatus[status] ?? 'Error',
        status,
        detail,
        instance: request.originalUrl,
        ...(errors ? { errors } : {}),
      });
  }

  private describe(exception: unknown, status: number) {
    if (status >= 500 || !(exception instanceof HttpException)) {
      return { detail: 'Ocurrió un error inesperado.' };
    }
    const body = exception.getResponse();
    const message =
      typeof body === 'object' && body !== null && 'message' in body
        ? (body as { message: unknown }).message
        : body;
    if (Array.isArray(message)) {
      return { detail: 'Los datos enviados no son válidos.', errors: message.map(String) };
    }
    return { detail: String(message) };
  }
}
