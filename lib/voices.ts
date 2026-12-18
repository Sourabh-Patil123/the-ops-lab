'use client';
// Narration voice: pick the most natural English voice the browser offers, and let the visitor
// choose another. The choice is saved as opslab-voice (the voice's name).
import { useEffect, useState } from 'react';

export const VOICE_KEY = 'opslab-voice';

const GOOD = /natural|neural|online|premium|enhanced|siri|google/i;                  // cloud / neural voices
const NAMES = /aria|jenny|ava|andrew|emma|brian|guy|sonia|ryan|libby|neerja|prabhat|samantha|daniel|karen|moira|tessa|serena|alex/i;
const BAD = /espeak|compact|desktop|zira|david|mark|hazel|novelty|bells|whisper|bad news|good news|organ|bubbles|cellos|zarvox|trinoids|albert|fred|junior|ralph|kathy|bahh|boing|jester|superstar|wobble/i;

export function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (!/^en/i.test(v.lang)) return -100;
  if (GOOD.test(v.name)) s += 40;
  if (NAMES.test(v.name)) s += 15;
  if (BAD.test(v.name)) s -= 40;
  if (/en[-_](US|GB|IN|AU)/i.test(v.lang)) s += 5;
  if (/en[-_]US/i.test(v.lang)) s += 3;
  if (!v.localService) s += 5;      // online voices are usually the natural-sounding ones
  if (v.default) s += 1;
  return s;
}

// The only browser voice the site offers: Samantha (US English), built into Apple devices.
// Elsewhere the list is empty and narration uses the recorded voices (lib/narration.ts);
// a sentence with no recording is read by the device's default voice.
const ONLY = [/^samantha\b/i];

export function englishVoices(): SpeechSynthesisVoice[] {
  try {
    const all = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
    const only = all.filter((v) => ONLY.some((re) => re.test(v.name)))
      .sort((a, b) => ONLY.findIndex((re) => re.test(a.name)) - ONLY.findIndex((re) => re.test(b.name)) || +/enhanced|premium/i.test(b.name) - +/enhanced|premium/i.test(a.name));
    return only;
  } catch { return []; }
}

/** The saved voice if it is still available, otherwise the best-scoring English voice. */
export function pickVoice(): SpeechSynthesisVoice | undefined {
  const list = englishVoices();
  let saved: string | null = null;
  try { saved = localStorage.getItem(VOICE_KEY); } catch {}
  return list.find((v) => v.name === saved) ?? list[0];
}

/** Speak text with the chosen voice; returns the utterance so callers can attach handlers. */
export function utter(text: string, rate = 1) {
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  u.lang = v?.lang ?? 'en-US';
  try { if (v) u.voice = v; } catch {}
  u.rate = rate;
  return u;
}

/** Voices load asynchronously in most browsers: re-read when they arrive. */
export function useVoices() {
  const [list, setList] = useState<SpeechSynthesisVoice[]>([]);
  const [chosen, setChosen] = useState<string>('');
  const [saved, setSaved] = useState<string | null>(null);     // what the visitor picked, if anything
  useEffect(() => { try { setSaved(localStorage.getItem(VOICE_KEY)); } catch {} }, []);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const load = () => { setList(englishVoices()); setChosen(pickVoice()?.name ?? ''); };
    load();
    speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', load);
  }, []);
  const choose = (name: string) => { try { localStorage.setItem(VOICE_KEY, name); } catch {} setChosen(name); setSaved(name); };
  return { list, chosen, saved, choose };
}
