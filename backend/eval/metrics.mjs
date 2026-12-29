/** Returns the names of the expectations this result fails. */
export function failedChecks(testCase, result) {
  const failures = [];
  const [low, high] = testCase.band;
  if (result.matchScore < low || result.matchScore > high) {
    failures.push(`score ${result.matchScore} outside ${low}-${high}`);
  }
  for (const [pattern, allowed] of Object.entries(testCase.skills)) {
    const regex = new RegExp(`\\b(${pattern})`, 'i');
    const found = result.skillsAnalysis.find((item) => regex.test(item.skill));
    if (!found) failures.push(`${pattern}: not listed`);
    else if (!allowed.includes(found.status)) failures.push(`${pattern}: ${found.status}`);
  }
  if (testCase.expectWarning && result.inputWarnings.length === 0) {
    failures.push('no input warning');
  }
  return failures;
}

export const countChecks = (testCase) =>
  1 + Object.keys(testCase.skills).length + (testCase.expectWarning ? 1 : 0);

export function summarizeCase(testCase, results) {
  const scores = results.map((result) => result.matchScore);
  const quotes = results.flatMap((r) => r.skillsAnalysis.filter((item) => item.evidence));
  const failures = results.flatMap((result) => failedChecks(testCase, result));
  return {
    id: testCase.id,
    scores,
    spread: scores.length ? Math.max(...scores) - Math.min(...scores) : null,
    labels: [...new Set(results.map((result) => result.recommendation))],
    checks: results.length * countChecks(testCase),
    failures,
    quotes: quotes.length,
    verifiedQuotes: quotes.filter((item) => item.evidenceVerified).length,
  };
}
