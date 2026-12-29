import { FileText, LoaderCircle, Lock, Sparkles } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { SAMPLE_CV, SAMPLE_JOB_DESCRIPTION } from '../../assets/sampleData.ts';
import {
  analysisFormSchema,
  MAX_CV_LENGTH,
  MAX_JOB_DESCRIPTION_LENGTH,
} from '../../schemas/analysisForm.ts';
import type { AnalysisRequest } from '../../types/analysis.ts';
import { DocumentInput } from './DocumentInput.tsx';

type Errors = Partial<Record<keyof AnalysisRequest, string>>;

function validate(values: AnalysisRequest): Errors {
  const result = analysisFormSchema.safeParse(values);
  const errors: Errors = {};
  for (const issue of result.error?.issues ?? []) {
    errors[issue.path[0] as keyof AnalysisRequest] ??= issue.message;
  }
  return errors;
}

interface AnalysisFormProps {
  isLoading: boolean;
  onSubmit: (request: AnalysisRequest) => void;
}

export function AnalysisForm({ isLoading, onSubmit }: AnalysisFormProps) {
  const [values, setValues] = useState<AnalysisRequest>({ cvText: '', jobDescription: '' });
  // Errors appear after the first submit attempt, then update as the user types.
  const [submitted, setSubmitted] = useState(false);
  const cvRef = useRef<HTMLTextAreaElement>(null);
  const jobRef = useRef<HTMLTextAreaElement>(null);
  const errors = submitted ? validate(values) : {};

  const setValue = (field: keyof AnalysisRequest) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const parsed = analysisFormSchema.safeParse(values);
    if (parsed.success) {
      onSubmit(parsed.data);
      return;
    }
    (validate(values).cvText ? cvRef : jobRef).current?.focus();
  }

  return (
    <form id="analyze" noValidate onSubmit={handleSubmit} className="scroll-mt-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <DocumentInput
          ref={cvRef}
          id="cv-text"
          label="Your CV"
          allowUpload
          placeholder="Upload a file above, or paste your CV: summary, experience, projects, skills, education…"
          value={values.cvText}
          maxLength={MAX_CV_LENGTH}
          error={errors.cvText}
          disabled={isLoading}
          onChange={setValue('cvText')}
        />
        <DocumentInput
          ref={jobRef}
          id="job-description"
          label="Job Description"
          placeholder="Paste the full job posting: responsibilities, requirements, nice-to-haves…"
          value={values.jobDescription}
          maxLength={MAX_JOB_DESCRIPTION_LENGTH}
          error={errors.jobDescription}
          disabled={isLoading}
          onChange={setValue('jobDescription')}
        />
      </div>

      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs text-slate-600">
          <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          Not saved by this app. The text is sent to an external AI service for analysis.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              setValues({ cvText: SAMPLE_CV, jobDescription: SAMPLE_JOB_DESCRIPTION })
            }
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-50"
          >
            <FileText aria-hidden className="size-4" />
            Use sample data
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoading ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <Sparkles aria-hidden className="size-4" />
            )}
            {isLoading ? 'Analyzing…' : 'Analyze My Match'}
          </button>
        </div>
      </div>
    </form>
  );
}
