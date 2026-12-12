// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const yml = (x, y, w, lines, hot = [], del = 0) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${24 + lines.length * 21}" rx="10" fill="#0d1222"/>` +
  lines.map((l, i) => `${hot.includes(i) ? `<rect class="pop" ${d(del + 0.4 + hot.indexOf(i) * 0.4)} x="${x + 6}" y="${y + 13 + i * 21}" width="${w - 12}" height="21" rx="4" fill="var(--c)" opacity=".3"/>` : ''}<text class="m" xml:space="preserve" x="${x + 14}" y="${y + 28 + i * 21}" style="white-space:pre;font-size:12.5px;fill:${/^\s*#/.test(l) ? '#8b95b5' : /^\S/.test(l) ? '#7ee2a8' : '#d6e2ff'}">${l}</text>`).join('') + `</g>`;
const job = (x, y, t, s, del, st = 'ok', w = 170) => {
  const col = st === 'ok' ? '#12a150' : st === 'fail' ? '#e5383b' : st === 'skip' ? 'var(--line)' : 'var(--c)';
  return `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="58" rx="12" fill="var(--card)" stroke="${col}" stroke-width="2.5"/><circle cx="${x + 22}" cy="${y + 29}" r="9" fill="${col}"/><text class="h" x="${x + 40}" y="${y + 26}">${t}</text><text class="s" x="${x + 40}" y="${y + 44}">${s}</text></g>`;
};

