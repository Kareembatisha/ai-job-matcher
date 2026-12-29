import { recommendationFor } from '../src/modules/analysis/schema/analysis.schema.js';
import { isQuotedFrom } from '../src/modules/analysis/utils/evidence.js';

describe('recommendationFor', () => {
  it.each([
    [100, 'Excellent Match'],
    [85, 'Excellent Match'],
    [84, 'Good Match'],
    [70, 'Good Match'],
    [69, 'Partial Match'],
    [50, 'Partial Match'],
    [49, 'Low Match'],
    [0, 'Low Match'],
  ])('%i -> %s', (score, label) => {
    expect(recommendationFor(score)).toBe(label);
  });
});

describe('isQuotedFrom', () => {
  const cv = 'Built REST APIs in C# and Node.js.\n• Led a team of four.';

  it.each(['rest apis in C#', 'Node.js', 'Built REST ... team of four'])('finds "%s"', (quote) => {
    expect(isQuotedFrom(quote, cv)).toBe(true);
  });

  it.each(['Built GraphQL APIs', 'REST API', 'in C and', ''])('rejects "%s"', (quote) => {
    expect(isQuotedFrom(quote, cv)).toBe(false);
  });
});
