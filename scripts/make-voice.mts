// Generates the recorded narration with Google Cloud Text-to-Speech.
//   npm run voice            # only sentences that have no clip yet (or whose text changed)
//   npm run voice -- --dry   # count what would be generated, call nothing
// Auth: GOOGLE_TTS_API_KEY, or a network secret for texttospeech.googleapis.com.
// Output: public/voice/<id>.mp3 (one file per sentence) and public/voice/manifest.json.
import { mkdirSync, existsSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { READY } from '../content/curriculum';
import { sentencesOf, clipId, TTS_VOICE, type Manifest } from '../lib/narration';

const OUT = join(process.cwd(), 'public', 'voice');
const dry = process.argv.includes('--dry');
const prune = process.argv.includes('--prune');
const key = process.env.GOOGLE_TTS_API_KEY;

const all = new Map<string, string>();
for (const { lesson } of READY) for (const s of lesson.scenes!) for (const t of sentencesOf(s.say)) all.set(clipId(t), t.trim());
mkdirSync(OUT, { recursive: true });
const todo = [...all].filter(([id]) => !existsSync(join(OUT, `${id}.mp3`)));
const chars = todo.reduce((a, [, t]) => a + t.length, 0);
console.log(`${all.size} sentences, ${todo.length} to generate (${chars.toLocaleString()} characters), voice ${TTS_VOICE}`);
if (dry) process.exit(0);

async function synth(text: string): Promise<Buffer> {
  const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Goog-Api-Key': key } : {}) },
    body: JSON.stringify({ input: { text }, voice: { languageCode: TTS_VOICE.slice(0, 5), name: TTS_VOICE }, audioConfig: { audioEncoding: 'MP3' } }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return Buffer.from((await res.json()).audioContent, 'base64');
}

let done = 0, failed = 0;
async function worker() {
  for (;;) {
    const item = todo.shift(); if (!item) return;
    const [id, text] = item;
    for (let attempt = 1; ; attempt++) {
      try { writeFileSync(join(OUT, `${id}.mp3`), await synth(text)); done++; break; }
      catch (e) {
        if (attempt >= 4) { failed++; console.error(`failed: ${text.slice(0, 60)}… ${(e as Error).message.slice(0, 200)}`); break; }
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
    if ((done + failed) % 100 === 0) console.log(`${done + failed} / ${done + failed + todo.length}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

if (prune) for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !all.has(f.slice(0, -4))) unlinkSync(join(OUT, f));
const clips = [...all.keys()].filter((id) => existsSync(join(OUT, `${id}.mp3`))).sort();
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ voice: TTS_VOICE, clips } satisfies Manifest));
console.log(`done: ${done} new, ${failed} failed, ${clips.length} of ${all.size} sentences recorded`);
if (failed) process.exit(1);
