import type { Importance, Recommendation, SkillStatus } from '../types/analysis.ts';

export const STATUS_STYLES: Record<SkillStatus, { label: string; badge: string; bar: string }> = {
  matched: { label: 'Matched', badge: 'bg-green-50 text-green-800 ring-green-600/20', bar: 'bg-green-600' },
  partial: { label: 'Partial', badge: 'bg-orange-50 text-orange-800 ring-orange-600/20', bar: 'bg-orange-500' },
  missing: { label: 'Missing', badge: 'bg-red-50 text-red-800 ring-red-600/20', bar: 'bg-red-600' },
};

export const IMPORTANCE_STYLES: Record<Importance, string> = {
  high: 'bg-slate-900 text-white ring-slate-900',
  medium: 'bg-slate-200 text-slate-800 ring-slate-300',
  low: 'bg-white text-slate-600 ring-slate-300',
};

export const RECOMMENDATION_STYLES: Record<Recommendation, { ring: string; text: string }> = {
  'Excellent Match': { ring: 'stroke-green-600', text: 'text-green-700' },
  'Good Match': { ring: 'stroke-indigo-600', text: 'text-indigo-700' },
  'Partial Match': { ring: 'stroke-orange-500', text: 'text-orange-700' },
  'Low Match': { ring: 'stroke-red-600', text: 'text-red-700' },
};
