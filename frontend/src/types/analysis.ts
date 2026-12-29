import type { z } from 'zod';
import type { analysisFormSchema } from '../schemas/analysisForm.ts';
import type { analysisResultSchema } from '../schemas/analysisResult.ts';

export type AnalysisRequest = z.infer<typeof analysisFormSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type SkillStatus = AnalysisResult['skillsAnalysis'][number]['status'];
export type Importance = AnalysisResult['strengths'][number]['importance'];
export type Recommendation = AnalysisResult['recommendation'];
