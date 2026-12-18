// Narration-synced diagrams for the lesson player.
// While a lesson plays, each part of the scene's SVG waits until the narration mentions it (a word on
// the part matched in a sentence), the part being explained glows, and terminal lines type themselves out.
// scripts/make-video.mts uses the same rules (written out again there, because it runs inside a page).

type Part = {
  el: SVGElement; d: number; words: string[]; dot: boolean; path: string | null;
  k: number; at: number;                 // sentence index, and seconds into that sentence
  shown: boolean;
};

const STOP = new Set(['the', 'and', 'for', 'you', 'your', 'with', 'that', 'this', 'are', 'from', 'into', 'its', 'not', 'one', 'all', 'can', 'out', 'has', 'new', 'yes']);
/** words of 3+ letters; "web.yaml" also counts as "web" and "yaml" */
export const words = (t: string) => (t.toLowerCase().match(/[a-z0-9][a-z0-9.:/-]*/g) || [])
  .flatMap((w) => [w.replace(/[.:/-]+$/, ''), ...w.split(/[.:/-]+/)]).filter((w, k, a) => w.length >= 3 && a.indexOf(w) === k);
const textOf = (el: Element) => (el.tagName === 'text' ? [el] : [...el.querySelectorAll('text')]).map((x) => x.textContent || '').join(' ');
const delayOf = (el: Element | null) => { const m = (el?.getAttribute('style') || '').match(/--d:\s*([\d.]+)/); return m ? parseFloat(m[1]) : null; };

/** Seconds a recorded (Heart) sentence takes, from its length: about 15.7 characters a second. */
export const sentenceSeconds = (text: string, rate = 1) => (text.trim().length / 15.7) / rate;

/** Moving dots sit at the top-left corner until their motion begins: keep them hidden until then. */
export function fixDots(svg: SVGSVGElement) {
  svg.querySelectorAll('circle > animateMotion').forEach((a) => {
    const c = a.parentElement!; if (c.querySelector('set')) return;
    c.setAttribute('opacity', '0');
    const set = document.createElementNS('http://www.w3.org/2000/svg', 'set');
    set.setAttribute('attributeName', 'opacity'); set.setAttribute('to', '1'); set.setAttribute('begin', a.getAttribute('begin') || '0s');
    c.prepend(set);
  });
}

export type Stage = {
  /** a sentence starts: show the parts it mentions, at their moment in it */
  sentence: (k: number, seconds: number) => void;
  /** narration finished, or skipped: show everything */
  showAll: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
};

