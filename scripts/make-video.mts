// Makes a narrated video of one lesson scene, for YouTube, Shorts or Reels.
//   npm run video -- kubernetes how-k8s-works 2              # scene 2 (counting from 1), 1920x1080
//   npm run video -- kubernetes how-k8s-works 2 --vertical   # 1080x1920 for Shorts and Reels
//   npm run video -- kubernetes how-k8s-works all            # every scene of the lesson
// Output: videos/<lesson>-<scene>[-vertical].mp4 (git-ignored).
// Needs: `npm run build` once (the video reuses the site's CSS), ffmpeg on the PATH, the Heart
// narration in public/voice (npm run voice), and a Chromium for Playwright (npx playwright install chromium).
//
// How it is timed (lib/stage.ts, the same rules as the lesson player): each part waits until the
// narration mentions it (a word on the part matched in a sentence), so the picture follows the voice.
// The part being talked about glows, terminal lines type themselves out, and a closing card ends it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSync } from 'esbuild';
import { chromium } from 'playwright';
import { READY } from '../content/curriculum';
import { RECORDED_VOICES, clipId, sentencesOf } from '../lib/narration';
import { SITE_URL } from '../lib/site';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const vertical = process.argv.includes('--vertical');
const [trackId, lessonId, which = '1'] = args;
const found = READY.find((r) => r.track.id === trackId && r.lesson.id === lessonId);
if (!found) {
  console.error('Usage: npm run video -- <track> <lesson> <scene number|all> [--vertical]');
  console.error('Lessons: ' + READY.map((r) => `${r.track.id} ${r.lesson.id}`).join(', '));
  process.exit(1);
}
const { track, lesson } = found;
const scenes = lesson.scenes!;
const picks = which === 'all' ? scenes.map((_, i) => i) : [Number(which) - 1];
if (picks.some((i) => !(i >= 0 && i < scenes.length))) { console.error(`Scene must be 1 to ${scenes.length} or "all".`); process.exit(1); }

const ROOT = process.cwd();
const VOICE = RECORDED_VOICES[0].id;
const FPS = 30;
const W = vertical ? 540 : 1280, H = vertical ? 960 : 720, SCALE = vertical ? 2 : 1.5;   // CSS size x scale = 1080p

