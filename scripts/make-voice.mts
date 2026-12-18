// Generates the recorded narration, one clip per sentence, for every voice in RECORDED_VOICES (lib/narration.ts):
//   'kokoro:<voice>'  Kokoro, free and open source, runs on this computer (setup: scripts/kokoro-voice.py)
//   'en-US-...'       Google Cloud Text-to-Speech; needs GOOGLE_TTS_API_KEY or a network secret for texttospeech.googleapis.com
//   npm run voice                              # only sentences that have no clip yet (or whose text changed)
//   npm run voice -- --dry                     # count what would be generated, call nothing
//   npm run voice -- --voice kokoro:af_heart   # record one voice only
// Output: public/voice/<id>.mp3 (one file per sentence) and public/voice/manifest.json.
import { mkdirSync, existsSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { READY } from '../content/curriculum';
import { sentencesOf, clipId, RECORDED_VOICES, type Manifest } from '../lib/narration';

const OUT = join(process.cwd(), 'public', 'voice');
const dry = process.argv.includes('--dry');
const prune = process.argv.includes('--prune');
const key = process.env.GOOGLE_TTS_API_KEY;

const only = process.argv.includes('--voice') ? process.argv[process.argv.indexOf('--voice') + 1] : null;
const texts = new Set<string>();
for (const { lesson } of READY) for (const s of lesson.scenes!) for (const t of sentencesOf(s.say)) texts.add(t.trim());
mkdirSync(OUT, { recursive: true });

async function synth(voice: string, text: string): Promise<Buffer> {
  const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Goog-Api-Key': key } : {}) },
    body: JSON.stringify({ input: { text }, voice: { languageCode: voice.slice(0, 5), name: voice }, audioConfig: { audioEncoding: 'MP3' } }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return Buffer.from((await res.json()).audioContent, 'base64');
}

let failed = 0;
const has = (id: string) => existsSync(join(OUT, `${id}.mp3`));
for (const { id: voice } of RECORDED_VOICES) {
  if (only && voice !== only) continue;
  const todo = [...texts].map((t) => [clipId(t, voice), t] as [string, string]).filter(([id]) => !has(id));
  const chars = todo.reduce((a, [, t]) => a + t.length, 0);
  console.log(`${voice}: ${texts.size} sentences, ${todo.length} to generate (${chars.toLocaleString()} characters)`);
  if (dry || !todo.length) continue;
  if (voice.startsWith('kokoro:')) {
    // local open-source voice: hand the whole list to the Python recorder, which skips clips that exist
    const input = todo.map(([id, text]) => JSON.stringify({ id, text })).join('\n');
    const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    spawnSync(py, [join(process.cwd(), 'scripts', 'kokoro-voice.py'), voice.slice(7), OUT], { input, stdio: ['pipe', 'inherit', 'inherit'] });
  } else {
    const queue = [...todo];
    const worker = async () => {
      for (let item; (item = queue.shift()); ) {
        const [id, text] = item;
        for (let attempt = 1; attempt <= 4; attempt++) {
          try { writeFileSync(join(OUT, `${id}.mp3`), await synth(voice, text)); break; }
          catch (e) { if (attempt === 4) console.error(`failed: ${text.slice(0, 60)}… ${(e as Error).message.slice(0, 200)}`); else await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt)); }
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
  }
  const missing = todo.filter(([id]) => !has(id)).length;
  failed += missing;
  console.log(`${voice}: ${todo.length - missing} recorded${missing ? `, ${missing} failed` : ''}`);
}
if (dry) process.exit(0);

// the manifest lists every voice's clips, also the voices not recorded in this run
const ids = new Map(RECORDED_VOICES.map(({ id: voice }) => [voice, [...texts].map((t) => clipId(t, voice))]));
if (prune) { const keep = new Set([...ids.values()].flat()); for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f.slice(0, -4))) unlinkSync(join(OUT, f)); }
const clips = Object.fromEntries([...ids].map(([voice, list]) => [voice, list.filter(has).sort()]));
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ clips } satisfies Manifest));
for (const [voice, list] of Object.entries(clips)) console.log(`${voice}: ${list.length} of ${texts.size} sentences recorded`);
if (failed) process.exit(1);
