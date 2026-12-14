'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { IQ } from '@/content/interview';
import { KIND, shuffle, type Mark } from '@/lib/iq';

type Deck = 'all' | 'top' | 'weak' | 'new' | IQ['kind'];
const DECKS: [Deck, string][] = [['all', 'All cards'], ['top', '★ Most asked'], ['weak', 'Weak cards (shaky + missed)'], ['new', 'Not practised yet'], ['concept', 'Theory'], ['practical', 'Practical'], ['troubleshoot', 'Troubleshooting']];

export default function Flashcards({ qs, marks, mark }: { qs: IQ[]; marks: Record<string, Mark>; mark: (id: string, m: Mark) => void }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [queue, setQueue] = useState<IQ[]>([]);
  const [flip, setFlip] = useState(false);
  const [more, setMore] = useState(false);
  const [seen, setSeen] = useState<Record<string, Mark>>({});
  const [again, setAgain] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);

  const pick = (d: Deck) => qs.filter((q) => d === 'all' ? true : d === 'top' ? q.top : d === 'weak' ? marks[q.id] === 'shaky' || marks[q.id] === 'no' : d === 'new' ? !marks[q.id] : q.kind === d);
  const counts = useMemo(() => Object.fromEntries(DECKS.map(([d]) => [d, pick(d).length])), [qs, marks]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = (cards: IQ[], d: Deck) => { setDeck(d); setQueue(shuffle(cards)); setTotal(cards.length); setSeen({}); setAgain({}); setFlip(false); setMore(false); };

  const card = queue[0];
  const answer = useCallback((m: Mark) => {
    if (!card) return;
    mark(card.id, m);
    setSeen((s) => ({ ...s, [card.id]: m }));
    setQueue((q) => {
      const rest = q.slice(1);
      if (m === 'knew' || (again[card.id] ?? 0) >= 2) return rest;
      const at = Math.min(rest.length, 3);
      return [...rest.slice(0, at), card, ...rest.slice(at)];
    });
    if (m !== 'knew') setAgain((a) => ({ ...a, [card.id]: (a[card.id] ?? 0) + 1 }));
    setFlip(false); setMore(false);
  }, [card, again, mark]);

  useEffect(() => {
    if (!deck || !card) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlip((f) => !f); }
      else if (flip && e.key === '1') answer('knew'); else if (flip && e.key === '2') answer('shaky'); else if (flip && e.key === '3') answer('no');
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [deck, card, flip, answer]);

  if (!deck) return (
    <div className="fc-setup">
      <h2>Choose a deck</h2>
      <p className="iq-count">Flip each card, then say how you did. Missed and shaky cards come back a few cards later.</p>
      <div className="fc-decks">
        {DECKS.map(([d, label]) => <button key={d} className="fc-deck panel" disabled={!counts[d]} onClick={() => start(pick(d), d)}><b>{label}</b><span>{counts[d]} cards</span></button>)}
      </div>
    </div>
  );

  if (!card) {
    const v = Object.values(seen); const missed = qs.filter((q) => seen[q.id] && seen[q.id] !== 'knew');
    return (
      <div className="fc-done panel">
        <h2>Deck finished</h2>
        <p className="fc-sum"><b className="m-knew">{v.filter((x) => x === 'knew').length} knew</b> · <b className="m-shaky">{v.filter((x) => x === 'shaky').length} shaky</b> · <b className="m-no">{v.filter((x) => x === 'no').length} missed</b></p>
        <p className="iq-count">Counts use your last answer for each card.</p>
        <div className="fc-row">
          {missed.length > 0 && <button className="btn pri" onClick={() => start(missed, 'weak')}>Practise the {missed.length} not-yet-known</button>}
          <button className="btn" onClick={() => start(pick(deck), deck)}>Shuffle and restart</button>
          <button className="btn" onClick={() => setDeck(null)}>Choose another deck</button>
        </div>
      </div>
    );
  }

  const done = total - new Set(queue.map((q) => q.id)).size;
  return (
    <div className="fc-wrap">
      <div className="fc-top">
        <button className="btn" onClick={() => setDeck(null)}>← Decks</button>
        <span className="iq-count">{done} of {total} done · {queue.length} left in the pile</span>
      </div>
      <div className="prog"><i style={{ width: `${(done / total) * 100}%` }} /></div>
      <button className={`fc-card panel ${flip ? 'flipped' : ''}`} onClick={() => setFlip((f) => !f)} aria-label={flip ? 'Show question' : 'Show answer'}>
        <span className="fc-tags"><span className={`tag k-${card.kind}`}>{KIND[card.kind]}</span><span className="tag">{card.level}</span>{card.top && <span className="tag star">★</span>}{(again[card.id] ?? 0) > 0 && <span className="tag m-shaky">again</span>}</span>
        {!flip ? (<><span className="fc-q">{card.q}</span><span className="fc-hint">Tap or press Space to flip</span></>) : (
          <span className="fc-a">
            <span className="fc-q small">{card.q}</span>
            <span className="fc-short">{card.short}</span>
            {card.solution && <span className="cmd">{card.solution.split('\n').map((l, i) => <span key={i} style={{ display: 'block' }}><span className="p">$</span> {l}</span>)}</span>}
          </span>
        )}
      </button>
      {flip && (
        <>
          {more ? (
            <div className="fc-more panel">
              <p><b>{card.kind === 'troubleshoot' ? 'Step by step' : 'Going deeper'}:</b> {card.deep}</p>
              <p><b>Likely follow-up:</b> {card.follow}</p>
              {card.mistake && <p className="iq-mistake"><b>Common mistake:</b> {card.mistake}</p>}
              {card.lesson && <p><Link href={`/learn/${card.lesson[0]}/${card.lesson[1]}/`}>Revise the lesson →</Link></p>}
            </div>
          ) : <button className="btn" onClick={() => setMore(true)}>More detail</button>}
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
