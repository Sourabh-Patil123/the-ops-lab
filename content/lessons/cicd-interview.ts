// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');
const steps = (items, del = 0.3) => items.map(([t, s], i) =>
  `<g class="pop" ${d(del + i * 0.3)}><circle cx="60" cy="${102 + i * 48}" r="16" fill="var(--c)"/><text x="60" y="${107 + i * 48}" text-anchor="middle" style="fill:#fff;font-weight:700">${i + 1}</text><text class="h" x="92" y="${107 + i * 48}">${t}</text><text class="s" x="330" y="${107 + i * 48}">${s}</text></g>`).join('');

export const cicdInterview: Lesson = {
  id: 'cicd-interview', t: 'CI/CD Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Define CI, continuous delivery and deployment', 'Design a pipeline end to end', 'Handle a flaky test properly', 'Deploy database changes safely', 'Keep secrets safe in pipelines', 'Know which metrics show a healthy pipeline'],
  scenes: [
    {
      tag: 'Q1', n: 'CI vs CD vs CD', t: 'Continuous integration vs delivery vs deployment?',
      stats: [['CI', 'merge + test often'], ['Delivery', 'always releasable'], ['Deployment', 'auto to prod'], ['Difference', 'the manual approval']],
      say: 'Continuous integration means everyone merges small changes into main often, at least daily, and every change is automatically built and tested. Continuous delivery goes further: every change that passes is packaged and could be released at the push of a button. Continuous deployment removes that button, so every green change goes to production automatically.',
      key: '<b>CI</b> = merge and test often. <b>Delivery</b> = releasable anytime, one click. <b>Deployment</b> = no click at all.',
      cmd: 'commit → build → test → package → staging → [approve?] → production\n                     CI ─────────┘   delivery ─────┘  deployment: no approval',
      svg: () => q(1, 'Continuous integration vs delivery vs deployment?') +
        ['commit', 'build', 'test', 'package', 'staging', 'prod'].map((t, i) => node(25 + i * 115, 110, 100, 50, t, '', 0.3 + i * 0.12, i === 5 ? 'var(--cz)' : 'var(--card)')).join('') +
        [['Continuous integration', 0, 3], ['Continuous delivery', 0, 5], ['Continuous deployment', 0, 6]].map(([t, a, b], i) => `<g class="pop" ${d(1.2 + i * 0.4)}><rect x="${25 + a * 115}" y="${190 + i * 50}" width="${b * 115 - 15}" height="36" rx="18" fill="${['var(--zone)', 'var(--cz)', 'var(--c)'][i]}" stroke="var(--c)"/><text x="${25 + a * 115 + 18}" y="${213 + i * 50}" style="font-weight:600;fill:${i === 2 ? '#fff' : 'var(--ink)'}">${t}${i === 1 ? '  (manual approve)' : ''}</text></g>`).join(''),
    },
    {
      tag: 'Q2', n: 'Design a pipeline', t: 'Design a CI/CD pipeline for a web service.',
      stats: [['Fast feedback', '< 10 min'], ['Artifact', 'built once'], ['Gates', 'tests, scan, approval'], ['Rollback', 'one step']],
      say: 'Structure your answer as stages. On every pull request: lint, unit tests and a build, in under ten minutes. On merge to main: build the image once, tag it with the commit hash, scan it and push it. Deploy that exact image to staging, run smoke and integration tests, then promote to production with a canary or rolling update, watching metrics, with a one step rollback.',
      key: 'Say the stages: <b>PR checks → build once → scan → staging + tests → progressive prod → monitor + rollback</b>.',
      cmd: 'PR:     lint · unit · build             (< 10 min)\nmain:   image:sha · scan · push\ndeploy: staging → smoke tests → canary 5% → 100%',
      svg: () => q(2, 'Design a CI/CD pipeline for a web service.') +
        steps([['PR checks', 'lint · unit tests · build, under 10 min'], ['Build once', 'image tagged with the commit SHA'], ['Scan + push', 'Trivy · sign · registry'], ['Staging', 'deploy same image · smoke tests'], ['Production', 'canary or rolling · watch metrics'], ['Rollback', 'previous image in one step']]),
    },
    {
      tag: 'Q3', n: 'Flaky tests', t: 'A test fails randomly. What do you do?',
      stats: [['Rerun until green', 'bad habit'], ['Quarantine', 'yes, with ticket'], ['Usual causes', 'time, order, network'], ['Goal', 'trust the pipeline']],
      say: 'A flaky test is worse than no test, because people learn to ignore red builds. Do not just keep rerunning it. Reproduce it by running it many times. Common causes are timing and sleeps, tests that depend on order or shared data, real network calls, and time zones or dates. Quarantine it with a ticket so it does not block others, then fix the root cause quickly.',
      key: 'Flaky tests destroy trust. <b>Reproduce, quarantine with a ticket, fix the cause</b>, never just retry forever.',
      cmd: '$ for i in $(seq 50); do npm test -- cart.spec || echo "fail $i"; done\nfail 7\nfail 31',
      svg: () => q(3, 'A test fails randomly. What do you do?') + two('DON\'T', ['click "re-run" until green', 'add sleep(5)', 'delete it silently', 'ignore red builds'], 'DO', ['reproduce: run it 50×', 'check timing, order, network', 'quarantine + ticket', 'fix the root cause']),
    },
    {
      tag: 'Q4', n: 'DB migrations', t: 'How do you deploy database schema changes safely?',
      stats: [['Pattern', 'expand / contract'], ['Rule', 'backward compatible'], ['Tool', 'Flyway · Liquibase · Alembic'], ['Never', 'rename in one step']],
      say: 'During a rolling deploy, old and new code run against the same database, so every migration must work with both. Use expand and contract. First expand: add the new column, keeping the old one. Deploy code that writes both and reads the new one. Backfill old rows. Only later, once nothing uses it, contract by dropping the old column. Run migrations as a separate, versioned step.',
      key: '<b>Expand → migrate code → backfill → contract</b>. Each step must work with both old and new code.',
      cmd: '1. ALTER TABLE users ADD COLUMN full_name text;    -- expand\n2. deploy code writing name + full_name\n3. UPDATE users SET full_name = name WHERE full_name IS NULL;\n4. later: ALTER TABLE users DROP COLUMN name;       -- contract',
      svg: () => q(4, 'How do you deploy database schema changes safely?') +
        [['Expand', 'add full_name'], ['Code v2', 'writes both'], ['Backfill', 'copy old rows'], ['Contract', 'drop name']].map(([t, s], i) => node(25 + i * 172, 140, 152, 80, t, s, 0.3 + i * 0.4, i === 3 ? 'var(--cz)' : 'var(--card)') + (i ? wire(`M${25 + i * 172 - 20} 180 L${25 + i * 172} 180`, 0.2 + i * 0.4) : '')).join('') +
        txt(360, 280, 'old and new code keep working at every step', 'h', 2),
    },
    {
      tag: 'Q5', n: 'Pipeline secrets', t: 'How do you handle secrets in CI/CD?',
      stats: [['Store', 'CI secrets / vault'], ['Cloud auth', 'OIDC'], ['Logs', 'masked'], ['PRs from forks', 'no secrets']],
      say: 'Never put secrets in the repository or in plain pipeline files. Store them in the CI system\'s encrypted secrets or a vault, scoped to the environment that needs them. For cloud access use OIDC to get short lived credentials instead of stored keys. Make sure they are masked in logs, and do not expose secrets to pull requests from forks, which anyone can open.',
      key: '<b>Encrypted CI secrets or a vault, OIDC for clouds, least privilege, masked logs, no secrets for fork PRs.</b>',
      cmd: 'environment: production   # secrets only available to approved prod jobs\npermissions:\n  id-token: write          # OIDC\n  contents: read',
      svg: () => q(5, 'How do you handle secrets in CI/CD?') + steps([['Encrypted store', 'CI secrets, Vault, cloud secret manager'], ['OIDC for clouds', 'short-lived credentials, no stored keys'], ['Least privilege', 'scoped per environment and job'], ['Masked logs', 'never echo a secret'], ['Fork PRs', 'run without secrets'], ['Rotate', 'regularly and after any leak']]),
    },
    {
      tag: 'Q6', n: 'Metrics', t: 'How do you know your delivery process is healthy?',
      stats: [['Deploy frequency', 'daily+'], ['Lead time', '< 1 day'], ['Change fail rate', '< 15%'], ['Time to restore', '< 1 hour']],
      say: 'Use the four DORA metrics. Deployment frequency: how often you ship to production. Lead time for changes: how long from commit to running in production. Change failure rate: what share of deployments cause problems. Time to restore service: how fast you recover. Elite teams deploy many times a day with lead times under a day and recover in under an hour.',
      key: 'The <b>DORA four</b>: deploy frequency, lead time, change failure rate, time to restore.',
      cmd: 'Elite (DORA): on demand · < 1 day · ~5% · < 1 hour',
      svg: () => q(6, 'How do you know your delivery process is healthy?') +
        [['Deploy frequency', 'many per day'], ['Lead time', 'under a day'], ['Change failure rate', 'low, ~5%'], ['Time to restore', 'under an hour']].map(([t, s], i) =>
          `<g class="pop" ${d(0.3 + i * 0.3)}><rect x="${30 + (i % 2) * 340}" y="${90 + Math.floor(i / 2) * 130}" width="320" height="110" rx="14" fill="${i % 3 ? 'var(--card)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="2"/><text class="h" x="${190 + (i % 2) * 340}" y="${135 + Math.floor(i / 2) * 130}" text-anchor="middle">${t}</text><text class="s" x="${190 + (i % 2) * 340}" y="${162 + Math.floor(i / 2) * 130}" text-anchor="middle">elite: ${s}</text></g>`).join(''),
    },
  ],
};
