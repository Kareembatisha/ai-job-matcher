// Runs the real analysis service against the configured provider. Uses your API quota.
// Usage (from the project root): npm run eval -w backend -- --runs=3 --label=baseline
import 'reflect-metadata';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { AnalysisService } from '../dist/modules/analysis/analysis.service.js';
import { cases } from './cases.mjs';
import { summarizeCase } from './metrics.mjs';

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '3' },
    delay: { type: 'string', default: '40' }, // seconds; keeps free plans under their limits
    label: { type: 'string', default: 'run' },
    case: { type: 'string' }, // run a single case by id
  },
});

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const service = app.get(AnalysisService);

async function analyze(testCase) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return { result: await service.analyze(testCase) };
    } catch (error) {
      if (error.code !== 'AI_RATE_LIMITED' || attempt === 3) return { error: error.code };
      console.log('  rate limited, waiting 60s');
      await sleep(60_000);
    }
  }
}

const selected = cases.filter((item) => !values.case || item.id === values.case);
if (selected.length === 0) throw new Error(`Unknown case: ${values.case}`);

const report = { label: values.label, date: new Date().toISOString(), cases: [] };
let first = true;
for (const testCase of selected) {
  const results = [];
  const errors = [];
  for (let run = 1; run <= Number(values.runs); run += 1) {
    if (!first) await sleep(Number(values.delay) * 1000);
    first = false;
    const { result, error } = await analyze(testCase);
    if (result) results.push(result);
    else errors.push(error);
    console.log(`${testCase.id} #${run}: ${result ? result.matchScore : error}`);
  }
  report.cases.push({ ...summarizeCase(testCase, results), errors, results });
}
await app.close();

const sum = (pick) => report.cases.reduce((total, item) => total + pick(item), 0);
const spreads = report.cases.map((item) => item.spread).filter((spread) => spread !== null);
report.totals = {
  calls: selected.length * Number(values.runs),
  errors: sum((item) => item.errors.length),
  checksPassed: `${sum((item) => item.checks - item.failures.length)}/${sum((item) => item.checks)}`,
  verifiedQuotes: `${sum((item) => item.verifiedQuotes)}/${sum((item) => item.quotes)}`,
  meanSpread: spreads.length ? sum((item) => item.spread ?? 0) / spreads.length : null,
  maxSpread: spreads.length ? Math.max(...spreads) : null,
};

await mkdir('eval/results', { recursive: true });
await writeFile(`eval/results/${values.label}.json`, JSON.stringify(report, null, 2));
console.table(
  report.cases.map(({ id, scores, spread, labels }) => ({
    id,
    scores: scores.join(', '),
    spread,
    labels: labels.join(' / '),
  })),
);
for (const item of report.cases) {
  if (item.failures.length) console.log(`${item.id}: ${item.failures.join('; ')}`);
}
console.log(report.totals);
