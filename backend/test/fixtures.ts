import type { AiAnalysis } from '../src/modules/analysis/schema/analysis.schema.js';

export const cvText =
  'Frontend developer with 3 years of experience building React and TypeScript dashboards.';
export const jobDescription =
  'We are hiring a Forward Deployed Engineer with TypeScript, NestJS and LLM integration skills.';

export const aiAnalysis: AiAnalysis = {
  matchScore: 72,
  summary: 'Good frontend base with backend and AI gaps.',
  strengths: [{ title: 'TypeScript', description: 'Used in dashboards.', importance: 'high' }],
  missingSkills: [{ skill: 'NestJS', description: 'Not demonstrated.', importance: 'high' }],
  skillsAnalysis: [
    {
      skill: 'TypeScript',
      status: 'matched',
      explanation: 'Stated in the CV.',
      evidence: 'React and TypeScript dashboards',
    },
    {
      skill: 'LLM integration',
      status: 'partial',
      explanation: 'Claimed by the model.',
      evidence: 'shipped an LLM chatbot',
    },
    { skill: 'NestJS', status: 'missing', explanation: 'No mention.', evidence: null },
  ],
  experienceAnalysis: {
    requiredExperience: 'Not specified',
    candidateExperience: '3 years',
    assessment: 'Likely sufficient.',
  },
  improvementSuggestions: [{ title: 'Build a NestJS API', description: 'Ship a small service.' }],
  interviewTopics: ['TypeScript', 'REST APIs'],
  inputWarnings: [],
};
