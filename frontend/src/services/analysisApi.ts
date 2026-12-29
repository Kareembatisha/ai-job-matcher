import { analysisResultSchema } from '../schemas/analysisResult.ts';
import type { AnalysisRequest, AnalysisResult } from '../types/analysis.ts';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export class ApiError extends Error {}

export async function requestAnalysis(
  request: AnalysisRequest,
  signal?: AbortSignal,
): Promise<AnalysisResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('Cannot reach the server. Check that the backend is running and try again.');
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(errorMessage(body));

  const result = analysisResultSchema.safeParse(body);
  if (!result.success) throw new ApiError('The server returned an unexpected response.');
  return result.data;
}

function errorMessage(body: unknown): string {
  if (typeof body === 'object' && body !== null) {
    if ('details' in body && Array.isArray(body.details)) return body.details.join(' ');
    if ('message' in body && typeof body.message === 'string') return body.message;
  }
  return 'The analysis failed. Please try again.';
}
