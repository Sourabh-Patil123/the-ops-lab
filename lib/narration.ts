// Shared by the lesson player and scripts/make-voice.mts, so both split and name sentences the same way.
export const RECORDED = '__recorded';                    // opslab-voice value for the recorded AI voice
export const TTS_VOICE = 'en-US-Chirp3-HD-Charon';        // Google Cloud voice used for the recordings

export const sentencesOf = (say: string) => say.match(/[^.!?]+[.!?]+/g) || [say];

/** Content address of one spoken sentence: FNV-1a over voice + text, so edited text gets a new file. */
export function clipId(text: string, voice = TTS_VOICE) {
  const s = `${voice}|${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  let h2 = 0x9747b28c;                                   // second pass, different seed: 64 bits in all
  for (let i = s.length - 1; i >= 0; i--) { h2 ^= s.charCodeAt(i); h2 = Math.imul(h2, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export type Manifest = { voice: string; clips: string[] };
let manifest: Promise<Set<string> | null> | null = null;
/** The recorded clips that exist (public/voice/manifest.json), or null when there are none. */
export function recordedClips() {
  if (!manifest) manifest = fetch('/voice/manifest.json').then((r) => (r.ok ? r.json() : null)).then((m: Manifest | null) => (m?.clips?.length ? new Set(m.clips) : null)).catch(() => null);
  return manifest;
}
