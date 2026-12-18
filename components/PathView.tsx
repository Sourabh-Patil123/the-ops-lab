'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import { KEYS, read } from '@/lib/progress';

type Item = { id: string; t: string; href: string };
export type PathWeek = {
  n: number; title: string; goal: string;
  lessons: (Item & { min: number; color: string; track: string })[];
  labs: Item[]; scenarios: Item[]; exams: Item[]; extra: { label: string; href: string }[];
};

export default function PathView({ weeks }: { weeks: PathWeek[] }) {
  const [s, setS] = useState<{ done: Record<string, number>; labs: Record<string, number>; scn: Record<string, number>; certs: Record<string, unknown> } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => setS({ done: read(KEYS.done, {}), labs: read(KEYS.labs, {}), scn: read(KEYS.scen, {}), certs: read(KEYS.certs, {}) }), []);

  const stat = (w: PathWeek) => {
    const items = [...w.lessons.map((l) => !!s?.done[l.id]), ...w.labs.map((l) => !!s?.labs[l.id]), ...w.scenarios.map((x) => s?.scn[x.id] != null), ...w.exams.map((x) => !!s?.certs[x.id])];
    return { done: items.filter(Boolean).length, total: items.length };
  };
  const current = s ? weeks.find((w) => { const x = stat(w); return x.done < x.total; })?.n ?? null : null;
  const shown = open ?? current ?? 1;

  return (
    <>
      <Header active="none" />
      <main id="main" className="pg path">
        <div className="pg-head">
          <div>
            <h1>DevOps in 8 weeks</h1>
            <p>A guided order through the whole site. Each week: lessons first, then labs to practise, incident scenarios to test your judgement, and the track exam. About 2 to 3 hours of lessons a week, plus practice. Ticks come from your saved progress.</p>
          </div>
        </div>
        <h2 className="sr-only">Weeks</h2>
        <ol className="path-weeks">
          {weeks.map((w) => {
            const x = stat(w); const pct = x.total ? Math.round((x.done / x.total) * 100) : 0;
            const mins = w.lessons.reduce((a, l) => a + l.min, 0);
            const isOpen = shown === w.n;
            return (
              <li key={w.n} className={`panel pweek ${current === w.n ? 'now' : ''} ${pct === 100 ? 'complete' : ''}`}>
                <button className="pweek-head" onClick={() => setOpen(isOpen ? 0 : w.n)} aria-expanded={isOpen} aria-controls={`week-${w.n}`}>
                  <span className="pweek-n">{pct === 100 ? '✓' : w.n}</span>
                  <span className="pweek-t">
                    <small>Week {w.n}{current === w.n ? ' · you are here' : ''}</small>
                    <b>{w.title}</b>
                    <span>{w.goal}</span>
                  </span>
                  <span className="pweek-meta">
                    <span>{w.lessons.length} lessons · {Math.round(mins / 6) / 10} h</span>
                    <span className="prog"><i style={{ width: `${pct}%` }} /></span>
                    <span>{x.done}/{x.total} done</span>
                  </span>
                </button>
                {isOpen && (
                  <div className="pweek-body" id={`week-${w.n}`}>
                    <div>
                      <h3>Lessons</h3>
                      <ul>{w.lessons.map((l) => <li key={l.id} className={s?.done[l.id] ? 'done' : ''}><i aria-hidden>{s?.done[l.id] ? '✓' : ''}</i><Link href={l.href}>{l.t}</Link><em style={{ ['--tc' as string]: l.color }}>{l.track} · {l.min}m</em>{s?.done[l.id] && <span className="sr-only"> (done)</span>}</li>)}</ul>
                    </div>
                    <div>
                      {w.labs.length > 0 && <><h3>Labs</h3><ul>{w.labs.map((l) => <li key={l.id} className={s?.labs[l.id] ? 'done' : ''}><i aria-hidden>{s?.labs[l.id] ? '✓' : ''}</i><Link href={l.href}>{l.t}</Link>{s?.labs[l.id] && <span className="sr-only"> (done)</span>}</li>)}</ul></>}
                      {w.scenarios.length > 0 && <><h3>Incident scenarios</h3><ul>{w.scenarios.map((l) => <li key={l.id} className={s?.scn[l.id] != null ? 'done' : ''}><i aria-hidden>{s?.scn[l.id] != null ? '✓' : ''}</i><Link href={l.href}>{l.t}</Link>{s?.scn[l.id] != null && <span className="sr-only"> (done)</span>}</li>)}</ul></>}
                      {(w.exams.length > 0 || w.extra.length > 0) && <><h3>Check yourself</h3><ul>
                        {w.exams.map((l) => <li key={l.id} className={s?.certs[l.id] ? 'done' : ''}><i aria-hidden>{s?.certs[l.id] ? '✓' : ''}</i><Link href={l.href}>{l.t}</Link>{s?.certs[l.id] && <span className="sr-only"> (passed)</span>}</li>)}
                        {w.extra.map((l) => <li key={l.href}><i aria-hidden>→</i><Link href={l.href}>{l.label}</Link></li>)}
                      </ul></>}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </main>
    </>
  );
}
