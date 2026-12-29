import { z } from 'zod';

// Mirrors backend/src/modules/analysis/dto/analyze-request.dto.ts
export const MIN_INPUT_LENGTH = 50;
export const MAX_CV_LENGTH = 20_000;
export const MAX_JOB_DESCRIPTION_LENGTH = 15_000;

const document = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, { message: `${label} is required.`, abort: true })
    .min(MIN_INPUT_LENGTH, `${label} must be at least ${MIN_INPUT_LENGTH} characters.`)
    .max(max, `${label} must be at most ${max.toLocaleString('en-US')} characters.`);

export const analysisFormSchema = z.object({
  cvText: document('CV', MAX_CV_LENGTH),
  jobDescription: document('Job description', MAX_JOB_DESCRIPTION_LENGTH),
});
