import { notFound } from 'next/navigation';
import Player from '@/components/Player';
import { READY, findLesson } from '@/content/curriculum';

export const dynamicParams = false;
export function generateStaticParams() {
  return READY.map(({ track, lesson }) => ({ track: track.id, lesson: lesson.id }));
}
export function generateMetadata({ params }: { params: { track: string; lesson: string } }) {
  const { lesson, track } = findLesson(params.track, params.lesson);
  return { title: lesson ? `${lesson.t} · ${track!.name} · The Ops Lab` : 'The Ops Lab' };
}
export default function Page({ params }: { params: { track: string; lesson: string } }) {
  const { lesson } = findLesson(params.track, params.lesson);
  if (!lesson?.scenes) notFound();
  return <Player key={`${params.track}/${params.lesson}`} trackId={params.track} lessonId={params.lesson} />;
}
