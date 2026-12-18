'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Hit } from '@/lib/search-index';

// Site-wide search: the button in the header, or Ctrl+K / Cmd+K / "/" anywhere.
export default function Search() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const [mac, setMac] = useState(false);
  const lib = useRef<{ index: Hit[]; search: (i: Hit[], q: string) => Hit[]; pages: Hit[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const show = useCallback(() => {
    opener.current = document.activeElement as HTMLElement;
    setOpen(true);
    if (!lib.current) import('@/lib/search-index').then((m) => { lib.current = { index: m.buildIndex(), search: m.search, pages: m.PAGES }; setQ((x) => x + ''); });
  }, []);
  const close = () => { setOpen(false); setQ(''); opener.current?.focus?.(); };

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
      else if (e.key === '/' && !typing) { e.preventDefault(); show(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => input.current?.focus(), 0);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    if (!lib.current) return;
    setHits(q.trim() ? lib.current.search(lib.current.index, q) : lib.current.pages);
    setSel(0);
  }, [q, open]);

  const go = (h?: Hit) => { if (!h) return; close(); router.push(h.href); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(hits[sel]); }
  };
  useEffect(() => { document.getElementById(`sr-${sel}`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  return (
    <>
      <button className="search-btn" onClick={show} aria-label="Search the site" aria-keyshortcuts="Control+K Meta+K /">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M11 11 L14.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        <span>Search</span><kbd>{mac ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      {open && (
        <div className="sr-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="sr-box panel" role="dialog" aria-modal="true" aria-label="Search The Ops Lab">
            <div className="sr-in">
              <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M11 11 L14.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown} placeholder="Search lessons, commands, labs, interview questions…"
                role="combobox" aria-expanded="true" aria-controls="sr-list" aria-activedescendant={hits.length ? `sr-${sel}` : undefined} aria-autocomplete="list" />
              <button className="sr-esc" onClick={close} aria-label="Close search">Esc</button>
            </div>
            <ul id="sr-list" role="listbox" className="sr-list">
              {!lib.current && <li className="sr-empty">Loading…</li>}
              {lib.current && q.trim() && !hits.length && <li className="sr-empty">Nothing found for “{q}”. Try a command like <code>grep</code> or a topic like <code>helm</code>.</li>}
              {lib.current && !q.trim() && <li className="sr-head">Jump to</li>}
              {hits.map((h, i) => (
                <li key={h.href + i} id={`sr-${i}`} role="option" aria-selected={i === sel} className={i === sel ? 'on' : ''}
                  onMouseMove={() => setSel(i)} onClick={() => go(h)}>
                  <span className={`sr-kind k-${h.kind}`}>{h.kind}</span>
                  <span className="sr-t"><b>{h.title}</b><small>{h.sub}</small></span>
                </li>
              ))}
            </ul>
            <div className="sr-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
          </div>
        </div>
      )}
    </>
  );
}
