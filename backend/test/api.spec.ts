import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AppError } from '../src/common/errors/app-error.js';
import { AI_PROVIDER } from '../src/modules/analysis/interfaces/ai-provider.interface.js';
import { aiAnalysis, cvText, jobDescription } from './fixtures.js';

const generateStructured = vi.fn();

async function createApp(mockProvider = true): Promise<NestExpressApplication> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (mockProvider) builder.overrideProvider(AI_PROVIDER).useValue({ generateStructured });
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
  return app;
}

describe('API', () => {
  let app: NestExpressApplication;
  const analyze = (body: object) =>
    request(app.getHttpServer()).post('/api/analysis').send(body);

  beforeAll(async () => {
    app = await createApp();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => {
    generateStructured.mockReset().mockResolvedValue(aiAnalysis);
  });

  it('GET /api/health reports status without secrets', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(body).toMatchObject({ status: 'ok', aiConfigured: false });
  });

  it('returns a validated analysis with a derived recommendation', async () => {
    const { body } = await analyze({ cvText, jobDescription }).expect(200);
    expect(body.matchScore).toBe(72);
    expect(body.recommendation).toBe('Good Match');
  });

  it('marks quotes that are not in the CV as unverified', async () => {
    const { body } = await analyze({ cvText, jobDescription }).expect(200);
    expect(body.skillsAnalysis.map((s: { evidenceVerified: boolean }) => s.evidenceVerified)).toEqual(
      [true, false, false],
    );
  });

  it.each([
    ['empty CV', { cvText: '', jobDescription }, 'CV is required.'],
    ['whitespace CV', { cvText: '   \n  ', jobDescription }, 'CV is required.'],
    ['empty job description', { cvText, jobDescription: '' }, 'Job description is required.'],
    ['too long CV', { cvText: 'a'.repeat(20_001), jobDescription }, 'CV must be at most'],
    ['too short CV', { cvText: 'short', jobDescription }, 'CV must be at least'],
    ['non-string CV', { cvText: 42, jobDescription }, 'CV is required and must be text.'],
    ['unknown field', { cvText, jobDescription, model: 'x' }, 'property model should not exist'],
  ])('rejects %s', async (_name, body, message) => {
    const response = await analyze(body).expect(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(response.body.details.join(' ')).toContain(message);
    expect(generateStructured).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/analysis')
      .set('Content-Type', 'application/json')
      .send('{"cvText":')
      .expect(400);
    expect(response.body.code).toBe('BAD_REQUEST');
  });

  it('rejects oversized bodies', async () => {
    const response = await analyze({ cvText: 'a'.repeat(300_000), jobDescription }).expect(413);
    expect(response.body.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('passes through safe provider errors', async () => {
    generateStructured.mockRejectedValue(new AppError('AI_TIMEOUT', 'Too slow.', 504));
    const { body } = await analyze({ cvText, jobDescription }).expect(504);
    expect(body).toEqual({ statusCode: 504, code: 'AI_TIMEOUT', message: 'Too slow.' });
  });

  it('hides details of unexpected errors', async () => {
    generateStructured.mockRejectedValue(new Error('secret sk-123 stack'));
    const { body } = await analyze({ cvText, jobDescription }).expect(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toContain('sk-123');
  });

  it.each([
    ['score out of range', { ...aiAnalysis, matchScore: 140 }],
    ['missing field', { ...aiAnalysis, strengths: undefined }],
    ['not an object', 'hello'],
  ])('rejects an invalid AI response: %s', async (_name, raw) => {
    generateStructured.mockResolvedValue(raw);
    const { body } = await analyze({ cvText, jobDescription }).expect(502);
    expect(body.code).toBe('AI_INVALID_RESPONSE');
  });

  it('allows only the configured CORS origin', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'http://evil.example');
    expect(response.headers['access-control-allow-origin']).not.toBe('http://evil.example');
  });
});

describe('API without an API key', () => {
  it('answers 503 AI_NOT_CONFIGURED', async () => {
    const app = await createApp(false);
    const { body } = await request(app.getHttpServer())
      .post('/api/analysis')
      .send({ cvText, jobDescription })
      .expect(503);
    expect(body.code).toBe('AI_NOT_CONFIGURED');
    await app.close();
  });
});

describe('API rate limit', () => {
  it('limits the analysis endpoint', async () => {
    vi.stubEnv('RATE_LIMIT_PER_MINUTE', '2');
    vi.resetModules();
    const { AppModule: LimitedModule } = await import('../src/app.module.js');
    const { AI_PROVIDER: token } = await import(
      '../src/modules/analysis/interfaces/ai-provider.interface.js'
    );
    const { configureApp: configure } = await import('../src/app.setup.js');
    const moduleRef = await Test.createTestingModule({ imports: [LimitedModule] })
      .overrideProvider(token)
      .useValue({ generateStructured: vi.fn().mockResolvedValue(aiAnalysis) })
      .compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configure(app);
    await app.init();

    const send = () =>
      request(app.getHttpServer()).post('/api/analysis').send({ cvText, jobDescription });
    await send().expect(200);
    await send().expect(200);
    const { body } = await send().expect(429);
    expect(body.code).toBe('RATE_LIMITED');

    await app.close();
    vi.unstubAllEnvs();
  });
});
