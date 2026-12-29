import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { AppError } from '../../../common/errors/app-error.js';
import type { Env } from '../../../config/env.validation.js';
import type {
  AiProvider,
  StructuredGenerationRequest,
} from '../interfaces/ai-provider.interface.js';

const invalidResponse = () =>
  new AppError(
    'AI_INVALID_RESPONSE',
    'The AI could not produce a complete analysis. Please try again.',
    HttpStatus.BAD_GATEWAY,
  );

const isSchemaMiss = (error: unknown): boolean =>
  error instanceof OpenAI.BadRequestError && error.code === 'json_validate_failed';

@Injectable()
export class OpenAiProvider implements AiProvider {
  private readonly logger = new Logger(OpenAiProvider.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async generateStructured(request: StructuredGenerationRequest): Promise<unknown> {
    const apiKey = this.config.get('OPENAI_API_KEY', { infer: true });
    const model = this.config.get('OPENAI_MODEL', { infer: true });
    if (!apiKey || !model) {
      throw new AppError(
        'AI_NOT_CONFIGURED',
        'AI analysis is not configured on the server (OPENAI_API_KEY and OPENAI_MODEL).',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const client = new OpenAI({
      apiKey,
      baseURL: this.config.get('OPENAI_BASE_URL', { infer: true }),
      timeout: this.config.get('AI_TIMEOUT_MS', { infer: true }),
      maxRetries: 1,
    });

    const send = () =>
      client.responses.create({
        model,
        instructions: request.instructions,
        input: request.input,
        temperature: this.config.get('AI_TEMPERATURE', { infer: true }),
        text: { format: zodTextFormat(request.schema, request.schemaName) },
        // CVs are personal data: ask OpenAI not to store the response.
        store: false,
      });

    let response: OpenAI.Responses.Response;
    try {
      response = await send().catch((error: unknown) => {
        // Some providers (Groq) reject their own model's malformed JSON with a 400,
        // which the SDK does not retry. A second sample usually succeeds.
        if (!isSchemaMiss(error)) throw error;
        this.logger.warn('Model output did not match the schema, retrying once');
        return send();
      });
    } catch (error) {
      throw this.toAppError(error);
    }

    if (response.status !== 'completed' || !response.output_text) {
      this.logger.warn(`Unusable AI response (status: ${response.status})`);
      throw invalidResponse();
    }

    try {
      return JSON.parse(response.output_text) as unknown;
    } catch {
      this.logger.warn('AI response was not valid JSON');
      throw invalidResponse();
    }
  }

  private toAppError(error: unknown): AppError {
    // Log type, status and error code only. Provider messages can echo request content.
    const status = error instanceof OpenAI.APIError ? String(error.status) : 'n/a';
    const code = error instanceof OpenAI.APIError ? String(error.code) : 'n/a';
    const name = error instanceof Error ? error.constructor.name : typeof error;
    this.logger.error(`OpenAI request failed: ${name} (status ${status}, code ${code})`);

    if (isSchemaMiss(error)) return invalidResponse();

    // Order matters: the timeout error is a subclass of the connection error.
    if (error instanceof OpenAI.APIConnectionTimeoutError) {
      return new AppError(
        'AI_TIMEOUT',
        'The AI took too long to respond. Please try again.',
        HttpStatus.GATEWAY_TIMEOUT,
      );
    }
    if (error instanceof OpenAI.APIConnectionError) {
      return new AppError(
        'AI_UNREACHABLE',
        'Could not reach the AI service. Please try again shortly.',
        HttpStatus.BAD_GATEWAY,
      );
    }
    if (
      error instanceof OpenAI.AuthenticationError ||
      error instanceof OpenAI.PermissionDeniedError
    ) {
      return new AppError(
        'AI_AUTH_FAILED',
        'The server could not authenticate with the AI service.',
        HttpStatus.BAD_GATEWAY,
      );
    }
    if (error instanceof OpenAI.RateLimitError) {
      return new AppError(
        'AI_RATE_LIMITED',
        'The AI service is rate limited or out of quota. Please try again later.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return new AppError(
      'AI_PROVIDER_ERROR',
      'The AI service returned an error. Please try again.',
      HttpStatus.BAD_GATEWAY,
    );
  }
}
