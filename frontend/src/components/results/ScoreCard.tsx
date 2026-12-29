import type { AnalysisResult } from '../../types/analysis.ts';
import { RECOMMENDATION_STYLES } from '../../utils/styles.ts';

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type ScoreCardProps = Pick<AnalysisResult, 'matchScore' | 'recommendation' | 'summary'>;

export function ScoreCard({ matchScore, recommendation, summary }: ScoreCardProps) {
  const score = Math.round(matchScore);
  const style = RECOMMENDATION_STYLES[recommendation];

  return (
    <section
      aria-label="Overall match"
      className="flex flex-col items-center gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row"
    >
      <div className="flex shrink-0 flex-col items-center">
        <div
          role="progressbar"
          aria-label="Overall Match"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative size-36"
        >
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="10" className="stroke-slate-200" />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - score / 100)}
              className={`transition-[stroke-dashoffset] duration-700 ${style.ring}`}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-3xl font-bold">
            {score}%
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-600">Overall Match</p>
      </div>
      <div className="text-center sm:text-start">
        <p className={`text-xl font-semibold ${style.text}`}>{recommendation}</p>
        <p dir="auto" className="mt-2 leading-7 text-slate-700">
          {summary}
        </p>
        <p className="mt-3 text-xs text-slate-500">
          An AI-assisted estimate. It is not an ATS score or a probability of being hired.
        </p>
      </div>
    </section>
  );
}
