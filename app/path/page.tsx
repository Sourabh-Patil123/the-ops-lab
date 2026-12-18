import PathView, { type PathWeek } from '@/components/PathView';
import { PATH } from '@/content/path';
import { TRACKS, findLesson } from '@/content/curriculum';
import { LABS } from '@/content/labs';
import { SCENARIOS } from '@/content/scenarios';

export const metadata = {
  title: 'DevOps in 8 weeks: a guided path · The Ops Lab',
  description: 'A week-by-week DevOps study plan: Linux, networking, Git, Docker, Kubernetes, CI/CD, AWS, Ansible, Terraform and monitoring, with lessons, labs, incident scenarios and exams in the right order.',
};

// Resolve the plan to titles and links on the server. Lessons that are not written yet are left out,
// so a planned lesson can be listed in content/path.ts before it exists.
const WEEKS: PathWeek[] = PATH.map((w) => {
  const lessons = w.lessons.flatMap(([t, l]) => {
    const { track, lesson } = findLesson(t, l);
    return lesson?.scenes && track ? [{ id: lesson.id, t: lesson.t, min: lesson.min, href: `/learn/${track.id}/${lesson.id}/`, color: track.color, track: track.name }] : [];
  });
  const labs = w.labs.flatMap((id) => { const x = LABS.find((l) => l.id === id); return x ? [{ id, t: x.title, href: `/labs/?lab=${id}` }] : []; });
  const scenarios = w.scenarios.flatMap((id) => { const x = SCENARIOS.find((s) => s.id === id); return x ? [{ id, t: x.title, href: `/interview/?scenario=${id}` }] : []; });
  const exams = w.exams.flatMap((id) => { const x = TRACKS.find((t) => t.id === id); return x ? [{ id, t: `${x.name} exam`, href: '/certification/' }] : []; });
  return { n: w.n, title: w.title, goal: w.goal, lessons, labs, scenarios, exams, extra: w.extra ?? [] };
});

if (process.env.NODE_ENV !== 'production') {
  const onPath = new Set(PATH.flatMap((w) => w.lessons.map(([, l]) => l)));
  const missing = TRACKS.flatMap((t) => t.lessons.filter((l) => l.scenes && !onPath.has(l.id)).map((l) => `${t.id}/${l.id}`));
  if (missing.length) console.warn('Lessons not on the 8-week path:', missing.join(', '));
}

export default function Page() {
  return <PathView weeks={WEEKS} />;
}
