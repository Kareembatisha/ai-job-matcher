import { CircleAlert, ClipboardList } from 'lucide-react';

export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <ClipboardList aria-hidden className="mx-auto mb-3 size-8 text-slate-400" />
      <h2 className="font-semibold">No analysis yet</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
        Paste your CV and a job description to get a match score, a skills comparison and interview
        topics.
      </p>
    </div>
  );
}

export function LoadingState({ onCancel }: { onCancel: () => void }) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-700">
          Comparing your CV with the job. This can take up to a minute.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
        >
          Cancel
        </button>
      </div>
      <div aria-hidden className="grid animate-pulse gap-4 md:grid-cols-2">
        <div className="h-44 rounded-xl bg-slate-200 md:col-span-2" />
        <div className="h-56 rounded-xl bg-slate-200" />
        <div className="h-56 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
      <CircleAlert aria-hidden className="size-5 shrink-0 text-red-700" />
      <div className="text-sm text-red-900">
        <p className="font-semibold">Analysis failed</p>
        <p>{message}</p>
        <p className="mt-1">Your text is still above, so you can try again.</p>
      </div>
    </div>
  );
}
