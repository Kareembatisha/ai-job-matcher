import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, requestAnalysis } from '../services/analysisApi.ts';
import type { AnalysisRequest, AnalysisResult } from '../types/analysis.ts';

export type AnalysisState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: AnalysisResult }
  | { status: 'error'; message: string };

export function useAnalysis() {
  const [state, setState] = useState<AnalysisState>({ status: 'idle' });
  // A ref blocks double submits even before React re-renders.
  const controllerRef = useRef<AbortController | null>(null);

  const analyze = useCallback(async (request: AnalysisRequest) => {
    if (controllerRef.current) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ status: 'loading' });

    try {
      const result = await requestAnalysis(request, controller.signal);
      setState({ status: 'success', result });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({
        status: 'error',
        message: error instanceof ApiError ? error.message : 'Something went wrong.',
      });
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState({ status: 'idle' });
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { state, analyze, cancel };
}
