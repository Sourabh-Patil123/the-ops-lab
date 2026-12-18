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
