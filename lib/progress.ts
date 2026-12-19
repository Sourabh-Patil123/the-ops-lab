// Everything a visitor does is saved in this browser only, under these keys.
export const KEYS = {
  done: 'opslab-done',        // finished lessons { lessonId: 1 }
  last: 'opslab-last',        // last lesson opened { track, lesson, scene, at }
  days: 'opslab-days',        // days with activity { 'YYYY-MM-DD': count }
  labs: 'opslab-labs',        // finished labs { labId: 1 }
  certs: 'opslab-certs',      // exam results and certificates
  iq: 'opslab-iq',            // interview question marks
  scen: 'opslab-scn',         // best scenario scores
  cards: 'opslab-cmdcards',   // command flashcard results
  capstone: 'opslab-capstone', // ticked capstone checks { 'milestone:index': 1 }
  quiz: 'opslab-quiz',        // best lesson quiz score { lessonId: 0-3 }
  theme: 'opslab-theme',
} as const;

export function read<T = Record<string, unknown>>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
export function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

/** Local calendar day, e.g. 2026-12-18. */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Count one learning action today (lesson finished, lab done, exam taken...). Feeds the streak. */
export function logActivity() {
  const days = read<Record<string, number>>(KEYS.days, {});
  const k = dayKey();
  days[k] = (days[k] || 0) + 1;
  write(KEYS.days, days);
}

/** Current streak: consecutive days with activity, ending today or yesterday. */
export function streak(days: Record<string, number>) {
  const d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function bestStreak(days: Record<string, number>) {
  const ks = Object.keys(days).sort();
  let best = 0, run = 0, prev: Date | null = null;
  for (const k of ks) {
    const [y, m, dd] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, dd);
    run = prev && Math.round((cur.getTime() - prev.getTime()) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = cur;
  }
  return best;
}
