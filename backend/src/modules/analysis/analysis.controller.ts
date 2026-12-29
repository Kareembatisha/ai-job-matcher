import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AnalysisService } from './analysis.service.js';
import { AnalyzeRequestDto } from './dto/analyze-request.dto.js';
import type { AnalysisResult } from './schema/analysis.schema.js';

@Controller('analysis')
@UseGuards(ThrottlerGuard)
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  analyze(@Body() body: AnalyzeRequestDto): Promise<AnalysisResult> {
    return this.analysisService.analyze(body);
  }
}
