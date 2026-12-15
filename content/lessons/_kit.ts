// @ts-nocheck
// Shared scene builder for the command-focused Linux lessons: a terminal on the left
// and the idea behind it as connected boxes on the right (or a chain across the top).
import { node, wire, term, txt, dot } from '@/lib/svg';
import type { Scene } from '@/content/types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

type Box = [string, string];
/** side: terminal left, boxes right. chain: boxes across the top, terminal below. */
export function S(o: { tag: string; n: string; t: string; stats: [string, string][]; say: string; key: string; cmd: string; term: string[]; boxes: Box[]; layout?: 'side' | 'chain'; hot?: number }): Scene {
  const max = o.layout === 'chain' ? 88 : 50;
  const wrapped = o.term.flatMap((l) => { const out: string[] = []; let r = l; while (r.length > max) { const cut = r.lastIndexOf(' ', max) > 20 ? r.lastIndexOf(' ', max) : max; out.push(r.slice(0, cut)); r = '    ' + r.slice(cut).trimStart(); } out.push(r); return out; });
  const lines = wrapped.slice(0, o.layout === 'chain' ? 10 : 12).map(esc);
  const boxes = o.boxes.map(([a, b]) => [esc(a), esc(b)] as Box);
  const hot = o.hot ?? -1;
  const svg = () => {
    if (o.layout === 'chain') {
      const n = boxes.length, w = Math.min(150, (680 - (n - 1) * 26) / n), gap = (680 - n * w) / Math.max(1, n - 1);
      let s = boxes.map(([a, b], i) => node(20 + i * (w + gap), 18, w, 62, a, b, 0.1 + i * 0.25, i === hot ? 'var(--cz)' : 'var(--card)')).join('');
      s += boxes.slice(1).map((_, i) => wire(`M${20 + (i + 1) * w + i * gap} 49 L${20 + (i + 1) * (w + gap)} 49`, 0.3 + i * 0.25)).join('');
      if (n > 1) s += dot(`M${20 + w / 2} 49 L${20 + (n - 1) * (w + gap) + w / 2} 49`, 3.2, 'var(--c)', 1.2, 6);
      return s + term(20, 108, 680, lines.slice(0, 10), 0.3 + n * 0.25);
    }
    const h = 64, gap = Math.min(22, (350 - boxes.length * h) / Math.max(1, boxes.length - 1));
    const top = (390 - (boxes.length * h + (boxes.length - 1) * gap)) / 2;
    let s = term(16, Math.max(12, (390 - (30 + lines.length * 22)) / 2), 410, lines, 0.1);
    boxes.forEach(([a, b], i) => {
      const y = top + i * (h + gap);
      s += wire(`M426 195 C 446 195 440 ${y + h / 2} 460 ${y + h / 2}`, 0.5 + i * 0.2);
      s += node(460, y, 244, h, a, b, 0.6 + i * 0.2, i === hot ? 'var(--cz)' : 'var(--card)');
    });
    return s;
  };
  return { tag: o.tag, n: o.n, t: o.t, stats: o.stats, say: o.say, key: o.key, cmd: o.cmd, svg };
}
export { txt };
