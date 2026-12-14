'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TRACKS } from '@/content/curriculum';
import { INTERVIEW, type IQ } from '@/content/interview';
import { KIND, keyPoints, shuffle, type Mark } from '@/lib/iq';

type Item = { q: IQ; topic: string };
type Result = { ticks: boolean[]; score: number; notes: string; secs: number };
const TIME = 120;

function pickSet(topics: string[], n: number, level: string): Item[] {
  const pool: Item[] = topics.flatMap((t) => (INTERVIEW[t] ?? []).filter((q) => level === 'all' || q.level === level).map((q) => ({ q, topic: t })));
  const want = { concept: Math.round(n * 0.6), practical: Math.round(n * 0.2), troubleshoot: n - Math.round(n * 0.6) - Math.round(n * 0.2) };
  const out: Item[] = [];
  (Object.keys(want) as IQ['kind'][]).forEach((k) => out.push(...shuffle(pool.filter((x) => x.q.kind === k)).slice(0, want[k])));
  if (out.length < n) out.push(...shuffle(pool.filter((x) => !out.includes(x))).slice(0, n - out.length));
  // interviewers warm up with theory, then go hands-on, then troubleshooting
  const order = { concept: 0, practical: 1, troubleshoot: 2 };
  return shuffle(out).sort((a, b) => order[a.q.kind] - order[b.q.kind]).slice(0, n);
}

