export type QuizQ = { q: string; opts: string[]; a: number; why: string };
export type Quiz = QuizQ[];

/**
 * One quiz question. Write the options in any order; they are shuffled the same way on every
 * build (seeded by the question text), so the right answer is not always in the same place.
 */
export function Q(q: string, opts: string[], a: number, why: string): QuizQ {
  let h = 2166136261;
  for (let i = 0; i < q.length; i++) { h ^= q.charCodeAt(i); h = Math.imul(h, 16777619); }
  const order = opts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507); const j = (h >>> 0) % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return { q, opts: order.map((i) => opts[i]), a: order.indexOf(a), why };
}
