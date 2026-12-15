'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import { COMMAND_GROUPS } from '@/content/commands';

export default function CommandRef() {
  const [q, setQ] = useState('');
  const [g, setG] = useState('all');
  const total = COMMAND_GROUPS.reduce((n, x) => n + x.cmds.length, 0);
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return COMMAND_GROUPS.filter((x) => g === 'all' || x.id === g).map((x) => ({ ...x, cmds: x.cmds.filter((c) => !t || (c.c + ' ' + c.what + ' ' + c.ex + ' ' + (c.tip ?? '')).toLowerCase().includes(t)) })).filter((x) => x.cmds.length);
  }, [q, g]);
  const shown = groups.reduce((n, x) => n + x.cmds.length, 0);
  return (
    <>
      <Header active="commands" />
      <main className="pg cref">
        <div className="pg-head">
          <div>
            <h1>Linux command reference</h1>
            <p>{total} everyday commands for DevOps work: what each one does, why you would use it, an example, and a <b>Try it</b> button that opens it in the Playground.</p>
          </div>
        </div>
        <div className="cref-bar">
          <input type="search" placeholder="Search commands, e.g. disk, permissions, sed…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search commands" />
          <div className="iq-filters">
            <button className={`chipbtn ${g === 'all' ? 'on' : ''}`} onClick={() => setG('all')}>All</button>
            {COMMAND_GROUPS.map((x) => <button key={x.id} className={`chipbtn ${g === x.id ? 'on' : ''}`} onClick={() => setG(x.id)}>{x.name}</button>)}
          </div>
        </div>
        {!shown && <p className="iq-count">No commands match "{q}".</p>}
        {groups.map((x) => (
          <section key={x.id} className="cref-group">
            <h2>{x.name}</h2>
            <p className="iq-count">{x.intro}</p>
            <div className="cref-grid">
              {x.cmds.map((c) => (
                <article key={c.c} className="panel cref-card">
                  <h3><code>{c.c}</code></h3>
                  <p>{c.what}</p>
                  <div className="cref-ex"><code><span className="p">$</span> {c.ex}</code><Link className="btn" href={`/playground/?run=${encodeURIComponent(c.ex)}${c.setup ? `&setup=${encodeURIComponent(c.setup.join('\n'))}` : ''}`}>Try it →</Link></div>
                  {c.tip && <p className="cref-tip"><b>Tip:</b> {c.tip}</p>}
                </article>
              ))}
            </div>
          </section>
        ))}
        <p className="iq-count" style={{ marginTop: 28 }}>Learn them step by step in the <Link href="/learn/linux/first-hour/">Linux lessons</Link>, then practise in the <Link href="/labs/">Labs</Link>.</p>
      </main>
    </>
  );
}
