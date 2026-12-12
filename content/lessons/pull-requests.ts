// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const check = (x, y, t, s, del, st = 'ok') => {
  const col = st === 'ok' ? '#12a150' : st === 'fail' ? '#e5383b' : '#e0a100';
  return `<g class="pop" ${d(del)}><circle cx="${x + 14}" cy="${y + 14}" r="12" fill="${col}"/><text x="${x + 14}" y="${y + 19}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:12px">${st === 'ok' ? '✓' : st === 'fail' ? '✕' : '…'}</text><text class="h" x="${x + 36}" y="${y + 13}">${t}</text><text class="s" x="${x + 36}" y="${y + 30}">${s}</text></g>`;
};
const comment = (x, y, who, text, del, col = 'var(--c)') =>
  `<g class="pop" ${d(del)}><circle cx="${x + 16}" cy="${y + 18}" r="14" fill="${col}"/><text x="${x + 16}" y="${y + 23}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:12px">${who[0]}</text><rect x="${x + 40}" y="${y}" width="300" height="38" rx="10" fill="var(--card)" stroke="var(--line)"/><text class="s" x="${x + 52}" y="${y + 24}" style="fill:var(--ink)"><tspan style="font-weight:600">${who}</tspan>  ${text}</text></g>`;

export const pullRequests: Lesson = {
  id: 'pull-requests', t: 'Pull Requests and Code Review', min: 8, lvl: 'Beginner',
  will: ['Open a pull request from a branch', 'Let CI check every PR', 'Give and receive useful review comments', 'Protect main with branch rules', 'Pick a merge strategy', 'Write PRs people enjoy reviewing'],
  scenes: [
    {
      tag: 'SETUP', n: 'Open a PR', t: 'A pull request asks: please merge my branch',
      stats: [['Branch', 'feature/search'], ['Into', 'main'], ['Commits', '3'], ['Files', '5 changed']],
      say: 'You never push straight to main on a team. You push your branch, then open a pull request, or merge request on GitLab. It shows exactly what changed, line by line, and gives everyone a place to discuss it before it goes into main. Nothing merges until the checks and reviewers are happy.',
      key: 'A PR is a <b>proposal plus a conversation</b> about a change, before it reaches <code>main</code>.',
      cmd: '$ git push -u origin feature/search\n$ gh pr create --base main --title "Add product search" --body "Closes #42"',
      svg: () =>
        node(20, 150, 140, 70, 'Your branch', 'feature/search', 0.1) + wire('M160 185 L240 185', 0.4) + txt(200, 172, 'push', 'm', 0.4) +
        `<g class="pop" ${d(0.6)}><rect x="240" y="60" width="300" height="260" rx="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><rect x="240" y="60" width="300" height="48" rx="14" fill="var(--cz)"/><text class="h" x="260" y="90">#57  Add product search</text></g>` +
        `<g class="pop" ${d(0.9)}><text class="s" x="260" y="132">feature/search → main · 3 commits</text>` + ['+ search.py      +84', '+ test_search.py +40', '~ urls.py        +2 −1'].map((t, i) => `<text class="m" x="260" y="${165 + i * 26}" style="fill:${t[0] === '+' ? '#12a150' : '#e0a100'}">${t}</text>`).join('') + `</g>` +
        `<g class="pop" ${d(1.4)}><rect x="260" y="262" width="120" height="36" rx="8" fill="#12a150"/><text x="320" y="285" text-anchor="middle" style="fill:#fff;font-weight:600">Open PR</text></g>` +
        wire('M540 185 L600 185', 1.8) + node(600, 150, 100, 70, 'main', 'waits', 2, 'var(--card)', 'var(--line)'),
    },
    {
      tag: 'CI', n: 'Checks', t: 'CI runs on every pull request',
      stats: [['Checks', '4'], ['Passed', '3'], ['Running', '1'], ['Merge', 'blocked until green']],
      say: 'As soon as the PR opens, the CI pipeline runs on it: linting, tests, a build, maybe a security scan. The results show right on the PR. Reviewers do not need to wonder whether the code even works, and a red check stops the merge button. Every new push to the branch re runs the checks.',
      key: 'Let machines check <b>style, tests and security</b>, so humans can review <b>design and logic</b>.',
      cmd: 'on:\n  pull_request:\n    branches: [main]',
      svg: () =>
        `<g class="pop"><rect x="60" y="40" width="600" height="300" rx="14" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><text class="h" x="84" y="74">Checks on #57</text></g>` +
        check(84, 100, 'lint', 'ruff · 4 s', 0.4) + check(84, 155, 'unit tests', '124 passed · 38 s', 0.8) + check(84, 210, 'build', 'docker image · 52 s', 1.2) + check(84, 265, 'security scan', 'running…', 1.6, 'run') +
        `<g class="pop" ${d(2)}><rect x="440" y="250" width="190" height="44" rx="10" fill="var(--zone)" stroke="var(--line)"/><text x="535" y="277" text-anchor="middle" style="font-weight:600;fill:var(--mute)">Merge (waiting)</text></g>`,
    },
    {
      tag: 'REVIEW', n: 'Review', t: 'Review is a conversation, not a gate',
      stats: [['Reviewers', '2'], ['Comments', '3'], ['Status', 'changes requested → approved'], ['Turnaround', '< 1 day']],
      say: 'A reviewer reads the diff and leaves comments on specific lines. Good comments explain why and suggest a fix. The author replies, pushes a new commit, and the reviewer approves. Aim to review within a day, keep it kind, and label small style points as nits so the author knows what really matters.',
      key: 'Good review comments are <b>specific, kind and explain why</b>. Mark small things as <b>nit:</b>.',
      cmd: '$ gh pr review 57 --request-changes -b "Please add a test for empty queries"\n$ gh pr review 57 --approve',
      svg: () =>
        comment(40, 40, 'Priya', 'What happens with an empty query?', 0.3, '#0e7490') +
        comment(40, 100, 'You', 'Good catch, returns all. Added a guard.', 0.9) +
        comment(40, 160, 'Priya', 'nit: rename q to query', 1.4, '#0e7490') +
        comment(40, 220, 'You', 'Done in 3f2a1c9', 1.8) +
        `<g class="pop" ${d(2.3)}><rect x="40" y="290" width="340" height="44" rx="10" fill="#12a150"/><text x="210" y="318" text-anchor="middle" style="fill:#fff;font-weight:700">Priya approved these changes</text></g>` +
        node(440, 60, 250, 70, 'Review for', 'logic · design · naming · tests', 0.6, 'var(--cz)') + node(440, 160, 250, 70, 'Leave to CI', 'formatting · lint · build', 1.1),
    },
    {
      tag: 'PROTECT', n: 'Branch rules', t: 'Branch protection keeps main safe',
      stats: [['Direct push', 'blocked'], ['Reviews', '1 required'], ['Checks', 'must pass'], ['Force push', 'blocked']],
      say: 'Branch protection rules turn good habits into hard rules. On main you can require at least one approval, require all checks to pass, require the branch to be up to date, and block force pushes and direct pushes entirely. Then nobody, not even an admin in a hurry, can sneak broken code into main.',
      key: 'Protect <code>main</code>: <b>required reviews + required checks + no direct or force pushes</b>.',
      cmd: 'Settings → Branches → Add rule: main\n☑ Require a pull request before merging (1 approval)\n☑ Require status checks to pass\n☑ Do not allow force pushes',
      svg: () =>
        `<g class="pop"><path d="M360 40 L520 90 L520 200 Q520 300 360 350 Q200 300 200 200 L200 90 Z" fill="var(--cz)" stroke="var(--c)" stroke-width="3"/><text class="h" x="360" y="190" text-anchor="middle" style="font-size:22px">main</text><text class="s" x="360" y="214" text-anchor="middle">protected</text></g>` +
        [['1 approval required', 0.5], ['all checks green', 0.8], ['up to date with main', 1.1]].map(([t, del], i) => check(540, 80 + i * 60, t, '', del)).join('') +
        node(20, 100, 150, 56, 'git push main', 'direct', 1.5, 'var(--card)', '#e5383b') + cross(190, 128, 1.8) + node(20, 210, 150, 56, 'push --force', '', 1.9, 'var(--card)', '#e5383b') + cross(190, 238, 2.1),
    },
    {
      tag: 'MERGE', n: 'Strategies', t: 'Three ways to merge a PR',
      stats: [['Merge commit', 'all commits + merge'], ['Squash', '1 commit'], ['Rebase', 'commits, no merge'], ['Most teams', 'squash']],
      say: 'GitHub offers three buttons. Create a merge commit keeps every commit plus a merge commit. Squash and merge combines the whole PR into one tidy commit on main, which is what many teams choose. Rebase and merge replays each commit onto main without a merge commit. Pick one for the repo and stick with it.',
      key: '<b>Squash</b> = one clean commit per PR on main. Easy to read, easy to revert.',
      cmd: '$ gh pr merge 57 --squash --delete-branch\n✓ Squashed and merged pull request #57',
      svg: () =>
        [['Merge commit', ['f1', 'f2', 'f3', 'M']], ['Squash', ['S']], ['Rebase', ["f1′", "f2′", "f3′"]]].map(([t, cs], i) =>
          `<g class="pop" ${d(0.2 + i * 0.6)}><text class="h" x="40" y="${86 + i * 110}">${t}</text><line x1="200" y1="${80 + i * 110}" x2="${230 + cs.length * 80}" y2="${80 + i * 110}" stroke="var(--line)" stroke-width="3"/>${cs.map((c, j) => `<circle cx="${240 + j * 80}" cy="${80 + i * 110}" r="20" fill="${j === cs.length - 1 ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3"/><text class="m" x="${240 + j * 80}" y="${120 + i * 110}" text-anchor="middle">${c}</text>`).join('')}</g>`).join('') +
        txt(340, 196, '← most teams', 'h', 2, 'start'),
    },
    {
      tag: 'HABITS', n: 'Good PRs', t: 'Small PRs get merged, big PRs get stuck',
      stats: [['Ideal size', '< 300 lines'], ['Review time', '~20 min'], ['Description', 'what + why + how to test'], ['Branch life', '< 2 days']],
      say: 'Small pull requests are reviewed faster and more carefully. A three thousand line PR gets a quick looks good, a hundred line PR gets real feedback. Write a description that says what changed, why, and how to test it, and link the issue. Merge often, keep branches short lived, and use feature flags to hide unfinished work.',
      key: 'Keep PRs <b>small, described and short-lived</b>. Big changes go in behind feature flags, piece by piece.',
      cmd: '## What\nAdd product search API\n## Why\nCloses #42, users can\'t find items\n## How to test\ncurl "/api/search?q=shoe"',
      svg: () =>
        [['40 lines', 0.15, '12 min · 4 useful comments'], ['300 lines', 0.45, '40 min · 6 comments'], ['3,000 lines', 1, '3 days · "LGTM 👍"']].map(([t, f, s], i) => `<g class="pop" ${d(0.3 + i * 0.5)}><text class="h" x="40" y="${86 + i * 90}">${t}</text><rect x="170" y="${66 + i * 90}" width="400" height="30" rx="8" fill="var(--zone)"/><rect class="grow" style="animation-delay:${0.4 + i * 0.5}s" x="170" y="${66 + i * 90}" width="${400 * f}" height="30" rx="8" fill="${i === 2 ? '#e5383b' : 'var(--c)'}"/><text class="s" x="170" y="${118 + i * 90}">${s}</text></g>`).join('') +
        txt(360, 350, 'Review quality drops as size grows', 'h', 2),
    },
  ],
};
