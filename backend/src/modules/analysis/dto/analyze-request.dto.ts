import { Transform, type TransformFnParams } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

// Mirrored in frontend/src/schemas/analysisForm.ts
export const MIN_INPUT_LENGTH = 50;
export const MAX_CV_LENGTH = 20_000;
export const MAX_JOB_DESCRIPTION_LENGTH = 15_000;

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : (value as unknown);

export class AnalyzeRequestDto {
  // Decorators run bottom-up; with stopAtFirstError the first failure wins.
  @Transform(trim)
  @MaxLength(MAX_CV_LENGTH, { message: `CV must be at most ${MAX_CV_LENGTH} characters.` })
  @MinLength(MIN_INPUT_LENGTH, { message: `CV must be at least ${MIN_INPUT_LENGTH} characters.` })
  @IsNotEmpty({ message: 'CV is required.' })
  @IsString({ message: 'CV is required and must be text.' })
  cvText!: string;

  @Transform(trim)
  @MaxLength(MAX_JOB_DESCRIPTION_LENGTH, {
    message: `Job description must be at most ${MAX_JOB_DESCRIPTION_LENGTH} characters.`,
  })
  @MinLength(MIN_INPUT_LENGTH, {
    message: `Job description must be at least ${MIN_INPUT_LENGTH} characters.`,
  })
  @IsNotEmpty({ message: 'Job description is required.' })
  @IsString({ message: 'Job description is required and must be text.' })
  jobDescription!: string;
}
