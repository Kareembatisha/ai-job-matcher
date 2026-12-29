import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error.js';
import { AI_PROVIDER, type AiProvider } from './interfaces/ai-provider.interface.js';
import { ANALYSIS_INSTRUCTIONS, buildAnalysisInput } from './prompts/analysis.prompt.js';
import {
  aiAnalysisSchema,
  recommendationFor,
  type AnalysisResult,
} from './schema/analysis.schema.js';
import { isQuotedFrom } from './utils/evidence.js';

export interface AnalysisDocuments {
  cvText: string;
  jobDescription: string;
}

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(@Inject(AI_PROVIDER) private readonly ai: AiProvider) {}

  async analyze({ cvText, jobDescription }: AnalysisDocuments): Promise<AnalysisResult> {
    const raw = await this.ai.generateStructured({
      instructions: ANALYSIS_INSTRUCTIONS,
      input: buildAnalysisInput(cvText, jobDescription),
      schema: aiAnalysisSchema,
      schemaName: 'cv_job_match',
    });

    // Never trust model output, even with structured outputs enabled.
    const parsed = aiAnalysisSchema.safeParse(raw);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path.join('.'));
      this.logger.warn(`AI response failed validation at: ${fields.join(', ')}`);
      throw new AppError(
        'AI_INVALID_RESPONSE',
        'The AI returned an incomplete analysis. Please try again.',
        HttpStatus.BAD_GATEWAY,
      );
    }

    const analysis = parsed.data;
    return {
      ...analysis,
      // Derived here so the label can never contradict the score.
      recommendation: recommendationFor(analysis.matchScore),
      skillsAnalysis: analysis.skillsAnalysis.map((item) => {
        const evidence = item.status === 'missing' ? null : item.evidence;
        return {
          ...item,
          evidence,
          evidenceVerified: evidence !== null && isQuotedFrom(evidence, cvText),
        };
      }),
    };
  }
}
