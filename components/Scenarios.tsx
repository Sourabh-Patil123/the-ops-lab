'use client';
import { useEffect, useState } from 'react';
import { logActivity } from '@/lib/progress';
import Link from 'next/link';
import { TRACKS } from '@/content/curriculum';
import { SCENARIOS, type Scenario } from '@/content/scenarios';

type Pick = { stage: number; choice: number };
const KEY = 'opslab-scn';
// stable shuffle so the best move is not always first
const h = (x: string) => { let v = 2166136261; for (let i = 0; i < x.length; i++) v = Math.imul(v ^ x.charCodeAt(i), 16777619); return v >>> 0; };

export default function Scenarios({ topic, onExit, start }: { topic?: string; onExit?: () => void; start?: string }) {
  const list = SCENARIOS.filter((s) => !topic || s.topic === topic);
  const [sc, setSc] = useState<Scenario | null>(() => SCENARIOS.find((x) => x.id === start) ?? null);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [best, setBest] = useState<Record<string, number>>({});
  useEffect(() => { try { setBest(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} }, []);

  const open = (s: Scenario) => { setSc(s); setPicks([]); window.scrollTo?.(0, 0); };
  if (!sc) return (
    <div className="sc-list">
      <p className="iq-count" style={{ maxWidth: 720 }}>Play through a real on-call incident. Pick your next move at each step: every move shows what you would really see, and wrong moves add minutes of downtime. At the end you get the root cause, the ideal path and a score.</p>
      <div className="fc-decks">
        {list.map((s) => { const t = TRACKS.find((x) => x.id === s.topic); return (
          <button key={s.id} className="fc-deck panel sc-card" onClick={() => open(s)} style={{ ['--tc' as string]: t?.color }}>
            <small style={{ color: t?.color, fontWeight: 600 }}>{t?.name} · {s.level}</small>
            <b>{s.title}</b>
            <span className="sc-alert-mini">{s.alert}</span>
            <span>{best[s.id] != null ? `Best: ${best[s.id]} min of downtime` : 'Not played yet'}</span>
          </button>); })}
      </div>
      {onExit && <button className="btn" style={{ marginTop: 14 }} onClick={onExit}>← Back</button>}
    </div>
  );

  const stageNow = (() => { let s = 0; for (const p of picks) if (sc.stages[p.stage].choices[p.choice].best) s = p.stage + 1; return s; })();
  const done = stageNow >= sc.stages.length;
  const mins = picks.reduce((a, p) => a + sc.stages[p.stage].choices[p.choice].cost, 0);
  const ideal = sc.stages.reduce((a, st) => a + (st.choices.find((c) => c.best)?.cost ?? 0), 0);
  const wrong = picks.filter((p) => !sc.stages[p.stage].choices[p.choice].best).length;
  const stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1;
  const choose = (stage: number, choice: number) => {
    const np = [...picks, { stage, choice }]; setPicks(np);
    const fin = sc.stages[stage].choices[choice].best && stage === sc.stages.length - 1;
    if (fin) { logActivity(); const m = np.reduce((a, p) => a + sc.stages[p.stage].choices[p.choice].cost, 0); setBest((b) => { const n = { ...b, [sc.id]: Math.min(b[sc.id] ?? Infinity, m) }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; }); }
  };
  const t = TRACKS.find((x) => x.id === sc.topic);

  return (
    <div className="sc-run">
      <div className="fc-top">
        <button className="btn" onClick={() => setSc(null)}>← All scenarios</button>
        <span className="iq-count">{t?.name} · {sc.level} · step {Math.min(stageNow + 1, sc.stages.length)} of {sc.stages.length}</span>
        <span className={`mi-timer ${mins > ideal + 5 ? 'over' : mins > ideal ? 'low' : ''}`} title="Minutes of downtime so far">⏱ {mins} min</span>
      </div>
      <div className="sc-pager panel"><span className="sc-time">{sc.time}</span><div><small>INCIDENT</small><b>{sc.title}</b><p>{sc.alert}</p></div></div>
      {sc.stages.slice(0, Math.min(stageNow + 1, sc.stages.length)).map((st, si) => {
        const tried = picks.filter((p) => p.stage === si);
        const solved = si < stageNow;
        return (
          <div key={si} className={`panel sc-stage ${solved ? 'solved' : ''}`}>
            <p className="sc-sit"><span className="iq-n">{si + 1}</span>{st.situation}</p>
            {tried.map((p, k) => { const c = st.choices[p.choice]; return (
              <div key={k} className={`sc-out ${c.best ? 'good' : 'bad'}`}>
                <div className="sc-move"><span>{c.best ? '✓' : '✗'}</span><code>{c.label}</code><em>+{c.cost} min</em></div>
                <pre className="cmd">{c.out}</pre>
                <p>{c.note}</p>
              </div>); })}
            {!solved && (
              <div className="sc-choices">
                {st.choices.map((c, ci) => ci).sort((a, b) => h(sc.id + si + a) - h(sc.id + si + b)).map((ci) => { const c = st.choices[ci]; const used = tried.some((p) => p.choice === ci); return (
                  <button key={ci} className="btn sc-choice" disabled={used} onClick={() => choose(si, ci)}>{c.label}</button>); })}
              </div>
            )}
          </div>
        );
      })}
      {done && (
        <div className="panel sc-debrief">
          <div className="mi-score" style={{ padding: 0 }}>
            <div className="mi-big">{'★'.repeat(stars)}<span style={{ opacity: .25 }}>{'★'.repeat(3 - stars)}</span></div>
            <div><h2>Incident resolved</h2><p>{mins} minutes of downtime · best possible {ideal} · {wrong} wrong move{wrong === 1 ? '' : 's'}</p></div>
          </div>
          <h3>Root cause</h3><p>{sc.root}</p>
          <h3>What fixed it</h3><p>{sc.fix}</p>
          <h3>The ideal path</h3>
          <ol className="sc-ideal">{sc.stages.map((st, i) => <li key={i}><code>{st.choices.find((c) => c.best)?.label}</code></li>)}</ol>
          <h3>Make sure it never happens again</h3>
          <ul>{sc.prevent.map((p, i) => <li key={i}>{p}</li>)}</ul>
          <div className="fc-row" style={{ marginTop: 14 }}>
            <button className="btn pri" onClick={() => open(sc)}>Play again</button>
            <button className="btn" onClick={() => setSc(null)}>Other scenarios</button>
            {sc.lesson && <Link className="btn" href={`/learn/${sc.lesson[0]}/${sc.lesson[1]}/`}>Revise the lesson →</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