export default function MockInterview({ start, mark, onExit }: { start?: string; mark: (id: string, m: Mark) => void; onExit: () => void }) {
  const [topics, setTopics] = useState<string[]>(start ? [start] : []);
  const [len, setLen] = useState(10);
  const [level, setLevel] = useState('all');
  const [set, setSet] = useState<Item[] | null>(null);
  const [i, setI] = useState(0);
  const [stage, setStage] = useState<'ask' | 'review' | 'follow'>('ask');
  const [left, setLeft] = useState(TIME);
  const [notes, setNotes] = useState('');
  const [ticks, setTicks] = useState<boolean[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const t0 = useRef(0);

  const cur = set?.[i];
  const points = useMemo(() => (cur ? keyPoints(cur.q) : []), [cur]);
  useEffect(() => { if (!set || stage !== 'ask') return; const id = setInterval(() => setLeft((x) => x - 1), 1000); return () => clearInterval(id); }, [set, stage, i]);
  useEffect(() => () => { try { speechSynthesis.cancel(); } catch {} }, []);

  const say = (text: string) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1; speechSynthesis.speak(u); } catch {} };
  const begin = (s: Item[]) => { setSet(s); setI(0); setResults([]); setStage('ask'); setLeft(TIME); setNotes(''); t0.current = Date.now(); };
  const reveal = () => { setStage('review'); setTicks(points.map(() => false)); try { speechSynthesis.cancel(); } catch {} };
  const scoreOf = (t: boolean[]) => { const c = t.filter(Boolean).length; return c === 0 ? 0 : c >= Math.ceil(t.length * 0.7) ? 2 : 1; };
  const next = () => {
    if (!cur) return;
    const score = scoreOf(ticks);
    mark(cur.q.id, score === 2 ? 'knew' : score === 1 ? 'shaky' : 'no');
    setResults((r) => [...r, { ticks, score, notes, secs: Math.round((Date.now() - t0.current) / 1000) }]);
    setI((x) => x + 1); setStage('ask'); setLeft(TIME); setNotes(''); t0.current = Date.now();
  };

  if (!set) {
    const pool = topics.flatMap((t) => (INTERVIEW[t] ?? []).filter((q) => level === 'all' || q.level === level));
    return (
      <div className="mi-setup panel">
        <h2>Set up your mock interview</h2>
        <p className="iq-count">The interviewer asks one question at a time with a {TIME / 60}-minute timer. Answer out loud (or type notes), then check yourself against the key points and take the follow-up. You get a report at the end.</p>
        <h3>Topics</h3>
        <div className="iq-filters">
          {TRACKS.filter((t) => INTERVIEW[t.id]).map((t) => <button key={t.id} className={`chipbtn ${topics.includes(t.id) ? 'on' : ''}`} onClick={() => setTopics((x) => x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id])}>{t.name}</button>)}
          <span className="sep" /><button className="chipbtn" onClick={() => setTopics(TRACKS.filter((t) => INTERVIEW[t.id]).map((t) => t.id))}>All topics</button>
        </div>
        <h3>Length</h3>
        <div className="iq-filters">{[5, 10, 15].map((n) => <button key={n} className={`chipbtn ${len === n ? 'on' : ''}`} onClick={() => setLen(n)}>{n} questions · ~{Math.round(n * 2.5)} min</button>)}</div>
        <h3>Level</h3>
        <div className="iq-filters">{['all', 'Beginner', 'Intermediate', 'Advanced'].map((l) => <button key={l} className={`chipbtn ${level === l ? 'on' : ''}`} onClick={() => setLevel(l)}>{l === 'all' ? 'Mixed' : l}</button>)}</div>
        <div className="fc-row" style={{ marginTop: 18 }}>
          <button className="btn pri" disabled={!pool.length} onClick={() => begin(pickSet(topics, Math.min(len, pool.length), level))}>Start interview →</button>
          <button className="btn" onClick={onExit}>Cancel</button>
          <span className="iq-count">{topics.length ? `${pool.length} questions available` : 'Pick at least one topic'}</span>
        </div>
      </div>
    );
  }

  if (!cur) {
    const max = set.length * 2; const got = results.reduce((a, r) => a + r.score, 0); const pct = Math.round((got / max) * 100);
    const by = (key: (x: Item) => string, label: (k: string) => string) => {
      const g: Record<string, [number, number]> = {};
      set.forEach((x, n) => { const k = key(x); g[k] = g[k] ?? [0, 0]; g[k][0] += results[n].score; g[k][1] += 2; });
      return Object.entries(g).map(([k, [a, b]]) => <div key={k} className="mi-bar"><span>{label(k)}</span><div className="prog"><i style={{ width: `${(a / b) * 100}%` }} /></div><b>{Math.round((a / b) * 100)}%</b></div>);
    };
    const weak = set.filter((_, n) => results[n].score < 2);
    const verdict = pct >= 80 ? 'Strong: you would likely pass this round.' : pct >= 60 ? 'Close: tidy up the weak spots below and try again.' : 'Keep practising: revise the lessons linked below first.';
    return (
      <div className="mi-report">
        <div className="panel mi-score"><div className="mi-big">{pct}%</div><div><h2>Interview report</h2><p>{got} of {max} points · {set.length} questions · {Math.round(results.reduce((a, r) => a + r.secs, 0) / 60)} min</p><p><b>{verdict}</b></p></div></div>
        <div className="mi-grid">
          <div className="panel"><h3>By topic</h3>{by((x) => x.topic, (k) => TRACKS.find((t) => t.id === k)?.name ?? k)}</div>
          <div className="panel"><h3>By question type</h3>{by((x) => x.q.kind, (k) => KIND[k as IQ['kind']])}</div>
        </div>
        {weak.length > 0 && (
          <div className="panel"><h3>Work on these ({weak.length})</h3>
            <ul className="mi-weak">{weak.map((x) => { const n = set.indexOf(x); return <li key={x.q.id}><span className={`tag ${results[n].score ? 'm-shaky' : 'm-no'}`}>{results[n].score}/2</span> {x.q.q} {x.q.lesson && <Link href={`/learn/${x.q.lesson[0]}/${x.q.lesson[1]}/`}>Lesson →</Link>}</li>; })}</ul>
          </div>
        )}
        <div className="fc-row">
          {weak.length > 0 && <button className="btn pri" onClick={() => begin(weak)}>Retry the {weak.length} weak questions</button>}
          <button className="btn" onClick={() => begin(pickSet(topics, set.length, level))}>New interview, same settings</button>
          <button className="btn" onClick={() => setSet(null)}>Change settings</button>
          <button className="btn" onClick={onExit}>Done</button>
        </div>
      </div>
    );
  }

  const tname = TRACKS.find((t) => t.id === cur.topic)?.name;
  const mm = (s: number) => `${s < 0 ? '-' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
  return (
    <div className="mi-run">
      <div className="fc-top">
        <button className="btn" onClick={() => setSet(null)}>End interview</button>
        <span className="iq-count">Question {i + 1} of {set.length} · {tname}</span>
        {stage === 'ask' && <span className={`mi-timer ${left <= 0 ? 'over' : left <= 20 ? 'low' : ''}`}>{left <= 0 ? `Time's up ${mm(left)}` : mm(left)}</span>}
      </div>
      <div className="prog"><i style={{ width: `${(i / set.length) * 100}%` }} /></div>
      <div className="panel mi-q">
        <span className="fc-tags"><span className={`tag k-${cur.q.kind}`}>{KIND[cur.q.kind]}</span><span className="tag">{cur.q.level}</span></span>
        <p className="mi-who">Interviewer</p>
        <h2>{cur.q.q}</h2>
        <button className="btn" onClick={() => say(cur.q.q)}>🔊 Read it aloud</button>
      </div>
      {stage === 'ask' && (
        <div className="panel mi-ans">
          <label htmlFor="mi-notes"><b>Your answer</b> <span className="iq-count">Say it out loud as you would in the room, or jot notes here.</span></label>
          <textarea id="mi-notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)…" />
          <button className="btn pri" onClick={reveal}>I&apos;m done, show model answer</button>
        </div>
      )}
      {stage !== 'ask' && (
        <div className="panel mi-ans">
          {notes && <p className="mi-notes"><b>Your notes:</b> {notes}</p>}
          <p><b>Tick the key points you covered:</b></p>
          <div className="mi-points">
            {points.map((p, n) => <label key={n} className={ticks[n] ? 'on' : ''}><input type="checkbox" checked={!!ticks[n]} onChange={() => setTicks((t) => t.map((v, k) => (k === n ? !v : v)))} /> {p}</label>)}
          </div>
          {cur.q.solution && <div className="cmd">{cur.q.solution.split('\n').map((l, k) => <div key={k}><span className="p">$</span> {l}</div>)}</div>}
          <p><b>Bonus depth:</b> {cur.q.deep}</p>
          <p className="iq-count">Score for this question: <b>{scoreOf(ticks)}/2</b> (2 = covered most points)</p>
          {stage === 'review' ? <button className="btn pri" onClick={() => { setStage('follow'); say(cur.q.follow.split('?')[0] + '?'); }}>Next: the follow-up question →</button> : (
            <div className="mi-follow">
              <p className="mi-who">Interviewer, follow-up</p>
              <p className="key">{cur.q.follow}</p>
              <button className="btn pri" onClick={next}>{i + 1 < set.length ? 'Next question →' : 'Finish and see report →'}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
