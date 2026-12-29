import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.validation.js';

export interface HealthStatus {
  status: 'ok';
  aiConfigured: boolean;
  uptimeSeconds: number;
}

@Controller('health')
export class HealthController {
  constructor(private readonly config: ConfigService<Env, true>) {}

  @Get()
  check(): HealthStatus {
    return {
      status: 'ok',
      aiConfigured: Boolean(
        this.config.get('OPENAI_API_KEY', { infer: true }) &&
          this.config.get('OPENAI_MODEL', { infer: true }),
      ),
      uptimeSeconds: Math.round(process.uptime()),
    };
  }
}
