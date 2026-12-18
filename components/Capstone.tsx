'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import type { Milestone, File } from '@/content/capstone';
import { KEYS, read, write, logActivity } from '@/lib/progress';

export type CapMilestone = Omit<Milestone, 'learn'> & { learn: { t: string; href: string; track: string }[] };
type Intro = { app: string; pitch: string; outcome: string; cost: string; needs: string[] };

function Code({ f }: { f: File }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(f.body); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
  return (
    <figure className="cap-file">
      <figcaption><code>{f.name}</code><button className="btn" onClick={copy} aria-label={`Copy ${f.name}`}>{copied ? 'Copied ✓' : 'Copy'}</button></figcaption>
      <pre className="cmd" tabIndex={0}>{f.body}</pre>
    </figure>
  );
}

export default function Capstone({ intro, milestones }: { intro: Intro; milestones: CapMilestone[] }) {
  const [ticks, setTicks] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setTicks(read(KEYS.capstone, {})), []);
  const toggle = (k: string) => setTicks((t) => {
    const n = { ...t }; if (n[k]) delete n[k]; else { n[k] = 1; logActivity(); }
    write(KEYS.capstone, n); return n;
  });
  const doneOf = (m: CapMilestone) => m.check.filter((_, i) => ticks[`${m.id}:${i}`]).length;
  const total = milestones.reduce((a, m) => a + m.check.length, 0);
  const all = Object.keys(ticks).length;
  const firstOpen = milestones.find((m) => doneOf(m) < m.check.length)?.id ?? milestones[0].id;
  const shown = open ?? firstOpen;

  return (
    <>
      <Header active="none" />
      <main id="main" className="pg capstone">
        <div className="pg-head">
          <div>
            <h1>Capstone: ship {intro.app} through every tool</h1>
            <p>{intro.pitch}</p>
          </div>
        </div>
        <div className="cap-top">
          <section className="panel cap-intro">
            <h2>What you will build</h2>
            <p>{intro.outcome}</p>
            <div className="cap-flow" aria-label="The pipeline you will build">
              {milestones.slice(0, 8).map((m) => <span key={m.id} style={{ ['--tc' as string]: m.color }}>{m.tool}</span>)}
            </div>
          </section>
          <section className="panel cap-side">
            <h2>Your progress</h2>
            <p className="cap-big">{all}<span>/{total} checks</span></p>
            <div className="prog"><i style={{ width: `${(all / total) * 100}%` }} /></div>
            <h3>You need</h3>
            <ul>{intro.needs.map((n) => <li key={n}>{n}</li>)}</ul>
          </section>
        </div>
        <p className="cap-cost" role="note"><b>Cost warning.</b> {intro.cost}</p>

        <ol className="cap-list">
          {milestones.map((m) => {
            const d = doneOf(m); const isOpen = shown === m.id; const complete = d === m.check.length;
            return (
              <li key={m.id} className={`panel cap-m ${complete ? 'complete' : ''}`} style={{ ['--tc' as string]: m.color }}>
                <button className="cap-head" onClick={() => setOpen(isOpen ? '' : m.id)} aria-expanded={isOpen} aria-controls={`m-${m.id}`}>
                  <span className="cap-n">{complete ? '✓' : m.n}</span>
                  <span className="cap-t"><small>{m.tool}</small><b>{m.title}</b></span>
                  <span className="cap-c">{d}/{m.check.length}</span>
                </button>
                {isOpen && (
                  <div className="cap-body" id={`m-${m.id}`}>
                    <p className="cap-why">{m.why}</p>
                    <h3>Steps</h3>
                    <ol className="cap-steps">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
                    {m.files.map((f) => <Code key={f.name} f={f} />)}
                    <h3>Done when</h3>
                    <ul className="cap-checks">
                      {m.check.map((c, i) => { const k = `${m.id}:${i}`; return (
                        <li key={k}><label><input type="checkbox" checked={!!ticks[k]} onChange={() => toggle(k)} /> <span>{c}</span></label></li>
                      ); })}
                    </ul>
                    <h3>Revise</h3>
                    <div className="cap-learn">{m.learn.map((l) => <Link key={l.href} href={l.href}>{l.t} <small>{l.track}</small></Link>)}</div>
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
