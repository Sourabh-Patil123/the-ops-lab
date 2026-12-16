'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import { COMMAND_GROUPS } from '@/content/commands';

export default function CommandRef() {
  const [q, setQ] = useState('');
  const [g, setG] = useState('all');
  const [topic, setTopic] = useState<'linux' | 'git' | 'ansible'>('linux');
  useEffect(() => { try { const tq = new URLSearchParams(window.location.search).get('topic'); if (tq === 'git' || tq === 'ansible') setTopic(tq); } catch {} }, []);
  const TG = COMMAND_GROUPS.filter((x) => (x.topic ?? 'linux') === topic);
  const total = TG.reduce((n, x) => n + x.cmds.length, 0);
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return TG.filter((x) => g === 'all' || x.id === g).map((x) => ({ ...x, cmds: x.cmds.filter((c) => !t || (c.c + ' ' + c.what + ' ' + c.ex + ' ' + (c.tip ?? '')).toLowerCase().includes(t)) })).filter((x) => x.cmds.length);
  }, [q, g, topic]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = groups.reduce((n, x) => n + x.cmds.length, 0);
  return (
    <>
      <Header active="commands" />
      <main className="pg cref">
        <div className="pg-head">
          <div>
            <h1>Command reference</h1>
            <p>{total} everyday {topic === 'git' ? 'Git' : topic === 'ansible' ? 'Ansible' : 'Linux'} commands for DevOps work: what each one does, why you would use it, an example, and a <b>Try it</b> button that opens it in the Playground.</p>
          </div>
        </div>
        <div className="iq-modes" role="tablist" style={{ marginTop: 4 }}>
          {(['linux', 'git', 'ansible'] as const).map((t) => <button key={t} role="tab" aria-selected={topic === t} className={topic === t ? 'on' : ''} onClick={() => { setTopic(t); setG('all'); setQ(''); }}>{t === 'linux' ? 'Linux' : t === 'git' ? 'Git' : 'Ansible'}</button>)}
        </div>
        <div className="cref-bar">
          <input type="search" placeholder="Search commands, e.g. disk, permissions, sed…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search commands" />
          <div className="iq-filters">
            <button className={`chipbtn ${g === 'all' ? 'on' : ''}`} onClick={() => setG('all')}>All</button>
            {TG.map((x) => <button key={x.id} className={`chipbtn ${g === x.id ? 'on' : ''}`} onClick={() => setG(x.id)}>{x.name}</button>)}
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
                  <div className="cref-ex"><code><span className="p">$</span> {c.ex}</code><Link className="btn" href={`/playground/?run=${encodeURIComponent(c.ex)}${topic !== 'linux' ? '&mode=' + topic : ''}${c.setup ? `&setup=${encodeURIComponent(c.setup.join('\n'))}` : ''}`}>Try it →</Link></div>
                  {c.tip && <p className="cref-tip"><b>Tip:</b> {c.tip}</p>}
                </article>
              ))}
            </div>
          </section>
        ))}
        <p className="iq-count" style={{ marginTop: 28 }}>Learn them step by step in the <Link href={topic === 'git' ? '/learn/git/git-basics/' : topic === 'ansible' ? '/learn/ansible/ansible-intro/' : '/learn/linux/first-hour/'}>{topic === 'git' ? 'Git' : topic === 'ansible' ? 'Ansible' : 'Linux'} lessons</Link>, then practise in the <Link href="/labs/">Labs</Link>.</p>
      </main>
    </>
  );
}
