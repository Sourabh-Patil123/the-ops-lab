'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KEYS, read, streak } from '@/lib/progress';

// Header link to My progress, showing the current daily streak once there is one.
export default function StreakBadge() {
  const [n, setN] = useState(0);
  useEffect(() => { setN(streak(read(KEYS.days, {}))); }, []);
  return (
    <Link href="/progress/" className="streak-btn" aria-label={n ? `My progress, ${n} day streak` : 'My progress'} title="My progress">
      {n ? <><span aria-hidden>🔥</span><b>{n}</b></> : (
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M3 15 V9 M7.5 15 V5 M12 15 V8 M16 15 V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      )}
    </Link>
  );
}
