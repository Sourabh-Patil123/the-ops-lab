import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Player from '@/components/Player';
import LessonQuiz from '@/components/LessonQuiz';
import LessonText from '@/components/LessonText';
import { QUIZZES } from '@/content/quizzes';
import { READY, findLesson } from '@/content/curriculum';
import { OG } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return READY.map(({ track, lesson }) => ({ track: track.id, lesson: lesson.id }));
}
const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

type Params = Promise<{ track: string; lesson: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await params;
  const { lesson, track } = findLesson(p.track, p.lesson);
  if (!lesson || !track) return { title: 'The Ops Lab' };
  const title = `${lesson.t} · ${track.name} · The Ops Lab`;
  // description: what the lesson teaches, else its first scene's narration
  const what = lesson.will?.length ? `Learn to ${lesson.will.map((w) => w.replace(/^./, (c) => c.toLowerCase()).replace(/\.$/, '')).join('; ')}.` : plain(lesson.scenes?.[0]?.say || '');
  const description = `${lesson.lvl} ${track.name} lesson, ${lesson.min} min, animated and narrated. ${what}`.slice(0, 300);
  const url = `/learn/${track.id}/${lesson.id}/`;
  return { title, description, alternates: { canonical: url }, openGraph: { type: 'article', title, description, url, siteName: 'The Ops Lab', images: [OG] }, twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] } };
}
export default async function Page({ params }: { params: Params }) {
  const p = await params;
  const { lesson } = findLesson(p.track, p.lesson);
  if (!lesson?.scenes) notFound();
  return (
    <Player key={`${p.track}/${p.lesson}`} trackId={p.track} lessonId={p.lesson}>
      <LessonQuiz lessonId={lesson.id} quiz={QUIZZES[lesson.id]} />
      <LessonText lesson={lesson} />
    </Player>
  );
}
