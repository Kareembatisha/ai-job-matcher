import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../../config/env.validation.js';
import { AnalysisController } from './analysis.controller.js';
import { AnalysisService } from './analysis.service.js';
import { AI_PROVIDER } from './interfaces/ai-provider.interface.js';
import { OpenAiProvider } from './providers/openai.provider.js';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => [
        { ttl: 60_000, limit: config.get('RATE_LIMIT_PER_MINUTE', { infer: true }) },
      ],
    }),
  ],
  controllers: [AnalysisController],
  // Swap this binding to use another LLM vendor.
  providers: [AnalysisService, { provide: AI_PROVIDER, useClass: OpenAiProvider }],
})
export class AnalysisModule {}
