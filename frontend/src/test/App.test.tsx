import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.tsx';
import type { AnalysisResult } from '../types/analysis.ts';

const cv = 'Frontend developer with 3 years of React and TypeScript experience.';
const job = 'Forward Deployed Engineer needed with TypeScript, NestJS and LLM skills.';

const result: AnalysisResult = {
  matchScore: 78,
  recommendation: 'Good Match',
  summary: 'A solid frontend base with backend gaps.',
  strengths: [{ title: 'TypeScript Experience', description: 'Shown.', importance: 'high' }],
  missingSkills: [{ skill: 'RAG', description: 'Not demonstrated.', importance: 'medium' }],
  skillsAnalysis: [
    {
      skill: 'React',
      status: 'matched',
      explanation: 'In the CV.',
      evidence: 'React and TypeScript',
      evidenceVerified: true,
    },
    {
      skill: 'Azure',
      status: 'missing',
      explanation: 'No mention.',
      evidence: null,
      evidenceVerified: false,
    },
  ],
  experienceAnalysis: {
    requiredExperience: '2-5 years',
    candidateExperience: '3 years',
    assessment: 'Meets the requirement.',
  },
  improvementSuggestions: [{ title: 'Build a RAG project', description: 'Small and real.' }],
  interviewTopics: ['REST APIs'],
  inputWarnings: [],
};

const fetchMock = vi.fn<typeof fetch>();
const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const cvField = () => screen.getByRole('textbox', { name: /your cv/i });
const jobField = () => screen.getByRole('textbox', { name: /job description/i });
const submit = () => screen.getByRole('button', { name: /analyze my match|analyzing/i });

function fill(cvText = cv, jobText = job) {
  fireEvent.change(cvField(), { target: { value: cvText } });
  fireEvent.change(jobField(), { target: { value: jobText } });
}

describe('AI Job Matcher', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
  });

  it('renders the form and the empty state', () => {
    expect(cvField()).toBeInTheDocument();
    expect(jobField()).toBeInTheDocument();
    expect(submit()).toBeEnabled();
    expect(screen.getByText('No analysis yet')).toBeInTheDocument();
  });

  it('requires both fields and does not call the API', async () => {
    await userEvent.click(submit());
    expect(screen.getByText('CV is required.')).toBeInTheDocument();
    expect(screen.getByText('Job description is required.')).toBeInTheDocument();
    expect(cvField()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats whitespace as empty', async () => {
    fill('   \n   ', job);
    await userEvent.click(submit());
    expect(screen.getByText('CV is required.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('enforces the character limit and shows the count', async () => {
    fill('a'.repeat(20_001));
    expect(screen.getByText('20,001 / 20,000')).toBeInTheDocument();
    await userEvent.click(submit());
    expect(screen.getByText('CV must be at most 20,000 characters.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears one field', async () => {
    fill();
    await userEvent.click(screen.getByRole('button', { name: 'Clear Your CV' }));
    expect(cvField()).toHaveValue('');
    expect(jobField()).toHaveValue(job);
  });

  it('fills the CV from an uploaded file', async () => {
    const input = screen.getByLabelText('Upload Your CV file');
    await userEvent.upload(input, new File([`${cv}\n\n\n\nSkills`], 'cv.txt'));
    await waitFor(() => expect(cvField()).toHaveValue(`${cv}\n\nSkills`));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['an unsupported type', new File(['x'], 'cv.png'), /use a pdf, word/i],
    ['an empty file', new File(['   '], 'cv.txt'), /no text found/i],
    ['a huge file', new File(['a'.repeat(5 * 1024 * 1024 + 1)], 'cv.txt'), /larger than 5 mb/i],
  ])('rejects %s and keeps the current text', async (_name, file, message) => {
    fill();
    const input = screen.getByLabelText('Upload Your CV file');
    // applyAccept: false lets the unsupported type reach our own check.
    await userEvent.upload(input, file, { applyAccept: false });
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(cvField()).toHaveValue(cv);
  });

  it('shows loading and blocks duplicate submissions', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    fill();
    await userEvent.click(submit());
    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent('Analyzing');
    fireEvent.submit(submit().closest('form')!);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('can cancel a running analysis', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    fill();
    await userEvent.click(submit());
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(submit()).toBeEnabled();
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it('sends trimmed input and renders every result section', async () => {
    fetchMock.mockResolvedValue(respond(result));
    fill(`  ${cv}  `);
    await userEvent.click(submit());

    expect(await screen.findByRole('progressbar', { name: 'Overall Match' })).toHaveAttribute(
      'aria-valuenow',
      '78',
    );
    for (const name of [
      'Strengths',
      'Missing Skills',
      'Skills Comparison',
      'Experience Analysis',
      'Improvement Suggestions',
      'Interview Preparation',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
    expect(screen.getByText('Found in your CV')).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      cvText: cv,
      jobDescription: job,
    });
  });

  it('filters the skills comparison', async () => {
    fetchMock.mockResolvedValue(respond(result));
    fill();
    await userEvent.click(submit());
    const table = await screen.findByRole('region', { name: 'Skills Comparison' });

    await userEvent.click(within(table).getByRole('button', { name: 'Missing (1)' }));
    expect(within(table).getByText('Azure')).toBeInTheDocument();
    expect(within(table).queryByText('React')).not.toBeInTheDocument();
  });

  it.each([
    ['an API error', () => Promise.resolve(respond({ message: 'AI is busy.' }, 503)), 'AI is busy.'],
    ['a network failure', () => Promise.reject(new TypeError('x')), /cannot reach the server/i],
    ['a malformed result', () => Promise.resolve(respond({ matchScore: 1 })), /unexpected response/i],
  ])('shows %s', async (_name, reply, message) => {
    fetchMock.mockImplementation(reply);
    fill();
    await userEvent.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(submit()).toBeEnabled();
  });
});
