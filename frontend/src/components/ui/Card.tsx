import type { LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

interface CardProps {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}

export function Card({ title, icon: Icon, children, className = '' }: CardProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      <h3 id={headingId} className="mb-4 flex items-center gap-2 text-base font-semibold">
        <Icon aria-hidden className="size-4.5 text-indigo-600" />
        {title}
      </h3>
      {children}
    </section>
  );
}
