'use client';
import { useState } from 'react';
// every key The Ops Lab stores starts with opslab-
const ours = () => Object.keys(localStorage).filter((k) => k.startsWith('opslab-'));
export default function ClearProgress() {
  const [done, setDone] = useState(false);
  const [sure, setSure] = useState(false);
  if (done) return <p className="legal-ok">Done. Everything The Ops Lab stored in this browser has been deleted.</p>;
  return sure ? (
    <p className="legal-actions">This deletes your lesson progress, exam results, certificates, lab completions and interview marks in this browser. It cannot be undone. <button className="btn" onClick={() => { try { ours().forEach((k) => localStorage.removeItem(k)); } catch {} setDone(true); }}>Yes, delete it</button> <button className="btn" onClick={() => setSure(false)}>Cancel</button></p>
  ) : <p className="legal-actions"><button className="btn" onClick={() => setSure(true)}>Delete my saved progress from this browser</button></p>;
}
