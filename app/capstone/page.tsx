import Capstone, { type CapMilestone } from '@/components/Capstone';
import { CAPSTONE_INTRO, MILESTONES } from '@/content/capstone';
import { findLesson } from '@/content/curriculum';

export const metadata = {
  title: 'Capstone project: one app through every DevOps tool · The Ops Lab',
  description: 'Take a small Python app from a Git repo to Docker, GitHub Actions, Terraform, EKS, Ansible, Argo CD, Prometheus and Grafana, then run an incident drill. Real files, step by step.',
};

// resolve the "revise" links to real lesson titles; a wrong id fails the build
const DATA: CapMilestone[] = MILESTONES.map((m) => ({
  ...m,
  learn: m.learn.map(([t, l]) => {
    const { track, lesson } = findLesson(t, l);
    if (!track || !lesson?.scenes) throw new Error(`Capstone links to a missing lesson: ${t}/${l}`);
    return { t: lesson.t, href: `/learn/${t}/${l}/`, track: track.name };
  }),
}));

export default function Page() {
  return <Capstone intro={CAPSTONE_INTRO} milestones={DATA} />;
}
