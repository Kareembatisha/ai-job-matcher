import { BadgeCheck, ListChecks, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisResult, SkillStatus } from '../../types/analysis.ts';
import { STATUS_STYLES } from '../../utils/styles.ts';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';

type Filter = SkillStatus | 'all';

const STATUSES: SkillStatus[] = ['matched', 'partial', 'missing'];

export function SkillsComparison({ skills }: { skills: AnalysisResult['skillsAnalysis'] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const count = (status: SkillStatus) => skills.filter((skill) => skill.status === status).length;
  const visible = filter === 'all' ? skills : skills.filter((skill) => skill.status === filter);

  return (
    <Card title="Skills Comparison" icon={ListChecks}>
      <div aria-hidden className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
        {STATUSES.map((status) => (
          <div
            key={status}
            className={STATUS_STYLES[status].bar}
            style={{ width: `${(count(status) / Math.max(skills.length, 1)) * 100}%` }}
          />
        ))}
      </div>

      <div role="group" aria-label="Filter skills" className="mb-4 flex flex-wrap gap-2">
        {(['all', ...STATUSES] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className="cursor-pointer rounded-full border border-slate-300 px-3 py-1 text-sm transition hover:bg-slate-100 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800"
          >
            {option === 'all'
              ? `All (${skills.length})`
              : `${STATUS_STYLES[option].label} (${count(option)})`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-slate-600">No skills in this group.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((item) => (
            <li key={`${item.skill}-${item.status}`} className="py-3 sm:flex sm:gap-4">
              <div className="mb-1 flex items-center justify-between gap-2 sm:w-56 sm:shrink-0 sm:items-start">
                <h4 dir="auto" className="text-sm font-semibold">
                  {item.skill}
                </h4>
                <Badge className={STATUS_STYLES[item.status].badge}>
                  {STATUS_STYLES[item.status].label}
                </Badge>
              </div>
              <div className="min-w-0 text-sm leading-6 text-slate-600">
                <p dir="auto">{item.explanation}</p>
                {item.evidence && (
                  <figure className="mt-1.5 border-s-2 border-slate-200 ps-3">
                    <blockquote dir="auto" className="text-slate-700">
                      “{item.evidence}”
                    </blockquote>
                    {item.evidenceVerified ? (
                      <figcaption className="flex items-center gap-1 text-xs text-green-700">
                        <BadgeCheck aria-hidden className="size-3.5" />
                        Found in your CV
                      </figcaption>
                    ) : (
                      <figcaption className="flex items-center gap-1 text-xs text-orange-700">
                        <TriangleAlert aria-hidden className="size-3.5" />
                        Not found word for word in your CV. Check this claim.
                      </figcaption>
                    )}
                  </figure>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
