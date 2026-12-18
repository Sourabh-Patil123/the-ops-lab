import Link from 'next/link';
import Header from '@/components/Header';
import { TRACKS, READY, ALL_LESSONS } from '@/content/curriculum';
import TrackGrid, { ContinueCard, type SlimTrack } from '@/components/TrackGrid';

const SLIM: SlimTrack[] = TRACKS.map((t) => ({ id: t.id, name: t.name, blurb: t.blurb, color: t.color, lessons: t.lessons.map((l) => ({ id: l.id, t: l.t, min: l.min, ready: !!l.scenes })) }));

export default function Home() {
  const first = READY[0];
  return (
    <>
      <Header />
      <main id="main">
      <section className="hero">
        <div className="hero-in">
          <div>
            <ContinueCard tracks={SLIM} />
            <h1>See how the DevOps stack really works.</h1>
            <p>Animated, narrated lessons that take you from Linux to Kubernetes, CI/CD, AWS, Terraform and Grafana, one scene at a time. For beginners, working engineers and interview prep.</p>
            <Link className="btn" href={`/learn/${first.track.id}/${first.lesson.id}/`}>Start with {first.lesson.t} →</Link>{' '}<Link className="btn" href="/path/" style={{ background: 'var(--card)', color: 'var(--ink)', border: '1px solid var(--line)', marginLeft: 8 }}>Follow the 8-week path</Link>
            <p style={{ fontSize: 14, marginTop: 16 }}>{TRACKS.length} tracks · {ALL_LESSONS} lessons · {READY.length * 6} animated scenes · day and night themes</p>
          </div>
          <div className="route" aria-label="Learning route">
            {TRACKS.map((t, i) => {
              const ready = t.lessons.find((l) => l.scenes);
              const inner = (<><span className="tnum" style={{ ['--tc' as string]: t.color }}>{String(i + 1).padStart(2, '0')}</span><b>{t.name}</b><small>{ready ? 'Start →' : 'Coming soon'}</small></>);
              return ready
                ? <Link key={t.id} href={`/learn/${t.id}/${ready.id}/`}>{inner}</Link>
                : <a key={t.id} style={{ opacity: 0.7 }}>{inner}</a>;
            })}
          </div>
        </div>
      </section>
      <h2 className="sr-only">All tracks and lessons</h2>
      <TrackGrid tracks={SLIM} />
      </main>
    </>
  );
}
