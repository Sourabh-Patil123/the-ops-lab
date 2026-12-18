'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import Backup from './Backup';
import { KEYS, read, streak, bestStreak, dayKey } from '@/lib/progress';

export type Summary = {
  tracks: { id: string; name: string; color: string; lessons: { id: string; t: string; min: number }[]; iq: string[] }[];
  labs: { id: string; title: string; track: string }[];
  scenarios: { id: string; title: string; topic: string }[];
};
type Saved = {
  done: Record<string, number>; labs: Record<string, number>; days: Record<string, number>;
  certs: Record<string, { name: string; score: number; date: string }>; iq: Record<string, string>; scn: Record<string, number>;
};
const load = (): Saved => ({
  done: read(KEYS.done, {}), labs: read(KEYS.labs, {}), days: read(KEYS.days, {}),
  certs: read(KEYS.certs, {}), iq: read(KEYS.iq, {}), scn: read(KEYS.scen, {}),
});

const WEEKS = 16;

export default function Progress({ s }: { s: Summary }) {
  const [d, setD] = useState<Saved | null>(null);
  useEffect(() => setD(load()), []);

  const lessons = useMemo(() => s.tracks.flatMap((t) => t.lessons.map((l) => ({ ...l, track: t }))), [s]);
  // the 16-week activity grid, Monday-first columns ending this week
  const grid = useMemo(() => {
    const end = new Date(); const start = new Date(end);
    start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    const cols: { k: string; n: number; future: boolean; label: string }[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col = [];
      for (let i = 0; i < 7; i++) {
        const x = new Date(start); x.setDate(start.getDate() + w * 7 + i);
        const k = dayKey(x);
        col.push({ k, n: d?.days[k] ?? 0, future: x > end, label: x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) });
      }
      cols.push(col);
    }
    return cols;
  }, [d]);

  if (!d) return (<><Header active="none" /><main className="pg" id="main"><p>Loading your progress…</p></main></>);

  const cur = streak(d.days), best = bestStreak(d.days);
  const active = Object.keys(d.days).length;
  const today = d.days[dayKey()] ?? 0;
  const finished = lessons.filter((l) => d.done[l.id]).length;
  const minutes = lessons.filter((l) => d.done[l.id]).reduce((a, l) => a + l.min, 0);
  const labsDone = s.labs.filter((l) => d.labs[l.id]).length;
  const certs = Object.keys(d.certs).length;
  const knew = Object.values(d.iq).filter((m) => m === 'knew').length;
  const scnDone = s.scenarios.filter((x) => d.scn[x.id] != null).length;
  const next = lessons.find((l) => !d.done[l.id]);
  const nextLab = s.labs.find((l) => !d.labs[l.id]);
  const empty = !finished && !labsDone && !certs && !Object.keys(d.iq).length && !scnDone;

  return (
    <>
      <Header active="none" />
      <main id="main" className="pg prog-page">
        <div className="pg-head">
          <div>
            <h1>My progress</h1>
            <p>Everything here is saved in this browser only. Use <a href="#backup">Back up</a> to move it to another device.</p>
          </div>
        </div>

        <section className="streak panel" aria-label="Daily streak">
          <div className="flame" aria-hidden>{cur ? '🔥' : '🌱'}</div>
          <div>
            <b>{cur} day{cur === 1 ? '' : 's'}</b>
            <span>{cur ? (today ? 'Streak kept today. Come back tomorrow to keep it going.' : 'Do one lesson, lab or exam today to keep your streak.') : 'Finish a lesson, lab, exam or interview question to start a streak.'}</span>
          </div>
          <dl>
            <div><dt>Best streak</dt><dd>{best} day{best === 1 ? '' : 's'}</dd></div>
            <div><dt>Active days</dt><dd>{active}</dd></div>
          </dl>
        </section>

        <section className="panel heat" aria-label={`Activity over the last ${WEEKS} weeks`}>
          <h2>Last {WEEKS} weeks</h2>
          <div className="heat-grid">
            {grid.map((col, w) => (
              <div key={w} className="heat-col">
                {col.map((c) => <i key={c.k} className={`l${c.future ? 'x' : c.n === 0 ? 0 : c.n < 3 ? 1 : c.n < 6 ? 2 : 3}`} title={c.future ? '' : `${c.label}: ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`} />)}
              </div>
            ))}
          </div>
          <div className="heat-key" aria-hidden>Less <i className="l0" /><i className="l1" /><i className="l2" /><i className="l3" /> More</div>
        </section>

        <div className="pstats">
          <div className="panel"><small>Lessons</small><b>{finished}<span>/{lessons.length}</span></b><div className="prog"><i style={{ width: `${(finished / lessons.length) * 100}%` }} /></div></div>
          <div className="panel"><small>Learning time</small><b>{minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`}</b><span className="ps-sub">of finished lessons</span></div>
          <div className="panel"><small>Labs</small><b>{labsDone}<span>/{s.labs.length}</span></b><div className="prog"><i style={{ width: `${(labsDone / s.labs.length) * 100}%` }} /></div></div>
          <div className="panel"><small>Certificates</small><b>{certs}<span>/{s.tracks.length}</span></b><div className="prog"><i style={{ width: `${(certs / s.tracks.length) * 100}%` }} /></div></div>
          <div className="panel"><small>Interview answers you knew</small><b>{knew}</b><span className="ps-sub">{Object.keys(d.iq).length} practised</span></div>
          <div className="panel"><small>Incidents solved</small><b>{scnDone}<span>/{s.scenarios.length}</span></b><div className="prog"><i style={{ width: `${(scnDone / s.scenarios.length) * 100}%` }} /></div></div>
        </div>

        {(next || nextLab) && (
          <section className="panel pnext">
            <h2>{empty ? 'Start here' : 'Up next'}</h2>
            <div className="pnext-row">
              {next && <Link className="btn pri" href={`/learn/${next.track.id}/${next.id}/`}>Lesson: {next.t} →</Link>}
              {nextLab && <Link className="btn" href={`/labs/?lab=${nextLab.id}`}>Lab: {nextLab.title} →</Link>}
              <Link className="btn" href="/path/">See the 8-week path</Link>
            </div>
          </section>
        )}

        <h2 className="ph2">By track</h2>
        <div className="ptracks">
          {s.tracks.map((t) => {
            const n = t.lessons.filter((l) => d.done[l.id]).length;
            const k = t.iq.filter((id) => d.iq[id] === 'knew').length;
            const c = d.certs[t.id];
            const nl = t.lessons.find((l) => !d.done[l.id]);
            return (
              <div key={t.id} className="panel ptrack" style={{ ['--tc' as string]: t.color }}>
                <h3>{t.name}</h3>
                <div className="ptrack-row"><span>Lessons</span><div className="prog"><i style={{ width: `${(n / t.lessons.length) * 100}%`, background: t.color }} /></div><em>{n}/{t.lessons.length}</em></div>
                <div className="ptrack-row"><span>Interview</span><div className="prog"><i style={{ width: `${t.iq.length ? (k / t.iq.length) * 100 : 0}%`, background: t.color }} /></div><em>{k}/{t.iq.length}</em></div>
                <p>{c ? <>✓ Certified, {c.score}% on {c.date}</> : n === t.lessons.length ? <Link href="/certification/">Take the {t.name} exam →</Link> : nl ? <Link href={`/learn/${t.id}/${nl.id}/`}>Next: {nl.t} →</Link> : null}</p>
              </div>
            );
          })}
        </div>

        <Backup onRestore={() => setD(load())} />
      </main>
    </>
  );
}
