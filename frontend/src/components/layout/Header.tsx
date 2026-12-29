import { Target } from 'lucide-react';

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex items-center gap-2.5 rounded-md">
          <span className="grid size-9 place-items-center rounded-lg bg-indigo-600 text-white">
            <Target aria-hidden className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block font-semibold">AI Job Matcher</span>
            <span className="block text-xs text-slate-600">See how your CV fits a role</span>
          </span>
        </a>
        <nav aria-label="Main" className="flex gap-1 text-sm font-medium text-slate-700">
          <a href="#analyze" className="rounded-md px-3 py-2 hover:bg-slate-100">
            Analyze
          </a>
          <a href="#results" className="rounded-md px-3 py-2 hover:bg-slate-100">
            Results
          </a>
        </nav>
      </div>
    </header>
  );
}
