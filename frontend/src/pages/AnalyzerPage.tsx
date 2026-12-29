import { useEffect, useRef } from 'react';
import { AnalysisForm } from '../components/form/AnalysisForm.tsx';
import { ResultsDashboard } from '../components/results/ResultsDashboard.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../components/results/StatusPanels.tsx';
import { useAnalysis } from '../hooks/useAnalysis.ts';

export function AnalyzerPage() {
  const { state, analyze, cancel } = useAnalysis();
  const resultsRef = useRef<HTMLElement>(null);

  // Bring the outcome into view and move keyboard / screen reader focus to it.
  useEffect(() => {
    if (state.status === 'idle') return;
    resultsRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    if (state.status !== 'loading') resultsRef.current?.focus({ preventScroll: true });
  }, [state.status]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          How well do you match the job?
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Get an evidence-based comparison of your CV and a job description: strengths, gaps and what
          to prepare for.
        </p>
      </div>

      <AnalysisForm isLoading={state.status === 'loading'} onSubmit={analyze} />

      <p role="status" className="sr-only">
        {state.status === 'loading' && 'Analysis in progress.'}
        {state.status === 'success' && 'Analysis complete.'}
      </p>

      <section
        id="results"
        ref={resultsRef}
        tabIndex={-1}
        aria-label="Results"
        className="mt-10 scroll-mt-4 outline-none"
      >
        {state.status === 'idle' && <EmptyState />}
        {state.status === 'loading' && <LoadingState onCancel={cancel} />}
        {state.status === 'error' && <ErrorAlert message={state.message} />}
        {state.status === 'success' && (
          <>
            <h2 className="mb-4 text-xl font-semibold">Your match report</h2>
            <ResultsDashboard result={state.result} />
          </>
        )}
      </section>
    </main>
  );
}
