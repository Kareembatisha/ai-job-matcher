import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, type ErrorCode } from '../errors/app-error.js';

export interface ErrorResponseBody {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: string[];
}

const BY_STATUS: Partial<Record<number, { code: ErrorCode; message: string }>> = {
  400: { code: 'BAD_REQUEST', message: 'The request body is not valid JSON.' },
  404: { code: 'NOT_FOUND', message: 'Resource not found.' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'The request is too large.' },
  429: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute and try again.' },
};

/** Turns every error into one response shape without leaking internals. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);

    if (body.code === 'INTERNAL_ERROR') {
      // Only the error type and stack frames: messages may quote user input.
      const error = exception instanceof Error ? exception : undefined;
      const frames = error?.stack?.split('\n').filter((line) => line.trim().startsWith('at '));
      this.logger.error(`Unhandled ${error?.name ?? typeof exception}`, frames?.join('\n'));
    }

    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorResponseBody {
    if (exception instanceof AppError) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
      };
    }

    const status = this.statusOf(exception);

    if (exception instanceof HttpException) {
      const payload = exception.getResponse();
      // ValidationPipe reports one message per invalid field.
      if (typeof payload === 'object' && 'message' in payload && Array.isArray(payload.message)) {
        return {
          statusCode: status,
          code: 'VALIDATION_ERROR',
          message: 'Please check your input.',
          details: payload.message.map(String),
        };
      }
    }

    const known = BY_STATUS[status];
    if (known) return { statusCode: status, ...known };

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side. Please try again.',
    };
  }

  private statusOf(exception: unknown): number {
    if (exception instanceof HttpException) return exception.getStatus();
    // body-parser errors are plain Errors carrying a numeric `status`.
    if (exception instanceof Error && 'status' in exception && typeof exception.status === 'number') {
      return exception.status;
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
