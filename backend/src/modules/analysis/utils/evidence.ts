// Keeps letters and digits of any language, plus + and # (C++, C#).
const normalize = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}+#]+/gu, ' ')
    .trim();

/**
 * Cheap hallucination guard: is the model's "quote" really in the CV?
 * Ignores case, punctuation and line breaks; "..." may join separate fragments.
 */
export function isQuotedFrom(quote: string, source: string): boolean {
  const haystack = ` ${normalize(source)} `;
  const fragments = quote.split(/\.{3}|…/).map(normalize).filter(Boolean);
  return fragments.length > 0 && fragments.every((part) => haystack.includes(` ${part} `));
}
