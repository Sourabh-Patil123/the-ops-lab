import Link from 'next/link';
import LegalPage from '@/components/LegalPage';

export const metadata = { title: 'Terms of Use · The Ops Lab', description: 'The terms for using The Ops Lab.' };
const EMAIL = 'admin@theopslab.com';

export default function Page() {
  return (
    <LegalPage title="Terms of Use" updated="14 December 2026">
      <p>These terms apply to your use of The Ops Lab (theopslab.com and the-ops-lab.vercel.app), a free DevOps learning website run by Sourabh Patil. By using the site, you agree to them. If you do not agree, please do not use the site.</p>

      <h2>1. What the site is</h2>
      <p>The Ops Lab offers lessons, a pretend terminal, labs, exams and interview practice about Linux, networking, Git, Docker, Kubernetes, CI/CD, AWS, Terraform, Prometheus and Grafana. It is free to use and needs no account.</p>

      <h2>2. Educational content only</h2>
      <p>The content is for learning. We work to keep it accurate, but tools change and mistakes happen, so we do not promise that every explanation, command or answer is complete, current or right for your situation. Check official documentation before relying on anything for production work.</p>

      <h2>3. The pretend terminal and real systems</h2>
      <p>The Playground and labs simulate commands; nothing you type there runs on a real machine. If you run commands from this site on real systems, you do so at your own risk. Try them on a test machine first, and take extra care with commands that delete data, change permissions, or create or destroy cloud resources, which can cost money.</p>

      <h2>4. Exams and certificates</h2>
      <p>Exams and certificates are a self-check of what you have learned. They are not an accredited or official qualification, are not endorsed by any of the companies whose tools are covered, and are stored only in your browser. Please do not present them as anything more than that.</p>

      <h2>5. Using the content</h2>
      <p>The lessons, diagrams, animations, questions and code on this site belong to The Ops Lab. You may use them for your own learning, share links to any page, and quote short parts with a link back. You may not copy, republish or sell substantial parts of the site, or use it to build a competing course, without written permission.</p>

      <h2>6. Acceptable use</h2>
      <p>Please do not try to break, overload or gain unauthorised access to the site, scrape it at a rate that affects other learners, or use it for anything unlawful.</p>

      <h2>7. Trademarks and other sites</h2>
      <p>Linux, Docker, Kubernetes, AWS, Terraform, Prometheus, Grafana, GitHub and other product names are trademarks of their owners. They are used only to describe what is taught, and The Ops Lab is not affiliated with or endorsed by them. Links to other websites are provided for convenience; we are not responsible for their content.</p>

      <h2>8. No warranty</h2>
      <p>The site is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, to the extent the law allows. We may change, pause or remove any part of it at any time, and saved progress may be lost if your browser data is cleared.</p>

      <h2>9. Limitation of liability</h2>
      <p>To the extent the law allows, The Ops Lab and its owner are not liable for any loss or damage arising from your use of the site or from acting on its content, including lost data, downtime, cloud costs or lost profits.</p>

      <h2>10. Privacy</h2>
      <p>How we handle data is explained in our <Link href="/privacy/">Privacy Policy</Link>.</p>

      <h2>11. Changes to these terms</h2>
      <p>We may update these terms. The date at the top shows the latest version, and continuing to use the site after a change means you accept it.</p>

      <h2>12. Governing law</h2>
      <p>These terms are governed by the laws of India, and any dispute will be subject to the jurisdiction of the courts of India.</p>

      <h2>13. Contact</h2>
      <p>Questions about these terms? Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
    </LegalPage>
  );
}
