import Link from 'next/link';
import Header from '@/components/Header';
import { TRACKS, READY, ALL_LESSONS } from '@/content/curriculum';

export default function Home() {
  const first = READY[0];
  return (
    <>
      <Header />
      <section className="hero">
        <div className="hero-in">
          <div>
            <h1>See how the DevOps stack really works.</h1>
            <p>Animated, narrated lessons that take you from Linux to Kubernetes, CI/CD, AWS, Terraform and Grafana, one scene at a time. For beginners, working engineers and interview prep.</p>
            <Link className="btn" href={`/learn/${first.track.id}/${first.lesson.id}/`}>Start with {first.lesson.t} →</Link>{' '}<Link className="btn" href="/playground/" style={{ background: 'var(--card)', color: 'var(--ink)', border: '1px solid var(--line)', marginLeft: 8 }}>Open the Playground</Link>
            <p style={{ fontSize: 14, marginTop: 16 }}>{TRACKS.length} tracks · {ALL_LESSONS} lessons · {READY.length * 6} animated scenes · day and night themes</p>
          </div>
          <div className="route" aria-label="Learning route">
            {TRACKS.map((t, i) => {
              const ready = t.lessons.find((l) => l.scenes);
              const inner = (<><span className="tnum" style={{ background: t.color }}>{String(i + 1).padStart(2, '0')}</span><b>{t.name}</b><small>{ready ? 'Start →' : 'Coming soon'}</small></>);
              return ready
                ? <Link key={t.id} href={`/learn/${t.id}/${ready.id}/`}>{inner}</Link>
                : <a key={t.id} style={{ opacity: 0.7 }}>{inner}</a>;
            })}
          </div>
        </div>
      </section>
      <div className="grid">
        {TRACKS.map((t, i) => (
          <div className="tcard" key={t.id} style={{ ['--tc' as string]: t.color }}>
            <small style={{ color: t.color, fontWeight: 600 }}>Track {i + 1}</small>
            <h3>{t.name}</h3>
            <p>{t.blurb}</p>
            {t.lessons.map((l) => l.scenes
              ? <Link key={l.id} href={`/learn/${t.id}/${l.id}/`}><span>{l.t}</span><em>{l.min} min</em></Link>
              : <a key={l.id} className="soon"><span>{l.t}</span><em>soon</em></a>)}
          </div>
        ))}
      </div>
    </>
  );
}
