'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Cmd, CmdGroup } from '@/content/commands';
import { shuffle, type Mark } from '@/lib/iq';
import { KEYS, read, write, logActivity } from '@/lib/progress';

type Card = Cmd & { key: string; group: string };
type Way = 'what' | 'which';
type Deck = 'all' | 'weak' | 'new' | string; // string = a group id

// "Which command?" cards show the description, so hide the command's own name in it.
const mask = (c: Card) => {
  const names = c.c.split(/\s*\/\s*|\s+/).filter((w) => w.length > 1 && /^[\w.-]+$/.test(w));
  let t = c.what;
  for (const n of names) t = t.replace(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), '____');
  return t;
};

/** Flashcards built from the command reference, for one topic (Linux, Git, kubectl...). */
export default function CmdCards({ topic, name, groups, onTry }: { topic: string; name: string; groups: CmdGroup[]; onTry: (c: Cmd) => string }) {
  const all = useMemo<Card[]>(() => groups.flatMap((g) => g.cmds.map((c) => ({ ...c, key: `${topic}:${c.c}`, group: g.name }))), [groups, topic]);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  useEffect(() => setMarks(read(KEYS.cards, {})), []);
  const [way, setWay] = useState<Way>('what');
  const [deck, setDeck] = useState<Deck | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [flip, setFlip] = useState(false);
  const [seen, setSeen] = useState<Record<string, Mark>>({});
  const [again, setAgain] = useState<Record<string, number>>({});

  const pick = useCallback((d: Deck) => all.filter((c) => d === 'all' ? true : d === 'weak' ? marks[c.key] === 'shaky' || marks[c.key] === 'no' : d === 'new' ? !marks[c.key] : groups.find((g) => g.id === d)?.cmds.some((x) => x.c === c.c)), [all, marks, groups]);
  const start = (cards: Card[], d: Deck) => { setDeck(d); setQueue(shuffle(cards)); setTotal(cards.length); setSeen({}); setAgain({}); setFlip(false); };

  const card = queue[0];
  const answer = useCallback((m: Mark) => {
    if (!card) return;
    setMarks((x) => { const n = { ...x, [card.key]: m }; write(KEYS.cards, n); return n; });
    if (!seen[card.key]) logActivity();
    setSeen((s) => ({ ...s, [card.key]: m }));
    setQueue((q) => {
      const rest = q.slice(1);
      if (m === 'knew' || (again[card.key] ?? 0) >= 2) return rest;
      const at = Math.min(rest.length, 3);
      return [...rest.slice(0, at), card, ...rest.slice(at)];
    });
    if (m !== 'knew') setAgain((a) => ({ ...a, [card.key]: (a[card.key] ?? 0) + 1 }));
    setFlip(false);
  }, [card, again, seen]);

  useEffect(() => {
    if (!deck || !card) return;
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlip((f) => !f); }
      else if (flip && e.key === '1') answer('knew'); else if (flip && e.key === '2') answer('shaky'); else if (flip && e.key === '3') answer('no');
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [deck, card, flip, answer]);

  const known = all.filter((c) => marks[c.key] === 'knew').length;

  if (!deck) {
    const decks: [Deck, string][] = [['all', `All ${name} commands`], ['weak', 'Weak cards (shaky + missed)'], ['new', 'Not practised yet'], ...groups.map((g) => [g.id, g.name] as [Deck, string])];
    return (
      <div className="fc-setup">
        <p className="iq-count">You know {known} of {all.length} {name} commands. Flip each card, then say how you did: missed and shaky cards come back a few cards later.</p>
        <div className="iq-modes" role="radiogroup" aria-label="Card direction">
          <button role="radio" aria-checked={way === 'what'} className={way === 'what' ? 'on' : ''} onClick={() => setWay('what')}>Command → what it does</button>
          <button role="radio" aria-checked={way === 'which'} className={way === 'which' ? 'on' : ''} onClick={() => setWay('which')}>Task → which command</button>
        </div>
        <div className="fc-decks">
          {decks.map(([d, label]) => { const n = pick(d).length; return <button key={d} className="fc-deck panel" disabled={!n} onClick={() => start(pick(d), d)}><b>{label}</b><span>{n} cards</span></button>; })}
        </div>
      </div>
    );
  }

  if (!card) {
    const v = Object.values(seen); const missed = all.filter((c) => seen[c.key] && seen[c.key] !== 'knew');
    return (
      <div className="fc-done panel">
        <h2>Deck finished</h2>
        <p className="fc-sum"><b className="m-knew">{v.filter((x) => x === 'knew').length} knew</b> · <b className="m-shaky">{v.filter((x) => x === 'shaky').length} shaky</b> · <b className="m-no">{v.filter((x) => x === 'no').length} missed</b></p>
        <div className="fc-row">
          {missed.length > 0 && <button className="btn pri" onClick={() => start(missed, 'weak')}>Practise the {missed.length} not-yet-known</button>}
          <button className="btn" onClick={() => start(pick(deck), deck)}>Shuffle and restart</button>
          <button className="btn" onClick={() => setDeck(null)}>Choose another deck</button>
        </div>
      </div>
    );
  }

  const done = total - new Set(queue.map((q) => q.key)).size;
  const front = way === 'what'
    ? <><span className="fc-q"><code className="fc-cmd">{card.c}</code></span><span className="fc-hint">What does it do? Tap or press Space to flip</span></>
    : <><span className="fc-q fc-task">{mask(card)}</span><span className="fc-hint">Which command? Tap or press Space to flip</span></>;
  return (
    <div className="fc-wrap">
      <div className="fc-top">
        <button className="btn" onClick={() => setDeck(null)}>← Decks</button>
        <span className="iq-count">{done} of {total} done · {queue.length} left in the pile</span>
      </div>
      <div className="prog"><i style={{ width: `${(done / total) * 100}%` }} /></div>
      <button className={`fc-card panel ${flip ? 'flipped' : ''}`} onClick={() => setFlip((f) => !f)} aria-label={flip ? 'Show the front of the card' : 'Show the answer'} aria-live="polite">
        <span className="fc-tags"><span className="tag">{card.group}</span>{(again[card.key] ?? 0) > 0 && <span className="tag m-shaky">again</span>}</span>
        {!flip ? front : (
          <span className="fc-a">
            <span className="fc-q"><code className="fc-cmd">{card.c}</code></span>
            <span className="fc-short">{card.what}</span>
            <span className="cmd"><span style={{ display: 'block' }}><span className="p">$</span> {card.ex}</span></span>
            {card.tip && <span className="fc-short" style={{ fontSize: 14.5 }}><b>Tip:</b> {card.tip}</span>}
          </span>
        )}
      </button>
      {flip && (
        <>
          <p style={{ margin: '10px 0' }}><Link href={onTry(card)}>Try it in the Playground →</Link></p>
          <div className="fc-row fc-marks">
            <button className="btn fc-k" onClick={() => answer('knew')}>I knew it <kbd>1</kbd></button>
            <button className="btn fc-s" onClick={() => answer('shaky')}>Shaky <kbd>2</kbd></button>
            <button className="btn fc-n" onClick={() => answer('no')}>Didn&apos;t know <kbd>3</kbd></button>
          </div>
        </>
      )}
    </div>
  );
}
