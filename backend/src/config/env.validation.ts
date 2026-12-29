import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().trim().optional());

const positiveInt = (fallback: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().positive().default(fallback));

const envSchema = z.object({
  // Optional on purpose: the app boots without them and the analysis endpoint
  // answers with a clear "not configured" error instead.
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: optionalString,
  // Set to use another provider with an OpenAI-compatible Responses API.
  OPENAI_BASE_URL: optionalString,
  // Unset by default: some models (OpenAI reasoning models) reject the parameter.
  AI_TEMPERATURE: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(2).optional()),
  PORT: positiveInt(3000),
  FRONTEND_URL: z.preprocess(emptyToUndefined, z.string().default('http://localhost:5173')),
  AI_TIMEOUT_MS: positiveInt(60_000),
  RATE_LIMIT_PER_MINUTE: positiveInt(10),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  return result.data;
}