function siteCss() {
  const dir = join(ROOT, 'out', '_next', 'static');
  if (!existsSync(dir)) { console.error('Run `npm run build` first: the video uses the site\'s CSS.'); process.exit(1); }
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : f.endsWith('.css') && files.push(p); } };
  walk(dir);
  return files.map((f) => readFileSync(f, 'utf8')).join('\n');
}
const css = siteCss();
// lib/stage.ts, bundled for the page, so videos time their diagrams exactly like the site
const stageJs = buildSync({ entryPoints: [join(ROOT, 'lib', 'stage.ts')], bundle: true, format: 'iife', globalName: 'Stage', write: false, target: 'es2022' }).outputFiles[0].text;
const icon = readFileSync(join(ROOT, 'app', 'icon.svg'), 'utf8');
const seconds = (file: string) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function page(sceneIdx: number) {
  const s = scenes[sceneIdx];
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono&family=Space+Grotesk:wght@500;600;700&display=block">
<style>${css}
:root{color-scheme:light;--c:${track.color};--cz:${track.tint[0]};--c-tx:color-mix(in srgb,${track.color} 75%,#000)}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#fbf7f2;font-family:Inter,sans-serif}
.frame{position:absolute;inset:${vertical ? '40px 24px' : '28px 40px'};display:flex;flex-direction:column}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{display:flex;align-items:center;gap:10px;font:700 20px 'Space Grotesk',sans-serif;color:#1d1a17;white-space:nowrap}
.brand svg{width:34px;height:34px}
.lesson{color:#6b625a;font-size:${vertical ? 13 : 16}px;text-align:right}
h1{font:700 ${vertical ? 28 : 34}px/1.2 'Space Grotesk',sans-serif;margin:${vertical ? 28 : 14}px 0 0;color:#1d1a17}
h1 .chip{font-size:15px;vertical-align:middle;margin-right:6px}
.card{${vertical ? 'margin:auto 0 230px;aspect-ratio:1/1;' : 'flex:1;min-height:0;margin-top:14px;margin-bottom:130px;'}background:#fff;border:1px solid #eadfd4;border-radius:20px;display:flex;align-items:center;justify-content:center;position:relative}
.card>svg{width:96%;height:96%}
body.v .cap2 span{font-size:26px}
.cap2{position:absolute;top:calc(100% + ${vertical ? 30 : 22}px);left:50%;transform:translateX(-50%);width:${vertical ? '100%' : '86%'};text-align:center}
.cap2 span{background:#0c0f1ae0;color:#fff;font-size:22px;line-height:1.6;padding:6px 16px;border-radius:10px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.pop{animation-duration:1.3s!important}
#end{position:absolute;inset:0;background:#fbf7f2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;opacity:0;text-align:center}
#end svg{width:96px;height:96px}
#end .t1{font:700 54px 'Space Grotesk',sans-serif;color:#1d1a17;margin-top:14px}
#end .t2{font-size:24px;color:#6b625a;padding:0 20px}
#end .t3{font:600 22px 'Space Grotesk',sans-serif;color:#c2410c;margin-top:18px;padding:8px 18px;border:2px solid #f3c9b2;border-radius:99px}
</style></head><body class="${vertical ? 'v' : ''}"><div class="frame">
<div class="top"><div class="brand">${icon}The Ops Lab</div><div class="lesson">${esc(track.name)} · ${esc(lesson.t)}</div></div>
<h1><span class="chip">${esc(s.tag)}</span>${esc(s.t)}</h1>
<div class="card"><svg id="d" viewBox="0 0 720 390">${s.svg()}</svg><div class="cap2"><span id="cap"></span></div></div>
</div>
<div id="end">${icon}<div class="t1">The Ops Lab</div><div class="t2">Learn DevOps with animated lessons</div><div class="t3">${SITE_URL.replace(/^https?:\/\//, '')}</div></div>
</body></html>`;
}

// Runs in the page: when each part appears and glows (the same rules as the site, from lib/stage.ts).
type Cue = { text: string; start: number; end: number };
function plan({ cues, title }: { cues: Cue[]; title: string }) {
  const svg = document.getElementById('d') as unknown as SVGSVGElement;
  const S = (window as unknown as { Stage: typeof import('../lib/stage') }).Stage;
  const { parts, lit, group } = S.timeline(svg, cues.map((c) => c.text), cues.map((c) => c.start), cues.map((c) => c.end - c.start - 0.3), title);
  const narrEnd = cues[cues.length - 1].end;
  const index = new Map(parts.map((p, i) => [p, i]));

  // each part keeps its own inner timing, moved to the part's new moment
  for (const p of parts) {
    for (const el of [p.el, ...p.el.querySelectorAll('[style*="--d"]')] as HTMLElement[]) {
      const m = (el.getAttribute('style') || '').match(/--d:\s*([\d.]+)/); if (!m) continue;
      el.style.setProperty('--d', Math.max(0, p.t + parseFloat(m[1]) - p.d).toFixed(2));
    }
    if (p.dot) {
      const a = p.el.querySelector('animateMotion')!; a.setAttribute('begin', `${p.t.toFixed(2)}s`);
      p.el.setAttribute('opacity', '0');
      const set = document.createElementNS('http://www.w3.org/2000/svg', 'set');
      set.setAttribute('attributeName', 'opacity'); set.setAttribute('to', '1'); set.setAttribute('begin', `${p.t.toFixed(2)}s`); p.el.prepend(set);
    }
  }
  (svg as unknown as HTMLElement).style.setProperty('--pace', '1');

  // spotlight windows: a part with words glows until the next one appears, with its arrows and dots
  const spot = lit.map((p, k) => ({ els: [index.get(p)!, ...parts.filter((q) => group.get(q) === p).map((q) => index.get(q)!)], from: p.t, to: k + 1 < lit.length ? lit[k + 1].t : 1e9 }));

  // typing: each terminal's lines type out after it appears, fast enough to finish before the next part
  const typing: { i: number; at: number; cps: number }[] = [];
  for (const p of parts) {
    const lines = [...p.el.querySelectorAll('text.m')]; if (!lines.length) continue;
    const chars = lines.reduce((a, l) => a + (l.textContent || '').length, 0);
    const next = lit.find((q) => q.t > p.t + 0.1);
    const room = Math.max(1.2, (next ? next.t : narrEnd) - p.t - 0.8);
    typing.push({ i: index.get(p)!, at: p.t + 0.5, cps: Math.max(16, chars / room) });
  }

  // zoom: fit what is drawn, not the whole 720x390 canvas
  document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 600000; }); svg.pauseAnimations(); svg.setCurrentTime(600);
  const boxes = [...svg.children].filter((k) => k.tagName !== 'circle').map((k) => (k as SVGGraphicsElement).getBBox()).filter((b) => b.width || b.height);
  const x0 = Math.min(...boxes.map((b) => b.x)), y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.width)), y1 = Math.max(...boxes.map((b) => b.y + b.height)), pad = 14;
  svg.setAttribute('viewBox', `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`);
  const full = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  const bbox = [...svg.children].map((k) => { const b = (k as SVGGraphicsElement).getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });

  const w = window as unknown as { __v: unknown };
  w.__v = { full, bbox, spot, typing, lines: typing.map((ty) => [...parts[ty.i].el.querySelectorAll('text.m')].map((el) => ({ el, full: el.textContent || '' }))) };
  return [...parts].sort((x, y) => x.t - y.t).map((p) => `${p.t.toFixed(1)}s ${p.words.slice(0, 3).join(' ') || (p.dot ? 'dot' : p.path ? 'arrow' : '-')}`);
}

// Runs in the page for every frame.
function frame([t, cap, end]: [number, string, number]) {
  const svg = document.getElementById('d') as unknown as SVGSVGElement;
  const v = (window as unknown as { __v: { full: unknown; bbox: unknown; spot: { els: number[]; from: number; to: number }[]; typing: { at: number; cps: number }[]; lines: { el: Element; full: string }[][] } }).__v;
  document.getAnimations().forEach((a) => { a.currentTime = t * 1000; });
  svg.setCurrentTime(t);
  v.typing.forEach((ty, k) => {
    let at = ty.at;
    for (const { el, full } of v.lines[k]) { const n = Math.max(0, Math.min(full.length, Math.floor((t - at) * ty.cps))); el.textContent = full.slice(0, n) + (n > 0 && n < full.length ? '▍' : ''); at += full.length / ty.cps + 0.3; }
  });
  const ease = (x: number) => Math.max(0, Math.min(1, x));
  const kids = [...svg.children] as HTMLElement[];
  for (const s of v.spot) for (const i of s.els) {
    const on = Math.min(ease((t - s.from) / 0.4), ease((s.to - t) / 0.4));
    kids[i].style.filter = t >= s.from ? `opacity(${0.6 + 0.4 * on}) drop-shadow(0 0 ${10 * on}px color-mix(in srgb, var(--c) ${Math.round(55 * on)}%, transparent))` : '';
  }
  // vertical: a camera that moves to the part being talked about, and pulls back to the whole picture at the end
  if (document.body.classList.contains('v')) {
    type Box = { x: number; y: number; w: number; h: number };
    const { full, bbox, spot } = v as unknown as { full: Box; bbox: Box[]; spot: { els: number[]; from: number }[] };
    const card = svg.getBoundingClientRect(), A = card.width / card.height;
    const cam = (b: Box): Box => {
      let w = Math.max(b.w + 140, full.w * 0.5), h = w / A;
      if (h < b.h + 100) { h = b.h + 100; w = h * A; }
      if (w >= full.w && h >= full.h) return fit(full);
      const cx = Math.min(Math.max(b.x + b.w / 2, full.x + w / 2), full.x + full.w - w / 2), cy = Math.min(Math.max(b.y + b.h / 2, full.y + h / 2), full.y + full.h - h / 2);
      return { x: w > full.w ? full.x + full.w / 2 - w / 2 : cx - w / 2, y: h > full.h ? full.y + full.h / 2 - h / 2 : cy - h / 2, w, h };
    };
    const fit = (b: Box): Box => { let w = b.w, h = b.w / A; if (h < b.h) { h = b.h; w = h * A; } return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h }; };
    const smooth = (x: number) => { const c = ease(x); return c * c * (3 - 2 * c); };
    const mix = (a: Box, b: Box, p: number): Box => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p, h: a.h + (b.h - a.h) * p });
    const union = (els: number[]): Box => {
      const bs = els.map((i) => bbox[i]).filter((b) => b.w > 14 || b.h > 14);   // skip the moving dots
      const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
      return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
    };
    const k = Math.max(0, spot.filter((s) => t >= s.from).length - 1);
    let view = spot.length ? cam(union(spot[k].els)) : fit(full);
    if (k > 0) view = mix(cam(union(spot[k - 1].els)), view, smooth((t - spot[k].from) / 0.9));
    view = mix(view, fit(full), smooth((t - (end - 1.6)) / 1.2));
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  }
  const el = document.getElementById('cap')!;
  if (el.textContent !== cap) el.textContent = cap;
  el.parentElement!.style.visibility = cap ? 'visible' : 'hidden';
  document.getElementById('end')!.style.opacity = String(ease((t - end) / 0.5));
}

// long sentences are captioned a piece at a time (split at commas, then between words), each for its share of the time
const MAX = vertical ? 70 : 95;
function chunks(text: string) {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[,;:])\s+/)) {
    let cur = out.length && (out[out.length - 1] + ' ' + piece).length <= MAX ? out.pop()! + ' ' : '';
    for (const w of piece.split(' ')) { if ((cur + w).length > MAX && cur) { out.push(cur.trim()); cur = ''; } cur += w + ' '; }
    out.push(cur.trim());
  }
  return out;
}
function chunkAt(cue: Cue, t: number) {
  const parts = chunks(cue.text); if (parts.length === 1) return cue.text;
  const total = parts.reduce((a, p) => a + p.length, 0), pos = ((t - cue.start) / (cue.end - cue.start - 0.3)) * total;
  let acc = 0; for (const p of parts) { acc += p.length; if (pos < acc) return p; }
  return parts[parts.length - 1];
}

mkdirSync(join(ROOT, 'videos'), { recursive: true });
const browser = await chromium.launch();
for (const si of picks) {
  const s = scenes[si];
  const tmp = mkdtempSync(join(tmpdir(), 'opslab-video-'));
  try {
    // narration: the recorded sentences back to back, with a short breath between them
    const cues: Cue[] = []; let t = 0.6;
    const inputs: string[] = [], mix: string[] = [];
    sentencesOf(s.say).forEach((text, k) => {
      const file = join(ROOT, 'public', 'voice', `${clipId(text, VOICE)}.mp3`);
      if (!existsSync(file)) throw new Error(`No recording for "${text.trim()}". Run npm run voice first.`);
      const len = seconds(file);
      cues.push({ text: text.trim(), start: t, end: t + len + 0.3 });
      inputs.push('-i', file); mix.push(`[${k}]adelay=${Math.round(t * 1000)}|${Math.round(t * 1000)}[a${k}]`);
      t += len + 0.3;
    });
    const end = t + 1.2, total = end + 2.5;
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${mix.join(';')};${cues.map((_, k) => `[a${k}]`).join('')}amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${total}[out]`, '-map', '[out]', '-ar', '48000', '-ac', '2', join(tmp, 'audio.wav')]);

    const pg = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE })).newPage();
    await pg.setContent(page(si), { waitUntil: 'networkidle' });
    await pg.evaluate('window.__name = (f) => f');   // tsx names functions with a helper the page lacks
    await pg.addScriptTag({ content: stageJs });
    await pg.evaluate(() => document.fonts.ready);
    const timeline = await pg.evaluate(plan, { cues, title: s.t });
    console.log(`Scene ${si + 1} "${s.t}": ${total.toFixed(1)}s\n  ${timeline.join('\n  ')}`);
    const n = Math.ceil(total * FPS);
    for (let f = 0; f < n; f++) {
      const ft = f / FPS;
      const cue = ft >= end ? undefined : cues.filter((c) => ft >= c.start).pop();
      const cap = cue ? chunkAt(cue, ft) : '';
      await pg.evaluate(frame, [ft, cap, end] as [number, string, number]);
      await pg.screenshot({ path: join(tmp, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    await pg.context().close();
    const out = join(ROOT, 'videos', `${lesson.id}-${si + 1}${vertical ? '-vertical' : ''}.mp4`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(tmp, 'f%05d.jpg'), '-i', join(tmp, 'audio.wav'),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
    console.log(`  -> ${out}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
await browser.close();
