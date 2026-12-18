'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KEYS, read } from '@/lib/progress';

type Last = { track: string; lesson: string; scene?: number; at?: number };
// a slim copy of the curriculum (no scene drawings), passed in from the server page so the
// home page does not ship every lesson to the browser
export type SlimTrack = { id: string; name: string; blurb: string; color: string; lessons: { id: string; t: string; min: number; ready: boolean }[] };
type SlimLesson = SlimTrack['lessons'][number];
const readyOf = (tracks: SlimTrack[]) => tracks.flatMap((track) => track.lessons.filter((l) => l.ready).map((lesson) => ({ track, lesson })));

function useSaved() {
  const [done, setDone] = useState<Record<string, number>>({});
  const [last, setLast] = useState<Last | null>(null);
  useEffect(() => { setDone(read(KEYS.done, {})); setLast(read<Last | null>(KEYS.last, null)); }, []);
  return { done, last };
}

/** "Continue where you left off" card, shown once a visitor has opened a lesson. */
export function ContinueCard({ tracks }: { tracks: SlimTrack[] }) {
  const { done, last } = useSaved();
  if (!last) return null;
  const READY = readyOf(tracks);
  const track = tracks.find((t) => t.id === last.track);
  const lesson = track?.lessons.find((l) => l.id === last.lesson);
  if (!track || !lesson?.ready) return null;
  // if they finished that lesson, point at the next unfinished one in the course
  let target: { track: SlimTrack; lesson: SlimLesson } = { track, lesson };
  if (done[lesson.id]) {
    const i = READY.findIndex((r) => r.lesson.id === lesson.id);
    const next = [...READY.slice(i + 1), ...READY.slice(0, i)].find((r) => !done[r.lesson.id]);
    if (next) target = next;
  }
  const finished = READY.filter((r) => done[r.lesson.id]).length;
  const pct = Math.round((finished / READY.length) * 100);
  const resume = target.lesson.id === lesson.id;
  return (
    <div className="continue">
      <div>
        <small>{resume ? 'Continue where you left off' : 'Up next'}</small>
        <b>{target.lesson.t}</b>
        <span>{target.track.name} · {target.lesson.min} min</span>
      </div>
      <div className="continue-r">
        <div className="continue-prog" aria-label={`${finished} of ${READY.length} lessons finished`}>
          <span>{finished}/{READY.length} lessons · {pct}%</span>
          <div className="prog"><i style={{ width: `${pct}%` }} /></div>
        </div>
        <Link className="btn" href={`/learn/${target.track.id}/${target.lesson.id}/`}>{resume ? 'Continue' : 'Start'} →</Link>
      </div>
    </div>
  );
}

/** The track cards on the home page, with a tick on every finished lesson. */
export default function TrackGrid({ tracks }: { tracks: SlimTrack[] }) {
  const { done } = useSaved();
  return (
    <div className="grid">
      {tracks.map((t, i) => {
        const n = t.lessons.filter((l) => done[l.id]).length;
        return (
          <div className="tcard" key={t.id} style={{ ['--tc' as string]: t.color }}>
            <small style={{ color: t.color, fontWeight: 600 }}>Track {i + 1}</small>
            <h3>{t.name}</h3>
            <p>{t.blurb}</p>
            <div className="tprog" aria-label={`${n} of ${t.lessons.length} lessons finished`}>
              <div className="prog"><i style={{ width: `${(n / t.lessons.length) * 100}%`, background: t.color }} /></div>
              <small>{n}/{t.lessons.length}</small>
            </div>
            {t.lessons.map((l) => l.ready
              ? <Link key={l.id} href={`/learn/${t.id}/${l.id}/`} className={done[l.id] ? 'done' : ''}>
                  <span><i className="tick" aria-hidden>{done[l.id] ? '✓' : ''}</i>{l.t}{done[l.id] && <span className="sr-only"> (finished)</span>}</span><em>{l.min} min</em>
                </Link>
              : <a key={l.id} className="soon"><span>{l.t}</span><em>soon</em></a>)}
          </div>
        );
      })}
    </div>
  );
}
