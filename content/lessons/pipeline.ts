// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A pipeline stage pill with a status mark: ok | fail | run | wait
const stage = (x, y, w, t, sub, del, st = 'ok') => {
  const col = st === 'fail' ? '#e5383b' : st === 'ok' ? '#12a150' : 'var(--c)';
  const mark = st === 'ok' ? '✓' : st === 'fail' ? '✕' : st === 'run' ? '●' : '…';
  return `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="58" rx="12" fill="var(--card)" stroke="${col}" stroke-width="2.5"/><circle cx="${x + 24}" cy="${y + 29}" r="12" fill="${col}"/><text x="${x + 24}" y="${y + 34}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:13px">${mark}</text><text class="h" x="${x + 44}" y="${y + 26}">${t}</text><text class="s" x="${x + 44}" y="${y + 44}">${sub}</text></g>`;
};

export const pipeline: Lesson = {
  id: 'pipeline', t: 'How a CI/CD Pipeline Works', min: 9, lvl: 'Beginner',
  will: ['See how a git push triggers a pipeline', 'Follow build and test stages', 'Understand why a failing test stops everything', 'Package a versioned artifact', 'Deploy through staging to production'],
  scenes: [
    {
      tag: 'SETUP', n: 'Trigger', t: 'A git push starts everything',
      stats: [['Event', 'push → main'], ['Commit', 'a1f9c2e'], ['Runner', 'ubuntu-24.04'], ['Queue', '3 s']],
      say: 'Continuous integration means every change is built and tested automatically. You push a commit to GitHub. GitHub sends an event to the CI system, here GitHub Actions. It picks up a fresh runner, a clean virtual machine, and starts the pipeline you defined in a YAML file in your repo.',
      key: 'The pipeline is <b>code in your repo</b>. Every push runs it on a <b>clean machine</b>, so results are repeatable.',
      cmd: '# .github/workflows/ci.yml\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest',
      svg: () =>
        node(20, 150, 130, 70, 'Developer', 'git push', 0.1) + wire('M150 185 L250 185', 0.4) + node(250, 150, 140, 70, 'GitHub', 'repo · main', 0.6, 'var(--cz)') +
        wire('M390 185 L490 185', 1) + txt(440, 172, 'event', 'm', 1) + node(490, 140, 200, 90, 'CI runner', 'fresh VM · ci.yml', 1.2, 'var(--cz)') +
        dot('M150 185 L250 185', 1, 'var(--c)', 0.5) + dot('M390 185 L490 185', 1, 'var(--c)', 1.1) +
        term(160, 270, 400, ['$ git push origin main', '→ workflow "CI" queued'], 1.8),
    },
    {
      tag: 'BUILD', n: 'Build', t: 'Build the code',
      stats: [['Step', '3 of 4'], ['Cache', 'hit'], ['Time', '48 s'], ['Image', '142 MB']],
      say: 'The first job is the build. The runner checks out your code, installs dependencies, restoring them from a cache when it can, compiles the app and builds a Docker image. If any step fails, the pipeline stops right there and tells you which step broke.',
      key: 'Steps run <b>in order</b>. Caching dependencies turns a 5-minute build into under a minute.',
      cmd: '- uses: actions/checkout@v4\n- run: npm ci\n- run: npm run build\n- run: docker build -t app:${{ github.sha }} .',
      svg: () =>
        stage(30, 80, 300, 'Checkout', 'actions/checkout · 2 s', 0.2) + stage(390, 80, 300, 'Install deps', 'npm ci · cache hit · 9 s', 0.7) +
        stage(30, 180, 300, 'Compile', 'npm run build · 21 s', 1.2) + stage(390, 180, 300, 'Docker build', 'app:a1f9c2e · 16 s', 1.7, 'run') +
        wire('M330 109 L390 109', 0.6) + wire('M540 138 Q540 160 180 160 L180 180', 1.1) + wire('M330 209 L390 209', 1.6) +
        `<g class="pop" ${d(2.2)}><rect x="30" y="290" width="660" height="14" rx="7" fill="var(--zone)"/><rect class="grow" style="animation-delay:2.3s" x="30" y="290" width="560" height="14" rx="7" fill="var(--c)"/></g>` + txt(360, 330, 'build 85% · 48 s', 's', 2.4),
    },
    {
      tag: 'TEST', n: 'Test', t: 'Tests guard the gate',
      stats: [['Tests', '412'], ['Failed', '1'], ['Coverage', '81%'], ['Status', 'blocked']],
      say: 'Next, tests run, often in parallel to save time: linting for style, unit tests for small pieces, integration tests for parts working together. Here one integration test fails. The pipeline goes red and nothing gets deployed. The developer sees exactly which test broke, fixes it and pushes again.',
      key: '<b>A red pipeline is a feature, not a bug.</b> It stops broken code before users ever see it.',
      cmd: '$ npm test\n  ✓ 411 passed\n  ✕ cart › applies discount  expected 90, got 100',
      svg: () =>
        node(20, 160, 120, 60, 'Build ✓', 'image ready', 0.1, 'var(--card)', '#12a150') +
        wire('M140 190 L230 90', 0.4) + wire('M140 190 L230 190', 0.4) + wire('M140 190 L230 290', 0.4) +
        stage(230, 60, 240, 'Lint', 'eslint · 0 issues', 0.6) + stage(230, 160, 240, 'Unit tests', '388 passed', 0.8) + stage(230, 260, 240, 'Integration', '23 passed · 1 failed', 1.4, 'fail') +
        wire('M470 190 L540 190', 1.8, 'var(--line)') + `<g class="pop" ${d(2)}><rect x="540" y="150" width="150" height="80" rx="12" fill="var(--card)" stroke="var(--line)" stroke-width="2" stroke-dasharray="6 4"/><text class="h" x="615" y="186" text-anchor="middle" style="fill:var(--mute)">Deploy</text><text class="s" x="615" y="206" text-anchor="middle">blocked</text></g>` + cross(615, 190, 2.4),
    },
    {
      tag: 'PACKAGE', n: 'Artifact', t: 'Package one versioned artifact',
      stats: [['Tag', 'app:a1f9c2e'], ['Registry', 'ghcr.io'], ['Signed', 'yes'], ['Rebuilt later', 'never']],
      say: 'Once everything is green, the pipeline pushes the Docker image to a registry, tagged with the commit hash. This is the artifact. Every later stage deploys this exact image. You never rebuild for production, so what you tested is exactly what you ship.',
      key: '<b>Build once, deploy many times.</b> Tag artifacts with the commit hash so you always know what is running.',
      cmd: '$ docker push ghcr.io/team/app:a1f9c2e',
      svg: () =>
        stage(30, 150, 200, 'All checks', '412 tests · lint', 0.1) + wire('M230 179 L310 179', 0.5) +
        `<g class="pop" ${d(0.7)}><rect x="310" y="120" width="140" height="118" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><rect x="330" y="140" width="100" height="18" rx="4" fill="var(--c)" opacity=".85"/><rect x="330" y="164" width="100" height="18" rx="4" fill="var(--c)" opacity=".6"/><rect x="330" y="188" width="100" height="18" rx="4" fill="var(--c)" opacity=".4"/><text class="m" x="380" y="226" text-anchor="middle">app:a1f9c2e</text></g>` +
        wire('M450 179 L520 179', 1.2) + node(520, 140, 170, 78, 'Registry', 'ghcr.io/team/app', 1.4, 'var(--cz)') + dot('M450 179 L520 179', 1, 'var(--c)', 1.3) +
        txt(360, 290, 'The same image goes to staging and production', 'h', 2),
    },
    {
      tag: 'DEPLOY', n: 'Deploy', t: 'Staging, approval, production',
      stats: [['Staging', 'live'], ['Smoke tests', 'passed'], ['Approver', 'team lead'], ['Prod', 'rolling']],
      say: 'Continuous delivery takes the artifact through environments. It deploys to staging automatically and runs quick smoke tests. Then a person approves, or with continuous deployment, it goes straight on. Production is updated gradually, a few servers at a time, so problems are caught early.',
      key: '<b>Delivery</b> = always ready to release with one click. <b>Deployment</b> = every green build goes live automatically.',
      cmd: 'deploy-prod:\n  needs: deploy-staging\n  environment: production   # requires approval',
      svg: () =>
        node(20, 160, 130, 60, 'Registry', 'app:a1f9c2e', 0.1) + wire('M150 190 L210 190', 0.4) +
        stage(210, 161, 170, 'Staging', 'smoke tests ✓', 0.6) + wire('M380 190 L430 190', 1) +
        `<g class="pop" ${d(1.2)}><path d="M470 150 L510 190 L470 230 L430 190 Z" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text x="470" y="195" text-anchor="middle" style="font-weight:700;fill:var(--c)">OK?</text></g>` + txt(470, 255, 'approval', 's', 1.3) +
        wire('M510 190 L560 190', 1.8) + zone(560, 90, 140, 200, 'PRODUCTION', 2) +
        [0, 1, 2, 3].map((i) => `<g class="pop" ${d(2.3 + i * 0.35)}><rect x="580" y="${120 + i * 40}" width="100" height="30" rx="7" fill="${i < 3 ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)"/><text x="630" y="${140 + i * 40}" text-anchor="middle" style="font-size:12px;font-weight:600;fill:${i < 3 ? '#fff' : 'var(--mute)'}">server ${i + 1}</text></g>`).join('') +
        dot('M150 190 L210 190 L380 190 L430 190 L510 190 L560 190', 3, 'var(--c)', 2, 6),
    },
    {
      tag: 'FEEDBACK', n: 'Feedback', t: 'Measure, and roll back fast',
      stats: [['Deploys/day', '12'], ['Lead time', '38 min'], ['Failure rate', '3%'], ['Restore', '4 min']],
      say: 'After release, monitoring watches error rates and latency. If something looks wrong, you roll back by redeploying the previous image, which takes minutes because it already exists. Teams track four numbers: how often they deploy, how long a change takes to reach users, how often deploys fail, and how fast they recover.',
      key: 'The <b>four DORA metrics</b>: deploy frequency, lead time, change failure rate, time to restore.',
      cmd: '$ kubectl rollout undo deployment/app\ndeployment.apps/app rolled back',
      svg: () => {
        const st = [['Code', 60], ['Build', 180], ['Test', 300], ['Release', 420], ['Monitor', 540], ['Learn', 660]];
        return `<g class="pop" ${d(0.1)}><ellipse cx="360" cy="185" rx="300" ry="115" fill="none" stroke="var(--line)" stroke-width="3"/></g>` +
          st.map(([t], i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; const x = 360 + 300 * Math.cos(a), y = 185 + 115 * Math.sin(a); return node(x - 55, y - 22, 110, 44, t, '', 0.3 + i * 0.2, i === 4 ? 'var(--cz)' : 'var(--card)'); }).join('') +
          `<circle r="8" fill="var(--c)" stroke="#fff" stroke-width="2"><animateMotion path="M360 70 A300 115 0 1 1 359.9 70" dur="6s" repeatCount="indefinite"/></circle>` +
          txt(360, 180, 'Every loop is faster', 'h', 1.6) + txt(360, 202, 'and safer', 's', 1.6);
      },
    },
  ],
};
