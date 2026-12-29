import { z } from 'zod';

const importance = z.enum(['high', 'medium', 'low']);

/** The API response is checked too, so the UI never renders a half-shaped result. */
export const analysisResultSchema = z.object({
  matchScore: z.number().min(0).max(100),
  recommendation: z.enum(['Excellent Match', 'Good Match', 'Partial Match', 'Low Match']),
  summary: z.string(),
  strengths: z.array(z.object({ title: z.string(), description: z.string(), importance })),
  missingSkills: z.array(z.object({ skill: z.string(), description: z.string(), importance })),
  skillsAnalysis: z.array(
    z.object({
      skill: z.string(),
      status: z.enum(['matched', 'partial', 'missing']),
      explanation: z.string(),
      evidence: z.string().nullable(),
      evidenceVerified: z.boolean(),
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
