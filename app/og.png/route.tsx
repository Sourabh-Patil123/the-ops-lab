import { ImageResponse } from 'next/og';
import { TRACKS, READY } from '@/content/curriculum';

export const dynamic = 'force-static';
const size = { width: 1200, height: 630 };

// /og.png: the picture shown when a link to the site is shared (LinkedIn, WhatsApp, X, Slack...).
// Built once at build time, so the lesson count and tracks stay current.
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: 'linear-gradient(180deg,#fde9dd,#faf6f2)', color: '#1d1915', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 26 26"><path d="M9 4 L9 11 L4 21 Q3.5 23 6 23 L20 23 Q22.5 23 22 21 L17 11 L17 4" fill="none" stroke="#e8692f" strokeWidth="2.6" strokeLinejoin="round" /><path d="M7 4 L19 4" stroke="#e8692f" strokeWidth="2.6" strokeLinecap="round" /><circle cx="11" cy="18" r="2" fill="#c2410c" /><circle cx="16" cy="20" r="1.4" fill="#c2410c" /></svg>
          <div style={{ fontSize: 40, fontWeight: 700 }}>The Ops Lab</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>See how the DevOps stack really works.</div>
          <div style={{ fontSize: 30, color: '#6e655d', marginTop: 20 }}>{`${READY.length} animated lessons · practice terminal · labs · interview prep`}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {TRACKS.map((t) => (
            <div key={t.id} style={{ display: 'flex', fontSize: 22, fontWeight: 600, color: '#fff', background: t.color, borderRadius: 99, padding: '8px 18px' }}>{t.name}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
