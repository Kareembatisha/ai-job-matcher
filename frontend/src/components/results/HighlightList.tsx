import type { LucideIcon } from 'lucide-react';
import type { Importance } from '../../types/analysis.ts';
import { IMPORTANCE_STYLES } from '../../utils/styles.ts';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';

interface HighlightListProps {
  title: string;
  icon: LucideIcon;
  emptyText: string;
  items: { title: string; description: string; importance: Importance }[];
}

/** Shared layout for strengths and missing skills. */
export function HighlightList({ title, icon, emptyText, items }: HighlightListProps) {
  return (
    <Card title={title} icon={icon}>
      {items.length === 0 ? (
        <p className="text-sm text-slate-600">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item, index) => (
            <li key={index} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <h4 dir="auto" className="text-sm font-semibold">
                  {item.title}
                </h4>
                <Badge className={IMPORTANCE_STYLES[item.importance]}>{item.importance}</Badge>
              </div>
              <p dir="auto" className="mt-1 text-sm leading-6 text-slate-600">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
