import { z } from 'zod';

const importance = z.enum(['high', 'medium', 'low']);

/** What the model must return. Also sent to the model as a JSON Schema. */
export const aiAnalysisSchema = z.object({
  matchScore: z.number().int().min(0).max(100),
  summary: z.string().refine((value) => value.trim().length > 0, 'Summary is empty'),
  strengths: z.array(z.object({ title: z.string(), description: z.string(), importance })),
  missingSkills: z.array(z.object({ skill: z.string(), description: z.string(), importance })),
  skillsAnalysis: z.array(
    z.object({
      skill: z.string(),
      status: z.enum(['matched', 'partial', 'missing']),
      explanation: z.string(),
      evidence: z.string().nullable(),
    }),
  ),
  experienceAnalysis: z.object({
    requiredExperience: z.string(),
    candidateExperience: z.string(),
    assessment: z.string(),
  }),
  improvementSuggestions: z.array(z.object({ title: z.string(), description: z.string() })),
  interviewTopics: z.array(z.string()),
  inputWarnings: z.array(z.string()),
});

export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;

export type Recommendation = 'Excellent Match' | 'Good Match' | 'Partial Match' | 'Low Match';

export type AnalysisResult = Omit<AiAnalysis, 'skillsAnalysis'> & {
  recommendation: Recommendation;
  skillsAnalysis: (AiAnalysis['skillsAnalysis'][number] & { evidenceVerified: boolean })[];
};

export function recommendationFor(score: number): Recommendation {
  if (score >= 85) return 'Excellent Match';
  if (score >= 70) return 'Good Match';
  if (score >= 50) return 'Partial Match';
  return 'Low Match';
}
