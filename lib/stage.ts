// Narration-synced diagrams for the lesson player.
// While a lesson plays, each part of the scene's SVG waits until the narration mentions it (a word on
// the part matched in a sentence), the part being explained glows, and terminal lines type themselves out.
// scripts/make-video.mts uses the same rules (written out again there, because it runs inside a page).

export type Part = {
  el: SVGElement; d: number; head: string[]; words: string[]; dot: boolean; path: string | null;
  t: number;                             // seconds from the start of the narration
  k: number; at: number;                 // the same moment as: sentence index, seconds into it
  shown: boolean;
};

const STOP = new Set(['the', 'and', 'for', 'you', 'your', 'with', 'that', 'this', 'are', 'from', 'into', 'its', 'not', 'one', 'all', 'can', 'out', 'has', 'new', 'yes', 'com', 'org', 'net', 'www', 'http', 'https']);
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

/**
 * When each part of a scene's SVG should appear, given when each sentence starts and how long it lasts.
 * A part appears at the first mention of its heading (or, failing that, of any word on it); a part
 * nobody mentions keeps its place in the build. Arrows appear once both their ends are there, moving
 * dots with the parts on their path. The first part is there from the start.
 */
export function timeline(svg: SVGSVGElement, sentences: string[], starts: number[], dur: number[], title = '') {
  const topic = new Set(words(title));    // the scene's subject ("terraform plan") is said early and often: not a cue
  const parts: Part[] = ([...svg.children] as SVGElement[]).map((el) => {
    const motion = el.querySelector('animateMotion');
    const texts = el.tagName === 'text' ? [el] : [...el.querySelectorAll('text')];
    return {
      el, d: delayOf(el) ?? delayOf(el.querySelector('[style*="--d"]')) ?? (motion ? parseFloat(motion.getAttribute('begin') || '0') : 0),
      dot: el.tagName === 'circle' && !!motion, path: motion?.getAttribute('path') ?? (el.tagName === 'path' || el.tagName === 'line' ? el.getAttribute('d') ?? `M${el.getAttribute('x1')} ${el.getAttribute('y1')} L${el.getAttribute('x2')} ${el.getAttribute('y2')}` : null),
      head: words(texts[0]?.textContent || '').filter((w) => !STOP.has(w)),
      words: words(textOf(el)).filter((w) => !STOP.has(w)), t: 0, k: 0, at: 0, shown: false,
    };
  });
  const end = starts[starts.length - 1] + dur[dur.length - 1], begin = starts[0];
  const spoken = sentences.flatMap((s, k) => { const w = words(s); return w.map((x, j) => ({ w: x, t: starts[k] + (dur[k] * j) / Math.max(1, w.length) })); });
  const first = (ws: string[]) => { const own = ws.filter((w) => !topic.has(w)); return own.length ? spoken.find((x) => own.includes(x.w))?.t : undefined; };

  const order = parts.filter((p) => !p.dot).sort((a, b) => a.d - b.d);
  const maxD = Math.max(0.1, ...order.map((p) => p.d));
  let prev = begin;
  for (const p of order) {
    const hit = first(p.head) ?? first(p.words);
    p.t = hit !== undefined ? Math.max(begin, hit - 0.3) : Math.max(prev, begin + (p.d / maxD) * (end - begin) * 0.85);
    p.t = Math.min(p.t, end - 0.5);
    if (p === order[0]) p.t = begin;                                   // never start on an empty picture
    prev = p.t;
  }
  const box = (q: Part) => (q.el as unknown as SVGGraphicsElement).getBBox();
  const touching = (path: string | null) => {
    const nums = (path || '').match(/-?[\d.]+/g)?.map(Number) ?? [];
    const pts = nums.flatMap((n, j) => (j % 2 ? [] : [[n, nums[j + 1]]]));
    return order.filter((q) => { if (!q.words.length) return false; const b = box(q); return pts.some(([x, y]) => x >= b.x - 16 && x <= b.x + b.width + 16 && y >= b.y - 16 && y <= b.y + b.height + 16); });
  };
  for (let j = order.length - 1; j >= 0; j--) {
    const p = order[j]; if (p.words.length) continue;
    const ends = p.path ? touching(p.path) : [];
    if (ends.length) { const ts = ends.map((q) => q.t); p.t = Math.max(Math.min(...ts), Math.max(...ts) - 0.4); continue; }   // an arrow, once what it joins is there
    const next = order.slice(j + 1).find((q) => q.words.length);                     // a frame or zone, just before what it holds
    if (next) p.t = Math.max(begin, Math.min(p.t, next.t - 0.4));
  }
  for (const p of parts.filter((x) => x.dot)) {
    const near = touching(p.path), arrow = order.find((q) => q.path && q.path === p.path);
    p.t = Math.max(arrow ? arrow.t + 0.3 : begin, ...near.map((q) => q.t + 0.3));
  }
  for (const p of parts) { let k = 0; while (k + 1 < starts.length && starts[k + 1] <= p.t) k++; p.k = k; p.at = Math.max(0, p.t - starts[k]); }
  // what glows: a part with words, with the arrows and dots that appear with it
  const lit = [...order].filter((p) => p.words.length).sort((a, b) => a.t - b.t);
  const group = new Map<Part, Part>();
  for (const p of parts) if (!p.words.length) group.set(p, lit.find((q) => q.t >= p.t - 0.05) ?? lit[lit.length - 1]);
  return { parts, order, lit, group };
}

export function stage(svg: SVGSVGElement, sentences: string[], rate: number, title = ''): Stage {
  const dur = sentences.map((s) => sentenceSeconds(s, rate));
  const starts = dur.map((_, k) => dur.slice(0, k).reduce((a, b) => a + b, 0));
  const { parts, group } = timeline(svg, sentences, starts, dur, title);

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
