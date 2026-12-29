import type { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../src/config/env.validation.js';
import { OpenAiProvider } from '../src/modules/analysis/providers/openai.provider.js';

// The real OpenAI SDK runs; only the network is faked.
const fetchMock = vi.fn<typeof fetch>();

const createProvider = (overrides: Partial<Env> = {}) => {
  const env: Partial<Env> = {
    OPENAI_API_KEY: 'test-key',
    OPENAI_MODEL: 'test-model',
    AI_TIMEOUT_MS: 5_000,
    ...overrides,
  };
  return new OpenAiProvider({
    get: (key: keyof Env) => env[key],
  } as unknown as ConfigService<Env, true>);
};

const request = {
  instructions: 'instructions',
  input: 'input',
  schema: z.object({ ok: z.boolean() }),
  schemaName: 'test',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
  });

const completion = (text: string, status = 'completed') =>
  json({
    id: 'resp_1',
    object: 'response',
    status,
    output: [
      {
        type: 'message',
        id: 'msg_1',
        role: 'assistant',
        status: 'completed',
        content: [{ type: 'output_text', text, annotations: [] }],
      },
    ],
  });

describe('OpenAiProvider', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends a strict schema, disables storage and parses the JSON', async () => {
    fetchMock.mockResolvedValue(completion('{"ok":true}'));
    await expect(createProvider().generateStructured(request)).resolves.toEqual({ ok: true });

    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string);
    expect(body).toMatchObject({
      model: 'test-model',
      store: false,
      text: { format: { type: 'json_schema', strict: true } },
    });
  });

  it('calls another compatible provider when a base URL is set', async () => {
    fetchMock.mockResolvedValue(completion('{"ok":true}'));
    await createProvider({ OPENAI_BASE_URL: 'https://llm.example/v1' }).generateStructured(request);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://llm.example/v1/responses');
  });

  it('sends a temperature only when configured', async () => {
    fetchMock.mockImplementation(async () => completion('{"ok":true}'));
    await createProvider().generateStructured(request);
    await createProvider({ AI_TEMPERATURE: 0 }).generateStructured(request);
    const [unset, zero] = fetchMock.mock.calls.map(
      (call) => JSON.parse(call[1]?.body as string) as { temperature?: number },
    );
    expect(unset).not.toHaveProperty('temperature');
    expect(zero?.temperature).toBe(0);
  });

  it.each([{ OPENAI_API_KEY: undefined }, { OPENAI_MODEL: undefined }])(
    'fails fast when %o',
    async (overrides) => {
      await expect(createProvider(overrides).generateStructured(request)).rejects.toMatchObject({
        code: 'AI_NOT_CONFIGURED',
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'AI_AUTH_FAILED'],
    [429, 'AI_RATE_LIMITED'],
    [500, 'AI_PROVIDER_ERROR'],
  ])('maps HTTP %i to %s', async (status, code) => {
    fetchMock.mockImplementation(async () => json({ error: { message: 'raw' } }, status));
    await expect(createProvider().generateStructured(request)).rejects.toMatchObject({ code });
  });

  const schemaMiss = () => json({ error: { code: 'json_validate_failed' } }, 400);

  it('retries once when the provider rejects the model JSON', async () => {
    fetchMock.mockResolvedValueOnce(schemaMiss()).mockResolvedValueOnce(completion('{"ok":true}'));
    await expect(createProvider().generateStructured(request)).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gives up after the second schema miss', async () => {
    fetchMock.mockImplementation(async () => schemaMiss());
    await expect(createProvider().generateStructured(request)).rejects.toMatchObject({
      code: 'AI_INVALID_RESPONSE',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps network failures', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(createProvider().generateStructured(request)).rejects.toMatchObject({
      code: 'AI_UNREACHABLE',
    });
  });

  it('maps timeouts', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    await expect(
      createProvider({ AI_TIMEOUT_MS: 20 }).generateStructured(request),
    ).rejects.toMatchObject({ code: 'AI_TIMEOUT' });
  });

  it.each([
    ['non-JSON text', () => completion('not json')],
    ['a truncated response', () => completion('{"ok":', 'incomplete')],
  ])('rejects %s', async (_name, reply) => {
    fetchMock.mockResolvedValue(reply());
    await expect(createProvider().generateStructured(request)).rejects.toMatchObject({
      code: 'AI_INVALID_RESPONSE',
    });
  });
});
