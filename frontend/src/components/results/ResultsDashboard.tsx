import {
  BriefcaseBusiness,
  CircleCheck,
  CircleX,
  Lightbulb,
  MessagesSquare,
  TriangleAlert,
} from 'lucide-react';
import type { AnalysisResult } from '../../types/analysis.ts';
import { Card } from '../ui/Card.tsx';
import { HighlightList } from './HighlightList.tsx';
import { ScoreCard } from './ScoreCard.tsx';
import { SkillsComparison } from './SkillsComparison.tsx';

export function ResultsDashboard({ result }: { result: AnalysisResult }) {
  const experience = result.experienceAnalysis;

  return (
    <div className="space-y-4">
      {result.inputWarnings.length > 0 && (
        <div className="flex gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          <TriangleAlert aria-hidden className="size-5 shrink-0" />
          <ul className="space-y-1">
            {result.inputWarnings.map((warning, index) => (
              <li key={index} dir="auto">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ScoreCard
        matchScore={result.matchScore}
        recommendation={result.recommendation}
        summary={result.summary}
      />

      <div className="grid items-start gap-4 md:grid-cols-2">
        <HighlightList
          title="Strengths"
          icon={CircleCheck}
          emptyText="No clear strengths were found for this role."
          items={result.strengths}
        />
        <HighlightList
          title="Missing Skills"
          icon={CircleX}
          emptyText="No important gaps were found."
          items={result.missingSkills.map((item) => ({ ...item, title: item.skill }))}
        />
      </div>

      <SkillsComparison skills={result.skillsAnalysis} />

      <Card title="Experience Analysis" icon={BriefcaseBusiness}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Required experience</dt>
            <dd dir="auto" className="mt-1 font-medium">
              {experience.requiredExperience}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-slate-500">Shown in your CV</dt>
            <dd dir="auto" className="mt-1 font-medium">
              {experience.candidateExperience}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Assessment</dt>
            <dd dir="auto" className="mt-1 leading-6">
              {experience.assessment}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card title="Improvement Suggestions" icon={Lightbulb}>
          <ol className="space-y-3">
            {result.improvementSuggestions.map((item, index) => (
              <li key={index} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                  {index + 1}
                </span>
                <div dir="auto">
                  <h4 className="text-sm font-semibold">{item.title}</h4>
                  <p className="text-sm leading-6 text-slate-600">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Interview Preparation" icon={MessagesSquare}>
          <p className="mb-3 text-sm text-slate-600">Technical topics worth reviewing:</p>
          <ul className="flex flex-wrap gap-2">
            {result.interviewTopics.map((topic, index) => (
              <li
                key={index}
                dir="auto"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm"
              >
                {topic}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
