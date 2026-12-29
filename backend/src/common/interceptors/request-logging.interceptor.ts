import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { finalize, type Observable } from 'rxjs';

/** Logs method, path and duration. Request bodies are never logged. */
@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { method, path } = context.switchToHttp().getRequest<Request>();
    const startedAt = Date.now();
    return next
      .handle()
      .pipe(finalize(() => this.logger.log(`${method} ${path} ${Date.now() - startedAt}ms`)));
  }
}
