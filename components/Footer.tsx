import Link from 'next/link';
export default function Footer() {
  return (
    <footer className="site-foot">
      <div>
        <b>The Ops Lab</b>
        <span>Learn how the stack really works. Free, no sign-up.</span>
      </div>
      <div className="foot-links" role="navigation" aria-label="Legal and contact">
        <Link href="/privacy/">Privacy</Link>
        <Link href="/terms/">Terms</Link>
        <Link href="/contact/">Contact</Link>
      </div>
      <small>© 2026 The Ops Lab. Linux, Docker, Kubernetes, AWS, Terraform, Prometheus, Grafana and other names are trademarks of their owners; The Ops Lab is not affiliated with them.</small>
    </footer>
  );
}
