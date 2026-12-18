'use client';
import { useRef, useState } from 'react';
import { collect, parse, restore } from '@/lib/backup';

// Back up and restore: progress lives in one browser, so this is how it moves to a new device
// or survives clearing browser data. Nothing is uploaded anywhere.
export default function Backup({ onRestore }: { onRestore?: () => void }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const download = () => {
    const f = collect();
    const blob = new Blob([JSON.stringify(f, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ops-lab-progress-${f.exported.slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg({ ok: true, text: 'Backup downloaded. Keep the file somewhere safe, or open this page on your other device and restore it there.' });
  };
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0]; e.target.value = '';
    if (!fl) return;
    try {
      const f = parse(await fl.text());
      restore(f);
      onRestore?.();
      setMsg({ ok: true, text: `Restored the backup from ${new Date(f.exported).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. It was merged with what this browser already had, so nothing was lost.` });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  };

  return (
    <section id="backup" className="panel backup">
      <h2>Back up and restore</h2>
      <p>Your progress is saved in this browser only. Download a backup file to keep it safe or move it to another device, then restore it there. Restoring merges with what is already saved: it keeps the best of both.</p>
      <div className="backup-row">
        <button className="btn pri" onClick={download}>Download backup</button>
        <button className="btn" onClick={() => file.current?.click()}>Restore from a file…</button>
        <input ref={file} type="file" accept="application/json,.json" onChange={pick} hidden aria-hidden />
      </div>
      {msg && <p className={msg.ok ? 'legal-ok' : 'backup-err'} role="status">{msg.text}</p>}
    </section>
  );
}
