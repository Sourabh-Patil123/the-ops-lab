import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import ContactForm from '@/components/ContactForm';

export const metadata = { title: 'Contact · The Ops Lab', description: 'Get in touch with The Ops Lab: feedback, bugs, topic ideas and partnerships.' };
const EMAIL = 'admin@theopslab.com';

export default function Page() {
  return (
    <LegalPage title="Contact">
      <p className="legal-lead">Found a mistake, want a new lab, or using The Ops Lab with a team or class? We&apos;d love to hear from you.</p>
      <div className="contact-grid">
        <ContactForm />
        <div className="contact-side">
          <div className="panel"><b>Email</b><p><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p><p className="legal-date">We usually reply within a few working days.</p></div>
          <div className="panel"><b>Reporting a mistake?</b><p>Include the page link and what looks wrong. Screenshots help.</p></div>
          <div className="panel"><b>Privacy requests</b><p>See the <Link href="/privacy/">Privacy Policy</Link> for what we store (almost nothing) and how to delete it.</p></div>
        </div>
      </div>
    </LegalPage>
  );
}
