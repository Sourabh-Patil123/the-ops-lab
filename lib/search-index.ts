// Everything the Ctrl+K search can find. Loaded only when the search box first opens,
// so pages do not pay for it up front.
import { TRACKS } from '@/content/curriculum';
import { COMMAND_GROUPS } from '@/content/commands';
import { LABS } from '@/content/labs';
import { INTERVIEW } from '@/content/interview';
import { SCENARIOS } from '@/content/scenarios';

export type Hit = { kind: 'Lesson' | 'Command' | 'Lab' | 'Interview' | 'Scenario' | 'Page'; title: string; sub: string; href: string; text: string };

const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const TOPIC_NAME: Record<string, string> = { linux: 'Linux', git: 'Git', docker: 'Docker', k8s: 'kubectl', ansible: 'Ansible', tf: 'Terraform', aws: 'AWS CLI' };

export const PAGES: Hit[] = [
  { kind: 'Page', title: 'Capstone project', sub: 'One app through every tool, step by step', href: '/capstone/', text: 'capstone project portfolio end to end eks argo cd github actions terraform ansible prometheus grafana' },
  { kind: 'Page', title: 'DevOps in 8 weeks', sub: 'Guided week-by-week path', href: '/path/', text: 'path plan roadmap schedule study guide weeks curriculum' },
  { kind: 'Page', title: 'My progress', sub: 'Streak, finished lessons, labs, exams', href: '/progress/', text: 'progress streak dashboard backup restore export import' },
  { kind: 'Page', title: 'Playground', sub: 'Pretend terminal for every tool', href: '/playground/', text: 'terminal practice simulator shell' },
  { kind: 'Page', title: 'Labs', sub: 'Guided hands-on missions', href: '/labs/', text: 'hands-on missions exercises' },
  { kind: 'Page', title: 'Interview Prep', sub: 'Questions, flashcards, mock interview', href: '/interview/', text: 'interview questions flashcards mock' },
  { kind: 'Page', title: 'Commands', sub: 'Command reference with Try it', href: '/commands/', text: 'cheat sheet reference' },
  { kind: 'Page', title: 'Command flashcards', sub: 'Learn commands by heart', href: '/commands/?view=cards', text: 'flashcards cards memorise remember commands quiz' },
  { kind: 'Page', title: 'Certification', sub: 'Track exams and certificates', href: '/certification/', text: 'exam test certificate quiz' },
  { kind: 'Page', title: 'Contact', sub: 'Feedback, bugs and ideas', href: '/contact/', text: 'email feedback' },
];

export function buildIndex(): Hit[] {
  const out: Hit[] = [...PAGES];
  for (const t of TRACKS) for (const l of t.lessons) if (l.scenes) out.push({
    kind: 'Lesson', title: l.t, sub: `${t.name} · ${l.lvl} · ${l.min} min`, href: `/learn/${t.id}/${l.id}/`,
    text: [t.name, ...(l.will ?? []), ...l.scenes.map((s) => `${s.t} ${plain(s.key)} ${s.cmd}`)].join(' '),
  });
  for (const g of COMMAND_GROUPS) for (const c of g.cmds) {
    const topic = g.topic ?? 'linux';
    out.push({ kind: 'Command', title: c.c, sub: `${TOPIC_NAME[topic]} · ${g.name}`, href: `/commands/?topic=${topic}&q=${encodeURIComponent(c.c.split(/[ /]/)[0])}`, text: `${c.what} ${c.ex} ${c.tip ?? ''}` });
  }
  for (const l of LABS) out.push({ kind: 'Lab', title: l.title, sub: `${l.track} lab · ${l.level} · ${l.steps.length} steps`, href: `/labs/?lab=${l.id}`, text: `${l.story} ${l.steps.map((s) => s.task).join(' ')}` });
  for (const [topic, qs] of Object.entries(INTERVIEW)) {
    const tn = TRACKS.find((t) => t.id === topic)?.name ?? topic;
    for (const q of qs) out.push({ kind: 'Interview', title: q.q, sub: `${tn} interview · ${q.level}`, href: `/interview/?topic=${topic}&q=${q.id}`, text: `${q.short}` });
  }
  for (const s of SCENARIOS) {
    const tn = TRACKS.find((t) => t.id === s.topic)?.name ?? s.topic;
    out.push({ kind: 'Scenario', title: s.title, sub: `${tn} incident · ${s.level}`, href: `/interview/?scenario=${s.id}`, text: `${s.alert} ${s.root}` });
  }
  return out.map((h) => ({ ...h, text: h.text.toLowerCase() }));
}

/** Every word must appear somewhere; title matches rank first. */
export function search(index: Hit[], query: string, limit = 40): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored: [number, Hit][] = [];
  for (const h of index) {
    const title = h.title.toLowerCase();
    let score = 0, ok = true;
    for (const w of words) {
      if (title.startsWith(w)) score += 12;
      else if (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) score += 8;
      else if (title.includes(w)) score += 5;
      else if (h.sub.toLowerCase().includes(w)) score += 3;
      else if (h.text.includes(w)) score += 1;
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (title === query.toLowerCase().trim()) score += 20;
    score += { Page: 3, Lesson: 2, Command: 1.5, Lab: 1, Scenario: 1, Interview: 0 }[h.kind];
    scored.push([score, h]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
}
