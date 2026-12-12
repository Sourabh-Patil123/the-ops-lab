// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const sizeBar = (y, label, mb, max, del, col = 'var(--c)') =>
  `<g class="pop" ${d(del)}><text class="h" x="40" y="${y + 22}">${label}</text><rect class="grow" style="animation-delay:${del + 0.1}s" x="230" y="${y}" width="${Math.max(6, (mb / max) * 380)}" height="32" rx="6" fill="${col}"/><text class="m" x="${240 + Math.max(6, (mb / max) * 380)}" y="${y + 22}">${mb} MB</text></g>`;

export const imageSecurity: Lesson = {
  id: 'image-security', t: 'Smaller, Safer Images', min: 9, lvl: 'Intermediate',
  will: ['Pick a slim base image', 'Use multi-stage builds', 'Order layers for the build cache', 'Keep junk out with .dockerignore', 'Run as a non-root user', 'Scan images for known vulnerabilities'],
  scenes: [
    {
      tag: 'SETUP', n: 'Base image', t: 'Your base image sets the size and the risk',
      stats: [['python:3.12', '1,020 MB'], ['-slim', '130 MB'], ['distroless', '55 MB'], ['Fewer packages', 'fewer CVEs']],
      say: 'Every package in your image is something that must be downloaded, stored and patched. The full Python image includes compilers and hundreds of tools you never use at runtime. The slim variant drops most of them. Distroless images go further, with no shell or package manager at all. Smaller images pull faster and have far fewer known vulnerabilities.',
      key: 'Start from <b>-slim</b> or <b>distroless</b>. Every package you do not ship is a vulnerability you do not have.',
      cmd: '$ docker images\npython  3.12           1.02GB\npython  3.12-slim      130MB\ngcr.io/distroless/python3  55MB',
      svg: () => sizeBar(70, 'python:3.12', 1020, 1020, 0.2, '#e5383b') + sizeBar(140, 'python:3.12-slim', 130, 1020, 0.6) + sizeBar(210, 'distroless/python3', 55, 1020, 1) +
        txt(360, 320, 'Same app, about 18× smaller', 'h', 1.6) + txt(360, 345, 'and hundreds fewer packages to patch', 's', 1.7),
    },
    {
      tag: 'MULTI-STAGE', n: 'Multi-stage', t: 'Build in one stage, ship only the result',
      stats: [['Stages', '2'], ['Build stage', 'compilers, deps'], ['Final stage', 'binary only'], ['Go app', '900 MB → 12 MB']],
      say: 'A multi stage Dockerfile uses one big image to build your app, then starts a fresh, tiny image and copies only the finished result into it. Compilers, source code and build caches stay behind in the first stage and never reach production. For a Go app, the final image can be just a dozen megabytes.',
      key: '<code>FROM … AS build</code> then <code>COPY --from=build</code>: ship the <b>output</b>, not the toolchain.',
      cmd: 'FROM golang:1.23 AS build\nRUN go build -o /out/app .\n\nFROM gcr.io/distroless/static\nCOPY --from=build /out/app /app\nENTRYPOINT ["/app"]',
      svg: () =>
        zone(20, 40, 330, 300, 'STAGE 1 · build', 0.1) + ['golang:1.23 (900 MB)', 'source code', 'go modules cache', 'compiler'].map((t, i) => node(40, 75 + i * 58, 290, 46, t, '', 0.3 + i * 0.15, 'var(--card)', 'var(--line)')).join('') +
        node(130, 300, 110, 30, '/out/app', '', 1.1, 'var(--cz)') +
        wire('M240 315 L430 195', 1.4) + txt(375, 372, 'COPY --from=build', 'm', 1.4) +
        zone(400, 40, 300, 300, 'STAGE 2 · final', 1.6) + node(430, 100, 240, 50, 'distroless/static', '2 MB', 1.8) + node(430, 170, 240, 50, '/app', '10 MB binary', 2, 'var(--cz)') + txt(550, 270, 'final image: 12 MB', 'h', 2.3),
    },
    {
      tag: 'CACHE', n: 'Layer order', t: 'Order layers so the cache works for you',
      stats: [['Changed', 'app code'], ['Reused', 'deps layer'], ['Rebuild', '3 s, not 90 s'], ['Rule', 'stable first']],
      say: 'Docker caches each layer, but once one layer changes, every layer after it is rebuilt. If you copy all your code before installing dependencies, every code change reinstalls everything. Copy only the dependency file first, install, and copy the rest of the code last. Now a code change rebuilds just the final small layer.',
      key: 'Put what changes <b>least</b> at the top: base → deps file → install → app code.',
      cmd: 'COPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .          # changes often → last',
      svg: () =>
        zone(20, 30, 330, 320, 'SLOW ORDER', 0.1) + ['FROM python:3.12-slim', 'COPY . .  (code changed)', 'RUN pip install …', 'CMD …'].map((t, i) => node(40, 70 + i * 62, 290, 48, t, i === 0 ? 'cached' : 'rebuilt', 0.3 + i * 0.15, 'var(--card)', i === 0 ? '#12a150' : '#e5383b')).join('') + txt(185, 335, '90 s every change', 'h', 1) +
        zone(370, 30, 330, 320, 'FAST ORDER', 1.2) + ['FROM python:3.12-slim', 'COPY requirements.txt', 'RUN pip install …', 'COPY . .  (code changed)'].map((t, i) => node(390, 70 + i * 62, 290, 48, t, i < 3 ? 'cached' : 'rebuilt', 1.4 + i * 0.15, i < 3 ? 'var(--cz)' : 'var(--card)', i < 3 ? '#12a150' : '#e0a100')).join('') + txt(535, 335, '3 s', 'h', 2.1),
    },
    {
      tag: 'CONTEXT', n: '.dockerignore', t: 'Keep junk and secrets out of the build',
      stats: [['Context before', '480 MB'], ['After', '2 MB'], ['Excluded', '.git, node_modules, .env'], ['Leaked secrets', '0']],
      say: 'When you run docker build, the whole folder is sent to Docker as the build context, and COPY dot dot copies all of it into the image. That can include your git history, local node modules, test data and even dot env files with passwords. A dot docker ignore file excludes them, making builds faster and keeping secrets out of the image.',
      key: '<code>.dockerignore</code> is <b>.gitignore for images</b>. Always exclude <code>.git</code>, <code>.env</code> and local deps.',
      cmd: '# .dockerignore\n.git\nnode_modules\n.env\n*.log\ntests/fixtures/',
      svg: () =>
        [['.git/', '310 MB'], ['node_modules/', '160 MB'], ['.env', 'DB_PASSWORD=…'], ['*.log', '8 MB'], ['src/', '2 MB']].map(([t, s], i) => node(40, 40 + i * 62, 220, 48, t, s, 0.2 + i * 0.15, i === 4 ? 'var(--cz)' : 'var(--card)', i === 2 ? '#e5383b' : i === 4 ? 'var(--c)' : 'var(--line)') + (i < 4 ? cross(282, 64 + i * 62, 1 + i * 0.15) : '')).join('') +
        wire('M260 288 L440 200', 1.7) +
        node(440, 160, 250, 80, 'build context', 'only src/ · 2 MB', 1.9, 'var(--cz)'),
    },
    {
      tag: 'RUNTIME', n: 'Non-root', t: 'Do not run your app as root',
      stats: [['Default user', 'root'], ['Fixed', 'USER app'], ['UID', '10001'], ['Escape risk', 'much lower']],
      say: 'By default the process in a container runs as root. If an attacker breaks into your app and finds a container escape bug, root inside can mean root on the host. Create a normal user in the Dockerfile and switch to it with the USER instruction. Add a read only root filesystem and drop Linux capabilities for even more safety.',
      key: 'Add <code>USER</code> to every Dockerfile. In Kubernetes, enforce <code>runAsNonRoot: true</code>.',
      cmd: 'RUN useradd --uid 10001 --create-home app\nUSER app\n$ docker run --read-only --cap-drop ALL myapp',
      svg: () =>
        zone(20, 40, 330, 300, 'AS ROOT', 0.1) + node(60, 90, 250, 60, 'app · uid 0', 'root', 0.3, 'var(--card)', '#e5383b') + wire('M185 150 L185 220', 0.7, '#e5383b') + node(60, 220, 250, 60, 'host', 'escape = full control', 0.9, 'var(--card)', '#e5383b') +
        zone(370, 40, 330, 300, 'AS USER app', 1.2) + node(410, 90, 250, 60, 'app · uid 10001', 'no privileges', 1.4, 'var(--cz)') + wire('M535 150 L535 220', 1.8) + node(410, 220, 250, 60, 'host', 'escape = powerless user', 2, 'var(--cz)') + cross(535, 190, 2.2),
    },
    {
      tag: 'SCAN', n: 'Scanning', t: 'Scan every image in CI',
      stats: [['Scanner', 'Trivy'], ['Critical', '0'], ['High', '2 → 0'], ['Gate', 'fail on CRITICAL']],
      say: 'Image scanners like Trivy or Grype compare every package in your image against databases of known vulnerabilities. Run one in your CI pipeline and fail the build on critical findings. Usually the fix is simply updating the base image or a dependency. Rebuild regularly, even with no code changes, to pick up security patches.',
      key: 'Scan in CI, <b>fail on critical</b>, and <b>rebuild regularly</b> to pick up base-image patches.',
      cmd: '$ trivy image --severity HIGH,CRITICAL --exit-code 1 ghcr.io/team/app:1.4\nTotal: 2 (HIGH: 2, CRITICAL: 0)',
      svg: () =>
        node(20, 150, 140, 70, 'docker build', '', 0.1) + wire('M160 185 L240 185', 0.4) + node(240, 150, 140, 70, 'trivy scan', '', 0.6, 'var(--cz)') +
        wire('M380 170 L470 100', 1) + wire('M380 200 L470 270', 1) +
        node(470, 70, 230, 60, '0 critical', 'push to registry ✓', 1.3, 'var(--card)', '#12a150') + node(470, 240, 230, 60, 'critical found', 'pipeline fails', 1.5, 'var(--card)', '#e5383b') + cross(680, 270, 1.8) +
        dot('M160 185 L240 185 L380 170 L470 100', 2, 'var(--c)', 2, 6),
    },
  ],
};
