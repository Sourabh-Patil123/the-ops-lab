'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from './Header';
import { TRACKS, READY, ALL_LESSONS, findLesson } from '@/content/curriculum';
import { KEYS, read, write, logActivity } from '@/lib/progress';
import { utter, useVoices } from '@/lib/voices';
import { RECORDED_VOICES, clipId, recordedClips, sentencesOf, type Clips } from '@/lib/narration';
import { fixDots, sentenceSeconds, stage, type Stage } from '@/lib/stage';

const pad = (n: number) => String(n).padStart(2, '0');
const RATES = [1, 1.25, 1.5, 0.75];

function useDone() {
  const [done, setDone] = useState<Record<string, number>>({});
  useEffect(() => { setDone(read(KEYS.done, {})); }, []);
  const mark = useCallback((id: string) => {
    const d = read<Record<string, number>>(KEYS.done, {});
    if (!d[id]) logActivity();
    const n = { ...d, [id]: 1 };
    write(KEYS.done, n);
    setDone(n);
  }, []);
  return [done, mark] as const;
}

export default function Player({ trackId, lessonId, children }: { trackId: string; lessonId: string; children?: React.ReactNode }) {
  const router = useRouter();
  const { track, lesson } = findLesson(trackId, lessonId);
  const scenes = lesson!.scenes!;
  const [si, setSi] = useState(0);
  const [sent, setSent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [guided, setGuided] = useState(true);
  const [voice, setVoice] = useState(true);
  const [cc, setCc] = useState(true);
  const [rate, setRate] = useState(1);
  const [tab, setTab] = useState<'E' | 'S'>('E');
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({ [trackId]: true });
  const [done, mark] = useDone();
  const voices = useVoices();
  const [clips, setClips] = useState<Clips | null>(null);
  useEffect(() => { recordedClips().then(setClips); }, []);
  const recordedVoices = RECORDED_VOICES.filter((v) => clips?.[v.id]);
  // the visitor's recorded voice, or the first one, unless they picked a browser voice (Samantha) that this device has
  const browserPick = !!voices.saved && voices.list.some((v) => v.name === voices.saved);
  const recorded = browserPick ? undefined : (recordedVoices.find((v) => v.id === voices.saved) ?? recordedVoices[0])?.id;
  const audio = useRef<HTMLAudioElement | null>(null);
  const [vmenu, setVmenu] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const run = useRef(0); // bumps on every scene/sentence change so stale callbacks are ignored

  const s = scenes[si];
  const sentences = useMemo(() => sentencesOf(s.say), [s]);
  const svg = useMemo(() => s.svg(), [s]);
  const staged = useRef<Stage | null>(null);    // narration-synced diagram for this scene, while the lesson plays

  // theme colour per track
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty('--c', track!.color);
    r.setProperty('--cz', `light-dark(${track!.tint[0]},${track!.tint[1]})`);
  }, [track]);

  const anim = (on: boolean) => {
    const el = svgRef.current; if (!el) return;
    if (staged.current) on ? staged.current.resume() : staged.current.pause();
    el.classList.toggle('paused', !on);
    try { on ? el.unpauseAnimations() : el.pauseAnimations(); } catch {}
  };
  const silence = () => { clearTimeout(timer.current); try { window.speechSynthesis?.cancel(); } catch {} try { audio.current?.pause(); } catch {} };

  const goScene = (i: number) => { silence(); run.current++; setSi(i); setSent(0); };

  // every scene: moving dots stay hidden until their motion starts
  useEffect(() => { if (svgRef.current) fixDots(svgRef.current); }, [si]);
  // while the lesson plays, the diagram builds in step with the narration (from the scene's first sentence)
  useEffect(() => {
    const el = svgRef.current;
    if (!playing || staged.current || sent !== 0 || !el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try { staged.current = stage(el, sentences, rate, s.t); } catch { staged.current = null; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, si]);
  useEffect(() => () => { staged.current?.stop(); staged.current = null; }, [si]);

  // narration engine: speaks the current sentence, then advances
  useEffect(() => {
    if (!playing) return;
    const my = ++run.current;
    const alive = () => my === run.current;
    if (sent >= sentences.length) {
      staged.current?.showAll();
      if (guided && si < scenes.length - 1) timer.current = setTimeout(() => alive() && goScene(si + 1), 900);
      else { if (si === scenes.length - 1) mark(lesson!.id); setPlaying(false); }
      return;
    }
    const next = () => alive() && setSent((x) => x + 1);
    const ms = sentences[sent].split(' ').length * 380 / rate + 400;
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    const id = recorded ? clipId(sentences[sent], recorded) : '';
    staged.current?.sentence(sent, recorded && clips![recorded].has(id) ? sentenceSeconds(sentences[sent], rate) : ms / 1000);
    if (voice && recorded && clips![recorded].has(id)) {
      // recorded AI voice: one mp3 per sentence; fall back to the browser voice if it cannot play
      const a = audio.current ?? (audio.current = new Audio());
      a.src = `/voice/${id}.mp3`; a.playbackRate = rate;
      const fallback = () => { if (!alive()) return; try { const u = utter(sentences[sent], rate); u.onend = next; u.onerror = () => { timer.current = setTimeout(next, ms); }; synth!.speak(u); } catch { timer.current = setTimeout(next, ms); } };
      a.onended = next; a.onerror = fallback;
      a.play().catch(fallback);
      return () => { run.current++; silence(); };
    }
    if (voice && synth) {
      try {
        const u = utter(sentences[sent], rate);
        u.onend = next;
        u.onerror = () => { timer.current = setTimeout(next, ms); };
        synth.speak(u);
        return () => { run.current++; silence(); };
      } catch {}
    }
    timer.current = setTimeout(next, ms);
    return () => { clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sent, si, voice, rate, guided, recorded]);

  useEffect(() => () => silence(), []);
  useEffect(() => { anim(true); }, [si]);
  // remember where the visitor is, for "Continue where you left off"
  useEffect(() => { write(KEYS.last, { track: trackId, lesson: lessonId, scene: si, at: Date.now() }); }, [trackId, lessonId, si]);

  const togglePlay = () => {
    if (playing) { silence(); run.current++; setPlaying(false); anim(false); }
    else { if (sent >= sentences.length) setSent(0); anim(true); setPlaying(true); }
  };
  const nextLesson = () => {
    mark(lesson!.id);
    const i = READY.findIndex((r) => r.lesson.id === lesson!.id);
    const n = READY[(i + 1) % READY.length];
    router.push(`/learn/${n.track.id}/${n.lesson.id}/`);
  };
  const onNext = () => (si < scenes.length - 1 ? goScene(si + 1) : nextLesson());
  const onPrev = () => si > 0 && goScene(si - 1);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') onNext();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      if (e.key === '/') { e.preventDefault(); document.getElementById('q')?.focus(); }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });

  const nDone = Object.keys(done).length;
  const ql = q.toLowerCase();

  return (
    <>
      <Header onMenu={() => setMenu((m) => !m)} />
      <div className="app">
        <aside className={`panel ${menu ? 'open' : ''}`}>
          <h3 style={{ margin: 0, fontSize: 18 }}>Course</h3>
          <small style={{ color: 'var(--mute)' }}>{nDone}/{ALL_LESSONS} lessons complete</small>
          <div className="prog"><i style={{ width: `${(nDone / ALL_LESSONS) * 100}%` }} /></div>
          <input id="q" className="search" placeholder="Search concepts…" aria-label="Search lessons" value={q} onChange={(e) => setQ(e.target.value)} />
          {TRACKS.map((t, ti) => {
            const ls = t.lessons.filter((l) => !ql || l.t.toLowerCase().includes(ql) || t.name.toLowerCase().includes(ql));
            if (!ls.length) return null;
            return (
              <div className="track" key={t.id}>
                <button onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))}>
                  <span className="tnum" style={{ ['--tc' as string]: t.color }}>{pad(ti + 1)}</span>
                  <span><h4>{t.name}</h4><small>{t.lessons.filter((l) => done[l.id]).length}/{t.lessons.length} complete</small></span>
                </button>
                {(open[t.id] || ql) && (
                  <div className="lessons">
                    {ls.map((l) => {
                      const cls = `les ${l.id === lesson!.id ? 'on' : ''} ${done[l.id] ? 'done' : ''} ${l.scenes ? '' : 'soon'}`;
                      const inner = (<><span className="ck">{done[l.id] ? '✓' : ''}</span><span>{l.t}</span><em>{l.scenes ? `${l.min}m` : 'soon'}</em></>);
                      return l.scenes
                        ? <Link key={l.id} className={cls} href={`/learn/${t.id}/${l.id}/`} onClick={() => setMenu(false)}>{inner}</Link>
                        : <div key={l.id} className={cls}>{inner}</div>;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        <main id="main">
          <div className="crumbs">
            <span className="chip">MODULE {pad(TRACKS.indexOf(track!) + 1)}</span>
            <span><Link href="/">Learn</Link> › {track!.name} › {lesson!.t}</span>
            <span className="sp" />
            <span className="chip g">{lesson!.lvl}</span><span className="chip g">{lesson!.min} min</span>
          </div>
          <h1>{lesson!.t}</h1>
          <section className="panel stage">
            <div className="stagetop">
              <div>
                <span className="chip">{s.tag}</span>{' '}
                <span style={{ color: 'var(--mute)', fontSize: 13.5 }}>Scene {si + 1} of {scenes.length}</span>
                <h2>{s.t}</h2>
              </div>
              <div className="stats">{s.stats.map(([k, v]) => <div className="stat" key={k}><small>{k}</small><b>{v}</b></div>)}</div>
            </div>
            <div className="fig">
              {/* key forces a fresh SVG so CSS/SMIL animations restart on every scene */}
              <svg key={`${lesson!.id}-${si}`} ref={svgRef} role="img" aria-label={`Diagram: ${s.t}. ${s.key.replace(/<[^>]+>/g, '')}`} viewBox="0 0 720 390" preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: svg }} />
              </div>
            <div className={`cap ${cc ? '' : 'off'}`}><span>{sentences[Math.min(sent, sentences.length - 1)]}</span></div>
            <div className="steps">
              {scenes.map((x, i) => (
                <button key={i} className={`step ${i === si ? 'on' : ''} ${i < si ? 'seen' : ''}`} onClick={() => goScene(i)}><i>{i + 1}</i>{x.n}</button>
              ))}
            </div>
            <div className="ctrl">
              <button className="btn" onClick={onPrev} disabled={si === 0} aria-label="Previous scene">←<span className="plab"> Previous</span></button>
              <button className="play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
                <svg width="18" height="18" viewBox="0 0 18 18">{playing
                  ? <><rect x="4" y="3" width="3.5" height="12" fill="#fff" /><rect x="10.5" y="3" width="3.5" height="12" fill="#fff" /></>
                  : <path d="M5 3 L15 9 L5 15Z" fill="#fff" />}</svg>
              </button>
              <button className={`tog ${guided ? 'on' : ''}`} onClick={() => setGuided((g) => !g)}><b />Guided</button>
              <button className="btn" onClick={() => setVoice((v) => !v)} aria-label={voice ? 'Turn narration off' : 'Turn narration on'} aria-pressed={voice}>{voice ? '🔊' : '🔇'}</button>
              <button className="btn" onClick={() => setVmenu((m) => !m)} aria-expanded={vmenu} aria-controls="voice-menu" aria-label="Voice settings" title="Voice settings"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M19.4 13a7.7 7.7 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.7 7.7 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1L11 21h4l.4-2.9a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg><span className="vlab">Voice</span></button>
              <button className="btn" style={{ opacity: cc ? 1 : 0.45 }} onClick={() => setCc((c) => !c)}>CC</button>
              <button className="btn" onClick={() => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length])}>{rate}×</button>
              <button className="btn" onClick={() => goScene(si)} title="Replay scene">↺</button>
              <span className="sp" />
              <button className="btn pri" onClick={onNext}>{si === scenes.length - 1 ? 'Finish ✓' : 'Next →'}</button>
            </div>
            {vmenu && (
              <div className="voice-menu" id="voice-menu">
                {voices.list.length || recordedVoices.length ? (<>
                  <label>Narration voice{' '}
                    <select value={recorded ?? voices.chosen} onChange={(e) => { voices.choose(e.target.value); silence(); run.current++; setPlaying(false); }}>
                      {recordedVoices.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.note})</option>)}
                      {voices.list.map((v) => <option key={v.name} value={v.name}>{v.name.replace(/\s*\(.*$/, '')} ({/enhanced|premium/i.test(v.name) ? 'enhanced, ' : ''}Apple voice)</option>)}
                    </select>
                  </label>
                  <button className="btn" onClick={() => { silence(); if (recorded) { const a = audio.current ?? (audio.current = new Audio()); a.src = `/voice/${clipId(sentences[0], recorded)}.mp3`; a.playbackRate = rate; a.play().catch(() => {}); } else { try { speechSynthesis.speak(utter('Hi, I will read the lessons to you in this voice.', rate)); } catch {} } }}>Test</button>
                  <small>{recordedVoices.length ? `${recordedVoices.map((v) => v.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${recordedVoices.length > 1 ? 'sound' : 'sounds'} the same on every device. ` : ''}Samantha is built into Apple devices, so it is listed only there.</small>
                </>) : <small>Your browser has no English voices for read-aloud. Captions still work.</small>}
              </div>
            )}
          </section>
          {children}
        </main>

        <section className="panel explain" role="complementary" aria-label="Scene explanation">
          <div className="tabs">
            <button className={tab === 'E' ? 'on' : ''} onClick={() => setTab('E')}>Explain</button>
            <button className={tab === 'S' ? 'on' : ''} onClick={() => setTab('S')}>Scenes · {scenes.length}</button>
          </div>
          {tab === 'E' ? (
            <div>
              <span className="chip">{s.tag}</span>
              <span style={{ float: 'right', color: 'var(--mute)', fontSize: 13 }}>Scene {si + 1} / {scenes.length}</span>
              <h3>{s.t}</h3>
              <p>{s.say}</p>
              <div className="key"><b className="t">KEY IDEA</b><span dangerouslySetInnerHTML={{ __html: s.key }} /></div>
              <div className="cmd">{s.cmd.split('\n').map((x, i) => (
                <div key={i}>{x.startsWith('$') ? <><span className="p">$</span>{x.slice(1)}</> : x}</div>
              ))}</div>
              <b className="sg" style={{ fontSize: 13, color: 'var(--mute)' }}>In this lesson you will</b>
              <ul className="will">{lesson!.will?.map((w, i) => <li key={i}><i>{i + 1}</i>{w}</li>)}</ul>
            </div>
          ) : (
            <div className="slist">{scenes.map((x, i) => (
              <button key={i} className={i === si ? 'on' : ''} onClick={() => goScene(i)}>
                <b>{i + 1}</b><span>{x.t}<br /><small style={{ color: 'var(--mute)' }}>{x.tag}</small></span>
              </button>
            ))}</div>
          )}
        </section>
      </div>
    </>
  );
}
