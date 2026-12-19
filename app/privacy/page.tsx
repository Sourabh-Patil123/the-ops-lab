import LegalPage from '@/components/LegalPage';
import ClearProgress from '@/components/ClearProgress';

export const metadata = { title: 'Privacy Policy · The Ops Lab', description: 'What The Ops Lab stores, what it does not, and who else sees your requests.' };
const EMAIL = 'admin@theopslab.com';

export default function Page() {
  return (
    <LegalPage title="Privacy Policy" updated="19 December 2026">
      <div className="panel legal-sum">
        <b>The short version</b>
        <ul>
          <li>There are no accounts, no sign-up and no forms that send us your data.</li>
          <li>There are no analytics, no ads and no tracking cookies.</li>
          <li>Your progress is saved only in your own browser, and you can delete it below at any time.</li>
          <li>Our host (Vercel) and Google Fonts see the basic technical details of each request, like any website.</li>
        </ul>
      </div>

      <h2>Who we are</h2>
      <p>The Ops Lab (theopslab.com and the-ops-lab.vercel.app) is a free DevOps learning website run by Sourabh Patil. For anything about this policy, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>

      <h2>What we collect</h2>
      <p>We do not ask for your name, email or any other personal details to use the site, and we do not run analytics or advertising tools. The pretend terminal, labs, exams and interview practice all run inside your browser; nothing you type into them is sent to us.</p>

      <h2>What is saved in your browser</h2>
      <p>To remember your progress, the site saves a few small entries in your browser&apos;s local storage. They stay on your device, are never sent to us, and are not cookies used for tracking.</p>
      <table className="legal-table">
        <thead><tr><th>Name</th><th>What it remembers</th></tr></thead>
        <tbody>
          <tr><td><code>opslab-theme</code></td><td>Whether you chose the day or night theme</td></tr>
          <tr><td><code>opslab-done</code></td><td>Which lessons you have finished</td></tr>
          <tr><td><code>opslab-labs</code></td><td>Which labs you have completed</td></tr>
          <tr><td><code>opslab-certs</code></td><td>Your exam results and certificates, including the name you typed onto a certificate</td></tr>
          <tr><td><code>opslab-iq</code></td><td>How you marked each interview question (knew it, shaky, didn&apos;t know)</td></tr>
          <tr><td><code>opslab-scn</code></td><td>Your best score in each incident scenario</td></tr>
          <tr><td><code>opslab-cmdcards</code></td><td>How you marked each command flashcard</td></tr>
          <tr><td><code>opslab-capstone</code></td><td>Which capstone project checks you have ticked</td></tr>
          <tr><td><code>opslab-quiz</code></td><td>Your best score in each lesson&apos;s quiz</td></tr>
          <tr><td><code>opslab-voice</code></td><td>The read-aloud voice you picked</td></tr>
          <tr><td><code>opslab-last</code></td><td>The last lesson and scene you opened, for &quot;Continue where you left off&quot;</td></tr>
          <tr><td><code>opslab-days</code></td><td>How many learning actions you did on each day, for your streak and activity chart</td></tr>
        </tbody>
      </table>
      <p>Because this data lives only in your browser, it does not follow you to other devices, and clearing your browser data removes it. On the <a href="/progress/#backup">My progress</a> page you can download it as a backup file and restore it on another device; the file is created and read inside your browser and is never uploaded to us. You can also delete it here:</p>
      <ClearProgress />

      <h2>Hosting and server logs</h2>
      <p>The site is hosted by Vercel. When your browser requests a page, Vercel&apos;s servers receive standard technical information such as your IP address, browser type and the page requested, and may keep it in logs for security and to deliver the site. See <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel&apos;s privacy policy</a>.</p>

      <h2>Fonts</h2>
      <p>The site loads its fonts from Google Fonts, so your browser contacts Google&apos;s servers, which receive your IP address and browser details. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google&apos;s privacy policy</a>.</p>

      <h2>Read-aloud narration</h2>
      <p>Lesson narration plays recordings made for this site. The Samantha voice on Apple devices, the mock interview, and any sentence without a recording use your browser&apos;s built-in speech feature instead; depending on your browser and settings, the text may be processed by its maker (for example Apple, Google or Microsoft). We do not receive it.</p>

      <h2>If you email us</h2>
      <p>If you write to us, we receive your email address and whatever you include in the message. We use it only to reply, keep it only as long as needed for that, and delete it on request.</p>

      <h2>Children</h2>
      <p>The site is meant for students and working engineers. It is not directed at children under 13, and because it collects no personal data through the site, it does not knowingly collect any from children.</p>

      <h2>Your rights</h2>
      <p>The only personal data we could hold about you is an email you sent us. You can ask us to show, correct or delete it by writing to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Data in your browser is fully under your control (see above).</p>

      <h2>Changes to this policy</h2>
      <p>If we add features that change what we collect, such as accounts, we will update this page and the date at the top before those features go live.</p>
    </LegalPage>
  );
}
