import Progress, { type Summary } from '@/components/Progress';
import { TRACKS } from '@/content/curriculum';
import { LABS } from '@/content/labs';
import { INTERVIEW } from '@/content/interview';
import { SCENARIOS } from '@/content/scenarios';

export const metadata = { title: 'My progress · The Ops Lab', description: 'Your streak, finished lessons, labs, exams and interview practice, plus backup and restore. Saved in your browser only.' };

// a small summary of the course, so the page does not ship every lesson to the browser
const SUMMARY: Summary = {
  tracks: TRACKS.map((t) => ({ id: t.id, name: t.name, color: t.color, lessons: t.lessons.filter((l) => l.scenes).map((l) => ({ id: l.id, t: l.t, min: l.min })), iq: (INTERVIEW[t.id] ?? []).map((q) => q.id) })),
  labs: LABS.map((l) => ({ id: l.id, title: l.title, track: l.track })),
  scenarios: SCENARIOS.map((s) => ({ id: s.id, title: s.title, topic: s.topic })),
};

export default function Page() {
  return <Progress s={SUMMARY} />;
}
