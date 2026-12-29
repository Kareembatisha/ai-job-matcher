import type { ZodType } from 'zod';

export const AI_PROVIDER = Symbol('AI_PROVIDER');

export interface StructuredGenerationRequest {
  instructions: string;
  input: string;
  schema: ZodType;
  schemaName: string;
}

/** Vendor-neutral contract for "give me JSON that follows this schema". */
export interface AiProvider {
  /** Resolves to parsed but unvalidated JSON. The caller validates it. */
  generateStructured(request: StructuredGenerationRequest): Promise<unknown>;
}
