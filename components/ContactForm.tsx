'use client';
import { useState } from 'react';
const EMAIL = 'admin@theopslab.com';
const TOPICS = ['Feedback or idea', 'Found a mistake or bug', 'Suggest a topic or lab', 'Teams, colleges and partnerships', 'Privacy request', 'Something else'];
export default function ContactForm() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [page, setPage] = useState('');
  const href = `mailto:${EMAIL}?subject=${encodeURIComponent(`[The Ops Lab] ${topic}`)}&body=${encodeURIComponent(`${msg}${page ? `\n\nPage: ${page}` : ''}${name ? `\n\n${name}` : ''}`)}`;
  return (
    <form className="panel contact-form" onSubmit={(e) => { e.preventDefault(); window.location.href = href; }}>
      <label>What is it about?
        <select value={topic} onChange={(e) => setTopic(e.target.value)}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
      </label>
      <label><span>Your name <small>(optional)</small></span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      {topic === 'Found a mistake or bug' && <label><span>Which page? <small>(paste the link)</small></span><input value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://the-ops-lab.vercel.app/learn/…" /></label>}
      <label>Message<textarea rows={6} value={msg} onChange={(e) => setMsg(e.target.value)} required /></label>
      <div className="contact-row">
        <button className="btn pri" type="submit" disabled={!msg.trim()}>Open in my email app →</button>
        <span>This opens your own email app with the message filled in, so you can review it before sending. Nothing is sent from this page.</span>
      </div>
    </form>
  );
}
