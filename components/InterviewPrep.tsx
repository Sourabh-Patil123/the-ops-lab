'use client';
import { useEffect, useMemo, useState } from 'react';
import { logActivity } from '@/lib/progress';
import Link from 'next/link';
import Header from './Header';
import Playground from './Playground';
import Flashcards from './Flashcards';
import MockInterview from './MockInterview';
import Scenarios from './Scenarios';
import { TRACKS } from '@/content/curriculum';
import { INTERVIEW, type IQ } from '@/content/interview';

import { KIND, type Mark } from '@/lib/iq';

export default function InterviewPrep() {
  const [topic, setTopic] = useState<string | null>(null);
  const [kind, setKind] = useState<'all' | IQ['kind']>('all');
  const [level, setLevel] = useState<'all' | IQ['level']>('all');
  const [onlyTop, setOnlyTop] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);
  const [openQ, setOpenQ] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [tryQ, setTryQ] = useState<IQ | null>(null);
  const [mode, setMode] = useState<'questions' | 'flashcards' | 'mock' | 'scenarios'>('questions');
  const [mock, setMock] = useState(false);
  const [allScn, setAllScn] = useState(false);
  const [startScn, setStartScn] = useState<string | undefined>();
  // deep links from search: /interview/?topic=linux&q=QUESTION_ID or /interview/?scenario=ID
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const sc = sp.get('scenario'); if (sc) { setStartScn(sc); setAllScn(true); return; }
      const tp = sp.get('topic'); const qid = sp.get('q');
      if (tp && INTERVIEW[tp]) {
        setTopic(tp);
        if (qid) { setOpenQ({ [qid]: true }); setTimeout(() => document.getElementById(`q-${qid}`)?.scrollIntoView({ block: 'center' }), 150); }
      }
    } catch {}
  }, []);
  useEffect(() => { try { setMarks(JSON.parse(localStorage.getItem('opslab-iq') || '{}')); } catch {} }, []);
  const mark = (id: string, m: Mark) => { logActivity(); setMarks((x) => { const n = { ...x, [id]: m }; try { localStorage.setItem('opslab-iq', JSON.stringify(n)); } catch {} return n; }); };

  const qs = topic ? INTERVIEW[topic] ?? [] : [];
  const list = useMemo(() => qs.filter((q) => (kind === 'all' || q.kind === kind) && (level === 'all' || q.level === level) && (!onlyTop || q.top) && (!onlyNew || !marks[q.id])), [qs, kind, level, onlyTop, onlyNew, marks]);
  const t = TRACKS.find((x) => x.id === topic);

  if (tryQ && tryQ.steps && tryQ.mode) {
    return <Playground key={tryQ.id} lab={{ id: 'iq-' + tryQ.id, title: tryQ.q, mode: tryQ.mode, track: t?.name ?? '', level: tryQ.level === 'Advanced' ? 'Intermediate' : tryQ.level, story: 'Interview practical: solve it in the pretend terminal. Each step checks itself.', steps: tryQ.steps }} onExit={() => setTryQ(null)} />;
  }

  return (
    <>
      <Header active="interview" />
      <main className="pg" id="main">
        {mock ? <MockInterview mark={mark} onExit={() => setMock(false)} /> : allScn ? (<><div className="pg-head"><div><h1>Incident scenarios</h1></div></div><Scenarios start={startScn} onExit={() => { setAllScn(false); setStartScn(undefined); }} /></>) : !topic ? (
          <>
            <div className="pg-head"><div><h1>Interview Prep</h1><p>The questions interviewers really ask, with model answers: theory, hands-on practicals you solve in the terminal, and troubleshooting scenarios. Mark each one to track what you have nailed.</p></div></div>
            <h2 className="sr-only">Practice modes and topics</h2>
            <div className="panel mi-banner">
              <div><h3>Mock interview</h3><p>Mix questions from any topics, answer against a timer, check yourself against the key points, take the follow-up, and get a scored report.</p></div>
              <button className="btn pri" onClick={() => setMock(true)}>Start a mock interview →</button>
            </div>
            <div className="panel mi-banner">
              <div><h3>Incident scenarios</h3><p>Play through real on-call incidents, like "2 AM: checkout returns 502s". Pick each next move, see real output, and keep the downtime low.</p></div>
              <button className="btn pri" onClick={() => setAllScn(true)}>Play a scenario →</button>
            </div>
            <div className="cert-grid">
              {TRACKS.map((x, k) => {
                const b = INTERVIEW[x.id]; const done = b ? b.filter((q) => marks[q.id] === 'knew').length : 0;
                return (
                  <div key={x.id} className="tcard" style={{ ['--tc' as string]: x.color }}>
                    <small style={{ color: x.color, fontWeight: 600 }}>Track {k + 1}</small>
                    <h3>{x.name}</h3>
                    {b ? (<>
                      <p>{b.length} questions · {b.filter((q) => q.kind === 'concept').length} theory · {b.filter((q) => q.kind === 'practical').length} practical · {b.filter((q) => q.kind === 'troubleshoot').length} troubleshooting</p>
                      <div className="prog"><i style={{ width: `${(done / b.length) * 100}%` }} /></div>
                      <p style={{ fontSize: 13, marginTop: -6 }}>{done} of {b.length} marked "I knew it"</p>
                      <button className="btn pri" onClick={() => { setTopic(x.id); setMode('questions'); }}>{done ? 'Continue' : 'Start practising'}</button>
                    </>) : (<><p>Questions coming soon</p><button className="btn" disabled>Soon</button></>)}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="pg-head">
              <div>
                <button className="btn" style={{ marginBottom: 10 }} onClick={() => setTopic(null)}>← All topics</button>
                <h1>{t?.name} interview questions</h1>
                <p>{qs.length} questions · {qs.filter((q) => marks[q.id] === 'knew').length} knew · {qs.filter((q) => marks[q.id] === 'shaky').length} shaky · {qs.filter((q) => marks[q.id] === 'no').length} to revise</p>
              </div>
            </div>
            <div className="iq-modes" role="tablist">
              {([['questions', 'Questions'], ['flashcards', 'Flashcards'], ['mock', 'Mock interview'], ['scenarios', 'Scenarios']] as const).map(([m, l]) => <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{l}</button>)}
            </div>
            {mode === 'flashcards' ? <Flashcards key={topic} qs={qs} marks={marks} mark={mark} /> : mode === 'mock' ? <MockInterview key={topic} start={topic} mark={mark} onExit={() => setMode('questions')} /> : mode === 'scenarios' ? <Scenarios key={topic} topic={topic} /> : (<>
            <div className="iq-filters">
              {(['all', 'concept', 'practical', 'troubleshoot'] as const).map((k) => <button key={k} className={`chipbtn ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{k === 'all' ? 'All types' : KIND[k]}</button>)}
              <span className="sep" />
              {(['all', 'Beginner', 'Intermediate', 'Advanced'] as const).map((l) => <button key={l} className={`chipbtn ${level === l ? 'on' : ''}`} onClick={() => setLevel(l)}>{l === 'all' ? 'All levels' : l}</button>)}
              <span className="sep" />
              <button className={`chipbtn ${onlyTop ? 'on' : ''}`} onClick={() => setOnlyTop(!onlyTop)}>★ Most asked</button>
              <button className={`chipbtn ${onlyNew ? 'on' : ''}`} onClick={() => setOnlyNew(!onlyNew)}>Not practised yet</button>
            </div>
            <p className="iq-count">{list.length} shown</p>
            <div className="iq-list">
              {list.map((q, n) => {
                const open = openQ[q.id]; const ans = shown[q.id];
                return (
                  <article key={q.id} id={`q-${q.id}`} className={`iq panel ${open ? 'open' : ''}`}>
                    <button className="iq-head" onClick={() => setOpenQ((o) => ({ ...o, [q.id]: !o[q.id] }))} aria-expanded={!!open}>
                      <span className="iq-n">{n + 1}</span>
                      <span className="iq-q">{q.q}</span>
                      <span className="iq-tags">
                        <span className={`tag k-${q.kind}`}>{KIND[q.kind]}</span>
                        <span className="tag">{q.level}</span>
                        {q.top && <span className="tag star">★</span>}
                        {marks[q.id] && <span className={`tag m-${marks[q.id]}`}>{marks[q.id] === 'knew' ? '✓ knew' : marks[q.id] === 'shaky' ? 'shaky' : 'revise'}</span>}
                      </span>
                    </button>
                    {open && (
                      <div className="iq-body">
                        {q.kind === 'practical' && q.steps && <button className="btn pri" onClick={() => setTryQ(q)}>Try it in the terminal →</button>}
                        {!ans ? <button className="btn" onClick={() => setShown((s) => ({ ...s, [q.id]: true }))}>{q.kind === 'practical' ? 'Show solution' : 'Show answer'}</button> : (
                          <div className="iq-ans">
                            <div className="key"><b className="t">{q.kind === 'troubleshoot' ? 'HOW TO APPROACH IT' : q.kind === 'practical' ? 'WHAT TO DO' : 'SHORT ANSWER'}</b>{q.short}</div>
                            {q.solution && <div className="cmd">{q.solution.split('\n').map((l, i) => <div key={i}><span className="p">$</span> {l}</div>)}</div>}
                            {q.alt && <p><b>Also correct:</b> <code>{q.alt}</code></p>}
                            <p><b>{q.kind === 'troubleshoot' ? 'Step by step' : 'Going deeper'}:</b> {q.deep}</p>
                            <p><b>Likely follow-up:</b> {q.follow}</p>
                            {q.mistake && <p className="iq-mistake"><b>Common mistake:</b> {q.mistake}</p>}
                            {q.lesson && <p><Link href={`/learn/${q.lesson[0]}/${q.lesson[1]}/`}>Revise the lesson →</Link></p>}
                            <div className="iq-marks">
                              <span>How did you do?</span>
                              {(['knew', 'shaky', 'no'] as Mark[]).map((m) => <button key={m} className={`chipbtn ${marks[q.id] === m ? 'on' : ''}`} onClick={() => mark(q.id, m)}>{m === 'knew' ? 'I knew it' : m === 'shaky' ? 'Shaky' : "Didn't know"}</button>)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
              {!list.length && <p className="iq-count">No questions match these filters.</p>}
            </div>
            </>)}
          </>
        )}
      </main>
    </>
  );
}
