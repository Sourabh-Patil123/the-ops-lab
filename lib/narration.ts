// Shared by the lesson player and scripts/make-voice.mts, so both split and name sentences the same way.
// The recorded narration voices, in menu order; the first one is the default.
// An id is 'kokoro:<voice>' (free, open source, recorded on your own computer) or a Google Cloud voice
// such as 'en-US-Chirp3-HD-Charon'. Its id is also the opslab-voice value when a visitor picks it.
export const RECORDED_VOICES = [
  { id: 'kokoro:af_heart', name: 'Heart', note: 'US English, female' },
  { id: 'kokoro:am_michael', name: 'Michael', note: 'US English, male' },
  { id: 'kokoro:am_fenrir', name: 'Fenrir', note: 'US English, male' },
];

export const sentencesOf = (say: string) => say.match(/[^.!?]+[.!?]+/g) || [say];

/** Content address of one spoken sentence: FNV-1a over voice + text, so edited text gets a new file. */
export function clipId(text: string, voice: string) {
  const s = `${voice}|${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  let h2 = 0x9747b28c;                                   // second pass, different seed: 64 bits in all
  for (let i = s.length - 1; i >= 0; i--) { h2 ^= s.charCodeAt(i); h2 = Math.imul(h2, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/** public/voice/manifest.json: the clip ids recorded for each voice. */
export type Manifest = { clips: Record<string, string[]> };
export type Clips = Record<string, Set<string>>;
let manifest: Promise<Clips | null> | null = null;
/** The recorded clips that exist, by voice id (only voices that have some), or null when there are none. */
export function recordedClips() {
  if (!manifest) manifest = fetch('/voice/manifest.json').then((r) => (r.ok ? r.json() : null)).then((m: Manifest | null) => {
    const out: Clips = {};
    for (const [voice, ids] of Object.entries(m?.clips ?? {})) if (Array.isArray(ids) && ids.length) out[voice] = new Set(ids);
    return Object.keys(out).length ? out : null;
  }).catch(() => null);
  return manifest;
}