export const githubActions: Lesson = {
  id: 'github-actions', t: 'GitHub Actions in Practice', min: 10, lvl: 'Beginner',
  will: ['Know workflows, jobs, steps and runners', 'Trigger on push, PR and schedule', 'Run jobs in parallel and in order', 'Test on many versions with a matrix', 'Use secrets and OIDC safely', 'Speed up runs with caching'],
  scenes: [
    {
      tag: 'SETUP', n: 'Building blocks', t: 'Workflows, jobs, steps and runners',
      stats: [['Workflow', '.github/workflows/ci.yml'], ['Jobs', '3'], ['Steps', '~5 each'], ['Runner', 'ubuntu-latest']],
      say: 'A workflow is a YAML file in the dot github slash workflows folder. It is triggered by events and contains jobs. Each job runs on a fresh virtual machine called a runner, and is a list of steps. A step either runs a shell command or uses a ready made action, like checkout or setup node, from the marketplace.',
      key: '<b>Workflow</b> (file) → <b>jobs</b> (each on its own runner) → <b>steps</b> (<code>run:</code> commands or <code>uses:</code> actions).',
      cmd: '$ ls .github/workflows\nci.yml  deploy.yml  nightly.yml',
      svg: () =>
        `<g class="pop"><rect x="20" y="30" width="680" height="320" rx="16" fill="none" stroke="var(--c)" stroke-width="3"/><text class="h" x="40" y="58">workflow: ci.yml</text></g>` +
        ['lint', 'test', 'build'].map((j, i) => zone(40 + i * 220, 80, 200, 250, `JOB  ${j}  ·  runner`, 0.3 + i * 0.3) +
          ['checkout', i === 0 ? 'setup node' : i === 1 ? 'npm ci' : 'docker build', i === 0 ? 'npm run lint' : i === 1 ? 'npm test' : 'docker push'].map((s, k) => node(55 + i * 220, 115 + k * 66, 170, 50, s, k === 0 ? 'uses: actions/checkout' : 'run:', 0.5 + i * 0.3 + k * 0.12, k === 0 ? 'var(--cz)' : 'var(--card)')).join('')).join(''),
    },
    {
      tag: 'TRIGGERS', n: 'Triggers', t: 'What starts a workflow',
      stats: [['push', 'branches: main'], ['pull_request', 'every PR'], ['schedule', 'cron'], ['workflow_dispatch', 'manual button']],
      say: 'The on key decides when a workflow runs. Push runs on new commits, filtered by branch or path. Pull request runs on every PR, which is where most CI happens. Schedule runs on a cron timer, good for nightly jobs. Workflow dispatch adds a Run workflow button for manual runs, optionally with inputs.',
      key: 'Run CI on <b>pull_request</b>, deploy on <b>push to main</b>, maintenance on <b>schedule</b>, one-offs with <b>workflow_dispatch</b>.',
      cmd: 'on:\n  pull_request:\n  push:\n    branches: [main]\n    paths: ["src/**"]\n  schedule:\n    - cron: "0 2 * * *"\n  workflow_dispatch:',
      svg: () =>
        [['push → main', 'deploy'], ['pull_request', 'lint + test'], ['schedule 02:00', 'nightly scan'], ['manual button', 'one-off task']].map(([t, s], i) =>
          node(30, 40 + i * 80, 200, 60, t, '', 0.2 + i * 0.3, 'var(--cz)') + wire(`M230 ${70 + i * 80} L330 190`, 0.4 + i * 0.3) + txt(560, 76 + i * 80, s, 's', 0.6 + i * 0.3)).join('') +
        node(330, 150, 160, 80, 'workflow', 'runs', 1.6) + [0, 1, 2, 3].map((i) => wire(`M490 190 L520 ${70 + i * 80}`, 1.8)).join(''),
    },
    {
      tag: 'FLOW', n: 'needs', t: 'Parallel by default, ordered with needs',
      stats: [['lint, test', 'parallel'], ['build', 'needs both'], ['deploy', 'needs build'], ['Total', '3 min not 6']],
      say: 'Jobs in a workflow run in parallel unless you say otherwise. That makes lint and tests finish fast. Use needs to make a job wait for others: build waits for lint and test, and deploy waits for build. If any job it needs fails, the later jobs are skipped. This turns a list of jobs into a small pipeline graph.',
      key: 'Jobs run <b>in parallel</b>. <code>needs: [lint, test]</code> creates order; a failed need <b>skips</b> the rest.',
      cmd: 'jobs:\n  lint:  { … }\n  test:  { … }\n  build:\n    needs: [lint, test]\n  deploy:\n    needs: build\n    if: github.ref == \'refs/heads/main\'',
      svg: () =>
        job(30, 80, 'lint', '42 s', 0.2) + job(30, 240, 'test', '1 m 50 s', 0.4) + wire('M200 109 L280 170', 0.9) + wire('M200 269 L280 200', 0.9) +
        job(280, 158, 'build', 'needs lint, test', 1.1) + wire('M450 187 L520 187', 1.5) + job(520, 158, 'deploy', 'needs build', 1.7, 'run') +
        txt(115, 200, 'in parallel', 's', 0.6),
    },
    {
      tag: 'MATRIX', n: 'Matrix', t: 'One job, many versions with a matrix',
      stats: [['node', '18 · 20 · 22'], ['os', 'ubuntu · windows'], ['Jobs', '6'], ['fail-fast', 'false']],
      say: 'A matrix runs the same job for every combination of values. List three Node versions and two operating systems and GitHub starts six jobs in parallel. It is the easy way to make sure a library works everywhere it claims to. Turn off fail fast to see every failure, not just the first.',
      key: '<code>strategy.matrix</code> fans one job out into <b>every combination</b>, all in parallel.',
      cmd: 'strategy:\n  fail-fast: false\n  matrix:\n    node: [18, 20, 22]\n    os: [ubuntu-latest, windows-latest]\nruns-on: ${{ matrix.os }}',
      svg: () =>
        node(30, 150, 160, 70, 'job: test', 'matrix', 0.1, 'var(--cz)') +
        ['ubuntu', 'windows'].map((os, r) => [18, 20, 22].map((n, c) => wire(`M190 185 L${230 + c * 160} ${95 + r * 150}`, 0.4) + job(230 + c * 160, 66 + r * 150, `node ${n}`, os, 0.6 + r * 0.3 + c * 0.1, r === 1 && c === 0 ? 'fail' : 'ok', 150)).join('')).join(''),
    },
    {
      tag: 'SECRETS', n: 'Secrets & OIDC', t: 'Secrets, and no long-lived cloud keys',
      stats: [['secrets.X', 'masked in logs'], ['Environments', 'prod needs approval'], ['OIDC', 'short-lived token'], ['Stored keys', '0']],
      say: 'Store tokens in repository or environment secrets and read them with secrets dot name. They are masked in logs. Even better for clouds, use OIDC: GitHub gives the job a short lived identity token, and AWS or Azure exchanges it for temporary credentials limited to that repo and branch. No permanent access keys are stored anywhere.',
      key: 'Prefer <b>OIDC</b> over stored cloud keys: temporary credentials, scoped to the repo and branch.',
      cmd: 'permissions:\n  id-token: write\nsteps:\n- uses: aws-actions/configure-aws-credentials@v4\n  with:\n    role-to-assume: arn:aws:iam::123456789012:role/gh-deploy\n    aws-region: ap-south-1',
      svg: () =>
        node(20, 150, 160, 70, 'GitHub job', 'OIDC token', 0.1, 'var(--cz)') + wire('M180 185 L290 185', 0.5) + txt(235, 172, 'who am I?', 'm', 0.5) +
        node(290, 150, 160, 70, 'AWS IAM', 'trusts repo:main', 0.7) + wire('M450 185 L540 185', 1.1) + txt(495, 172, '1 h creds', 'm', 1.1) +
        node(540, 150, 160, 70, 'deploy', 'S3 · ECS · EKS', 1.3, 'var(--cz)') +
        node(200, 280, 320, 56, 'AWS_SECRET_ACCESS_KEY in repo', 'not needed any more', 1.8, 'var(--card)', '#e5383b') + cross(500, 290, 2),
    },
    {
      tag: 'SPEED', n: 'Caching', t: 'Cache dependencies to cut minutes',
      stats: [['npm ci', '95 s → 12 s'], ['Cache key', 'hash of lockfile'], ['Docker', 'cache-from: gha'], ['Concurrency', 'cancel old runs']],
      say: 'Every runner starts empty, so installing dependencies again each time is slow. Cache them, keyed by a hash of the lock file, so the cache is reused until dependencies change. Most setup actions have a cache option built in. For Docker builds, use the GitHub Actions cache backend. And a concurrency group cancels outdated runs when you push again.',
      key: 'Cache keyed on the <b>lockfile hash</b>; add <code>concurrency</code> to cancel stale runs.',
      cmd: '- uses: actions/setup-node@v4\n  with: { node-version: 22, cache: npm }\nconcurrency:\n  group: ${{ github.workflow }}-${{ github.ref }}\n  cancel-in-progress: true',
      svg: () =>
        `<g class="pop" ${d(0.2)}><text class="h" x="40" y="96">no cache</text><rect class="grow" style="animation-delay:.3s" x="170" y="76" width="480" height="32" rx="6" fill="#e5383b"/><text class="m" x="660" y="98">95 s</text></g>` +
        `<g class="pop" ${d(0.8)}><text class="h" x="40" y="166">cache hit</text><rect class="grow" style="animation-delay:.9s" x="170" y="146" width="60" height="32" rx="6" fill="var(--c)"/><text class="m" x="240" y="168">12 s</text></g>` +
        node(170, 230, 380, 70, 'key: npm-linux-${{ hashFiles(package-lock.json) }}', 'same lockfile → same cache', 1.4, 'var(--cz)'),
    },
  ],
};
