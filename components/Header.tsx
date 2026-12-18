import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import Search from './Search';
import StreakBadge from './StreakBadge';

export function Logo() {
  return (
    <div className="logo">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <path d="M9 4 L9 11 L4 21 Q3.5 23 6 23 L20 23 Q22.5 23 22 21 L17 11 L17 4" fill="none" stroke="#e8692f" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M7 4 L19 4" stroke="#e8692f" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="11" cy="18" r="2" fill="#c2410c" /><circle cx="16" cy="20" r="1.4" fill="#c2410c" />
      </svg>
    </div>
  );
}

export default function Header({ onMenu, active = 'learn' }: { onMenu?: () => void; active?: 'learn' | 'playground' | 'labs' | 'interview' | 'certification' | 'commands' | 'none' }) {
  return (
    <header>
      <Link href="/" aria-label="The Ops Lab, home" style={{ display: 'flex', gap: 14, alignItems: 'center', color: 'inherit', textDecoration: 'none' }}>
        <Logo />
        <div className="brand"><b>The Ops Lab</b><span>Learn how the stack really works</span></div>
      </Link>
      <nav>
        <Link href="/" className={active === 'learn' ? 'on' : ''}>Learn</Link>
        <Link href="/playground/" className={active === 'playground' ? 'on' : ''}>Playground</Link>
        <Link href="/labs/" className={active === 'labs' ? 'on' : ''}>Labs</Link>
        <Link href="/interview/" className={active === 'interview' ? 'on' : ''}>Interview Prep</Link>
        <Link href="/commands/" className={active === 'commands' ? 'on' : ''}>Commands</Link>
        <Link href="/certification/" className={active === 'certification' ? 'on' : ''}>Certification</Link>
      </nav>
      <div className="hdr-r">
        <Search />
        <StreakBadge />
        <ThemeToggle />
        {onMenu && <button className="menu" onClick={onMenu}>Course ▾</button>}
      </div>
    </header>
  );
}
