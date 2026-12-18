'use client';
import { useEffect, useState } from 'react';
import Header from './Header';
import Playground from './Playground';
import { LABS } from '@/content/labs';
import { TRACKS } from '@/content/curriculum';

export default function Labs() {
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, number>>({});
  const load = () => { try { setDone(JSON.parse(localStorage.getItem('opslab-labs') || '{}')); } catch {} };
  useEffect(load, [open]);
  // deep link from search: /labs/?lab=ID
  useEffect(() => { try { const id = new URLSearchParams(window.location.search).get('lab'); if (id && LABS.some((l) => l.id === id)) setOpen(id); } catch {} }, []);
  const lab = LABS.find((l) => l.id === open);
  if (lab) return <Playground key={lab.id} lab={lab} onExit={() => setOpen(null)} />;
  return (
    <>
      <Header active="labs" />
      <main className="pg" id="main">
        <div className="pg-head"><div><h1>Labs</h1><p>Short guided missions in the pretend terminal. Each step checks itself as you type the right command. {Object.keys(done).length} of {LABS.length} complete.</p></div></div>
        <h2 className="sr-only">All labs</h2>
        <div className="cert-grid">
          {LABS.map((l) => {
            const t = TRACKS.find((x) => x.name.startsWith(l.track));
            return (
              <div key={l.id} className="tcard" style={{ ['--tc' as string]: t?.color ?? 'var(--brand)' }}>
                <small style={{ color: t?.color, fontWeight: 600 }}>{l.track} · {l.level}</small>
                <h3>{l.title}</h3>
                <p>{l.story}</p>
                <p style={{ fontSize: 13 }}>{l.steps.length} steps{done[l.id] ? ' · ✓ completed' : ''}</p>
                <button className="btn pri" onClick={() => setOpen(l.id)}>{done[l.id] ? 'Do it again' : 'Start lab'}</button>
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
