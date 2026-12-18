"""Records narration clips with Kokoro, a free open-source voice (Apache-2.0) that runs on your own computer.

Called by scripts/make-voice.mts for each 'kokoro:<voice>' in RECORDED_VOICES (lib/narration.ts).
Reads JSON lines {"id": ..., "text": ...} on stdin and writes <out>/<id>.mp3 for each one.

One-time setup (about 350 MB):
  pip install kokoro-onnx==0.6.1 soundfile
  download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  into scripts/kokoro/ (git-ignored), or point KOKORO_DIR at their folder.
Needs ffmpeg on the PATH for the mp3 encoding.
"""
import json, os, re, subprocess, sys, time
from kokoro_onnx import Kokoro

# Words the voice would otherwise say as one word ("AWS" as "awes") or drop a letter of.
# Only the audio changes: clip names still come from the lesson text.
SAY = {
    'CI/CD': 'C I C D', 'EC2': 'E C 2', 'IPv4': 'I P v 4', 'IPv6': 'I P v 6', 'AAAA': 'quad A',
    'SonarQube': 'Sonar Cube', 'PuTTY': 'putty', 'NACLs': 'knackles',
    'CPUs': 'C P Us', 'GPUs': 'G P Us', 'IDs': 'I Ds', 'PIDs': 'P I Ds', 'SLOs': 'S L Os',
    **{w: ' '.join(w) for w in 'AWS IAM EBS EKS ECS ECR CI CLI UID PID OIDC AZ AMI IRSA ACM ACL SLI SLO OTLP'.split()},
}
WORDS = re.compile(r'(?<![\w/])(' + '|'.join(re.escape(w) for w in sorted(SAY, key=len, reverse=True)) + r')(?![\w/])')
spoken = lambda text: WORDS.sub(lambda m: SAY[m.group(1)], text)

voice, out = sys.argv[1], sys.argv[2]
model_dir = os.environ.get('KOKORO_DIR', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kokoro'))
kokoro = Kokoro(os.path.join(model_dir, 'kokoro-v1.0.onnx'), os.path.join(model_dir, 'voices-v1.0.bin'))
lang = 'en-gb' if voice[:1] == 'b' else 'en-us'

items = [json.loads(line) for line in sys.stdin if line.strip()]
start = time.time()
for n, item in enumerate(items, 1):
    path = os.path.join(out, item['id'] + '.mp3')
    if os.path.exists(path):
        continue
    samples, rate = kokoro.create(spoken(item['text']), voice=voice, speed=1.0, lang=lang)
    pcm = (samples.clip(-1, 1) * 32767).astype('<i2').tobytes()
    tmp = path + '.part'
    # 24 kHz mono speech: 48 kbit/s mp3 sounds clean and keeps a sentence around 30 KB
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '48k', '-f', 'mp3', tmp], input=pcm, check=True)
    os.replace(tmp, path)
    if n % 50 == 0:
        print(f'{n} / {len(items)}  ({time.time() - start:.0f}s)', flush=True)
