import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Player from '@/components/Player';
import { READY, findLesson } from '@/content/curriculum';
import { OG } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return READY.map(({ track, lesson }) => ({ track: track.id, lesson: lesson.id }));
}
const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export function generateMetadata({ params }: { params: { track: string; lesson: string } }): Metadata {
  const { lesson, track } = findLesson(params.track, params.lesson);
  if (!lesson || !track) return { title: 'The Ops Lab' };
  const title = `${lesson.t} · ${track.name} · The Ops Lab`;
  // description: what the lesson teaches, else its first scene's narration
  const what = lesson.will?.length ? `Learn to ${lesson.will.map((w) => w.replace(/^./, (c) => c.toLowerCase()).replace(/\.$/, '')).join('; ')}.` : plain(lesson.scenes?.[0]?.say || '');
  const description = `${lesson.lvl} ${track.name} lesson, ${lesson.min} min, animated and narrated. ${what}`.slice(0, 300);
  const url = `/learn/${track.id}/${lesson.id}/`;
  return { title, description, alternates: { canonical: url }, openGraph: { type: 'article', title, description, url, siteName: 'The Ops Lab', images: [OG] }, twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] } };
}
export default function Page({ params }: { params: { track: string; lesson: string } }) {
  const { lesson } = findLesson(params.track, params.lesson);
  if (!lesson?.scenes) notFound();
  return <Player key={`${params.track}/${params.lesson}`} trackId={params.track} lessonId={params.lesson} />;
}