export function stage(svg: SVGSVGElement, sentences: string[], rate: number): Stage {
  const kids = [...svg.children] as SVGElement[];
  const parts: Part[] = kids.map((el) => {
    const motion = el.querySelector('animateMotion');
    return {
      el, d: delayOf(el) ?? delayOf(el.querySelector('[style*="--d"]')) ?? (motion ? parseFloat(motion.getAttribute('begin') || '0') : 0),
      dot: el.tagName === 'circle' && !!motion, path: motion?.getAttribute('path') ?? (el.tagName === 'path' ? el.getAttribute('d') : null),
      words: words(textOf(el)).filter((w) => !STOP.has(w)), k: 0, at: 0, shown: false,
    };
  });

  // --- when each part appears: (sentence, seconds into it), never earlier than the part before it ---
  const dur = sentences.map((s) => sentenceSeconds(s, rate));
  const starts = dur.map((_, k) => dur.slice(0, k).reduce((a, b) => a + b, 0));
  const total = dur.reduce((a, b) => a + b, 0);
  const toAbs = (k: number, at: number) => starts[k] + at;
  const fromAbs = (t: number) => { let k = 0; while (k + 1 < starts.length && starts[k + 1] <= t) k++; return { k, at: Math.max(0, t - starts[k]) }; };
  const spoken = sentences.flatMap((s, k) => { const w = words(s); return w.map((x, j) => ({ w: x, t: starts[k] + (dur[k] * j) / Math.max(1, w.length) })); });

  const order = parts.filter((p) => !p.dot).sort((a, b) => a.d - b.d);
  const maxD = Math.max(0.1, ...order.map((p) => p.d));
  const time = new Map<Part, number>();
  let prev = 0, cursor = 0;
  for (const p of order) {
    const fallback = (p.d / maxD) * total * 0.85;
    let hit = -1;
    for (let j = cursor; j < spoken.length && hit < 0; j++) if (p.words.includes(spoken[j].w)) hit = j;
    if (hit >= 0 && spoken[hit].t > fallback + total * 0.25) hit = -1;   // probably a later mention: keep its place
    if (hit >= 0) cursor = hit;
    let t = Math.max(prev, Math.min(hit >= 0 ? spoken[hit].t - 0.3 : Math.max(prev, fallback), total - 0.5));
    if (p === order[0]) t = 0;                                          // never start on an empty picture
    time.set(p, t); prev = t;
  }
  for (let j = order.length - 1; j >= 0; j--) {                        // an arrow appears just before what it leads to
    const p = order[j], next = order.slice(j + 1).find((q) => q.words.length);
    if (!p.words.length && next && time.get(next)! - time.get(p)! > 0.6) time.set(p, Math.max(time.get(p)!, time.get(next)! - 0.4));
  }
  for (const p of parts.filter((x) => x.dot)) {                         // a moving dot with the parts on its path
    const nums = (p.path || '').match(/-?[\d.]+/g)?.map(Number) ?? [];
    const pts = nums.flatMap((n, j) => (j % 2 ? [] : [[n, nums[j + 1]]]));
    const near = order.filter((q) => { const b = (q.el as SVGGraphicsElement).getBBox(); return q.words.length && pts.some(([x, y]) => x >= b.x - 14 && x <= b.x + b.width + 14 && y >= b.y - 14 && y <= b.y + b.height + 14); });
    const arrow = order.find((q) => q.path && q.path === p.path);
    time.set(p, Math.max(arrow ? time.get(arrow)! + 0.3 : 0, ...near.map((q) => time.get(q)! + 0.3)));
  }
  for (const p of parts) { const { k, at } = fromAbs(time.get(p) ?? 0); p.k = k; p.at = at; }
  // what glows: a part with words, plus the arrows and dots that appear with it
  const lit = order.filter((p) => p.words.length);
  const group = new Map<Part, Part>();
  for (const p of parts) if (!p.words.length) group.set(p, lit.find((q) => time.get(q)! >= time.get(p)! - 0.05) ?? lit[lit.length - 1]);

  // --- driving it: CSS animations are held, then released at their moment ---
  let paused = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const typers: { el: Element; full: string; n: number }[] = [];
  const later = (fn: () => void, s: number) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, s) * 1000); timers.add(id); };
  const anims = (p: Part) => (p.el as unknown as Element).getAnimations({ subtree: true }) as CSSAnimation[];
  for (const p of parts) for (const a of anims(p)) { a.pause(); a.currentTime = 0; }   // hidden until shown
  for (const p of parts) if (p.dot) p.el.style.visibility = 'hidden';
  svg.classList.add('staged');

  const spotlight = (p: Part) => {
    const head = p.words.length ? p : group.get(p);
    if (!head || head.el.classList.contains('lit')) return;
    for (const q of parts) { q.el.classList.remove('lit'); if (q.shown) q.el.classList.add('seen'); }
    for (const q of parts) if (q === head || group.get(q) === head) { q.el.classList.add('lit'); q.el.classList.remove('seen'); }
  };
  const type = (p: Part) => {
    for (const el of p.el.querySelectorAll('text.m')) { const full = el.textContent || ''; el.textContent = ''; typers.push({ el, full, n: 0 }); }
  };
  const tick = setInterval(() => {                                     // one typed line at a time, about 18 characters a second
    if (paused) return;
    const t = typers.find((x) => x.n < x.full.length); if (!t) return;
    t.n = Math.min(t.full.length, t.n + Math.max(1, Math.round(1.1 * rate)));
    t.el.textContent = t.full.slice(0, t.n) + (t.n < t.full.length ? '▍' : '');
  }, 60);
  const show = (p: Part, delay: number) => {
    if (p.shown) return; p.shown = true;
    const base = Math.min(...anims(p).map((a) => Number((a.effect as KeyframeEffect).getTiming().delay) || 0), Infinity);
    for (const a of anims(p)) { a.currentTime = (Number.isFinite(base) ? base : 0) - delay * 1000; if (!paused) a.play(); }
    later(() => { if (p.dot) p.el.style.visibility = ''; type(p); spotlight(p); }, delay);
  };

  return {
    sentence: (k, seconds) => {
      const scale = dur[k] ? seconds / dur[k] : 1;                    // the real sentence may be a little longer or shorter
      for (const p of parts) if (p.k < k) show(p, 0); else if (p.k === k) show(p, p.at * scale);
    },
    showAll: () => { for (const p of parts) show(p, 0); for (const t of typers) { t.n = t.full.length; t.el.textContent = t.full; } },
    pause: () => { paused = true; for (const p of parts) if (p.shown) for (const a of anims(p)) a.pause(); },
    resume: () => { paused = false; for (const p of parts) if (p.shown) for (const a of anims(p)) a.play(); },
    stop: () => {
      for (const id of timers) clearTimeout(id); timers.clear(); clearInterval(tick);
      for (const t of typers) t.el.textContent = t.full;
      for (const p of parts) { p.el.classList.remove('lit', 'seen'); p.el.style.visibility = ''; }
      svg.classList.remove('staged');
    },
  };
}
