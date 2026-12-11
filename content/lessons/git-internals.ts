// @ts-nocheck
import { d, node, zone, wire, dot, txt, term } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A commit circle with its short hash underneath.
const commit = (x, y, h, del, hot = false) =>
  `<g class="pop" ${d(del)}><circle cx="${x}" cy="${y}" r="22" fill="${hot ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3"/><text class="m" x="${x}" y="${y + 44}" text-anchor="middle">${h}</text></g>`;
// A branch / HEAD label pointing down at a commit.
const label = (x, y, t, del, dark = false) =>
  `<g class="pop" ${d(del)}><rect x="${x - 44}" y="${y}" width="88" height="28" rx="14" fill="${dark ? 'var(--ink)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="1.5"/><text x="${x}" y="${y + 19}" text-anchor="middle" style="font-weight:600;font-size:13px;fill:${dark ? 'var(--bg)' : 'var(--c)'}">${t}</text><line x1="${x}" y1="${y + 28}" x2="${x}" y2="${y + 44}" stroke="var(--c)" stroke-width="2"/></g>`;
const link = (x1, x2, y, del) => `<line class="pop" ${d(del)} x1="${x2 - 22}" y1="${y}" x2="${x1 + 22}" y2="${y}" stroke="var(--c)" stroke-width="3"/>`;

export const gitInternals: Lesson = {
  id: 'git-internals', t: 'How Git Stores Your Work', min: 9, lvl: 'Beginner',
  will: ['Know the three areas: working, staging, repository', 'See a commit as a snapshot with a hash', 'Understand branches as moving pointers', 'Watch a merge join two lines of work', 'Push and pull with a remote'],
  scenes: [
    {
      tag: 'SETUP', n: 'Three areas', t: 'Working, staging, committed',
      stats: [['Modified', '2 files'], ['Staged', '1 file'], ['Commits', '14'], ['Branch', 'main']],
      say: 'Git has three places your work can live. The working directory is the files you are editing. git add copies chosen changes into the staging area, a draft of the next commit. git commit saves that draft permanently in the repository, inside the hidden dot git folder.',
      key: '<b>add = choose what goes in. commit = save it forever.</b> Staging lets you commit part of your changes.',
      cmd: '$ git status\nChanges to be committed:  modified: app.py\nChanges not staged:       modified: README.md',
      svg: () =>
        zone(20, 60, 200, 230, 'WORKING DIRECTORY', 0.1) + zone(260, 60, 200, 230, 'STAGING AREA', 0.4) + zone(500, 60, 200, 230, 'REPOSITORY  .git', 0.7) +
        node(40, 100, 160, 44, 'app.py', 'modified', 0.3) + node(40, 156, 160, 44, 'README.md', 'modified', 0.35, 'var(--card)', 'var(--line)') +
        node(280, 100, 160, 44, 'app.py', 'staged', 1.4, 'var(--cz)') +
        node(520, 100, 160, 44, 'a1f9c2e', 'commit', 2.4, 'var(--cz)') + node(520, 156, 160, 44, '7b3d0a1', 'earlier commit', 0.9, 'var(--card)', 'var(--line)') +
        wire('M200 122 L280 122', 1.1) + txt(240, 112, 'add', 'm', 1.1) + wire('M440 122 L520 122', 2.1) + txt(480, 112, 'commit', 'm', 2.1) +
        dot('M200 122 L280 122', 1, 'var(--c)', 1.2, 6) + dot('M440 122 L520 122', 1, 'var(--c)', 2.2, 6) +
        term(150, 310, 420, ['$ git add app.py && git commit -m "Fix cart"'], 2.8),
    },
    {
      tag: 'OBJECTS', n: 'Snapshots', t: 'A commit is a snapshot with a fingerprint',
      stats: [['Commit', 'a1f9c2e'], ['Tree', '4e07b19'], ['Blobs', '3'], ['Hash', 'SHA-1']],
      say: 'Git does not store a list of changes. Each commit points to a tree, a snapshot of every folder, and the tree points to blobs, the file contents. Everything is named by a hash of its content. Change one letter and the hash changes, so history cannot be quietly altered. Unchanged files are reused, not copied.',
      key: 'Git stores <b>snapshots, named by content hash</b>. Same content = same hash = stored once.',
      cmd: '$ git cat-file -p HEAD\ntree 4e07b19…\nparent 7b3d0a1…\nauthor Sourabh …',
      svg: () =>
        node(250, 20, 220, 64, 'commit a1f9c2e', 'author · message · parent', 0.1, 'var(--cz)') + wire('M360 84 L360 130', 0.5) +
        node(270, 130, 180, 56, 'tree 4e07b19', 'snapshot of /', 0.7) +
        wire('M360 186 L140 250', 1.1) + wire('M360 186 L360 250', 1.1) + wire('M360 186 L580 250', 1.1) +
        node(60, 250, 160, 56, 'blob 9c1e…', 'app.py', 1.3) + node(280, 250, 160, 56, 'blob 2f4a…', 'README.md', 1.45, 'var(--card)', 'var(--line)') + node(500, 250, 160, 56, 'tree 81d0…', 'src/', 1.6, 'var(--card)', 'var(--line)') +
        txt(360, 345, 'Unchanged files keep the same hash and are shared between commits', 's', 2.2),
    },
    {
      tag: 'HISTORY', n: 'History', t: 'Commits form a chain',
      stats: [['HEAD', 'main'], ['main →', 'c4'], ['Parents', '1 each'], ['Log', '4 commits']],
      say: 'Every commit records its parent, the commit before it. That makes history a chain you can walk backwards. A branch like main is just a name pointing at the newest commit. HEAD points at the branch you are on. When you commit, the branch name moves forward to the new commit.',
      key: 'A branch is <b>a pointer to one commit</b>. HEAD is <b>a pointer to your current branch</b>.',
      cmd: '$ git log --oneline\nc4 Add checkout\nc3 Fix cart\nc2 Add cart\nc1 Initial commit',
      svg: () =>
        [['c1', 0.2], ['c2', 0.5], ['c3', 0.8], ['c4', 1.6]].map(([h, del], i) => commit(120 + i * 160, 220, h, del, i === 3)).join('') +
        [0, 1, 2].map((i) => link(120 + i * 160, 280 + i * 160, 220, 0.6 + i * 0.3)).join('') +
        `<g class="pop" ${d(1)}><g>${label(440, 130, 'main', 0)}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;160 0" keyTimes="0;.5;1" dur="1.6s" begin="1.2s" fill="freeze"/></g></g>` +
        `<g class="pop" ${d(1)}><g>${label(440, 80, 'HEAD', 0, true).replace(/<line[^>]*\/>/, '<line x1="440" y1="108" x2="440" y2="130" stroke="var(--c)" stroke-width="2"/>')}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;160 0" keyTimes="0;.5;1" dur="1.6s" begin="1.2s" fill="freeze"/></g></g>` +
        txt(360, 320, 'Each commit links back to its parent. New commit → main moves forward.', 's', 2.4),
    },
    {
      tag: 'BRANCH', n: 'Branches', t: 'Branching is just a new pointer',
      stats: [['Branches', '2'], ['Cost', '41 bytes'], ['On', 'feature/login'], ['Ahead', '2 commits']],
      say: 'Creating a branch costs almost nothing. Git just writes a new pointer to the current commit. Switch to it, commit, and only that pointer moves. Now main and feature login have split. You can work on the feature without touching main at all.',
      key: '<b>A branch is a 41-byte file.</b> That is why Git encourages one branch per feature.',
      cmd: '$ git switch -c feature/login\n$ git commit -m "Login form"\n$ git commit -m "Login API"',
      svg: () =>
        commit(100, 230, 'c1', 0.1) + commit(240, 230, 'c2', 0.2) + commit(380, 230, 'c3', 0.3) + link(100, 240, 230, 0.15) + link(240, 380, 230, 0.25) +
        label(380, 140, 'main', 0.5) +
        `<path class="pop" ${d(1.2)} d="M398 216 Q450 140 500 130" fill="none" stroke="var(--c)" stroke-width="3"/>` +
        commit(520, 120, 'f1', 1.4, false) + link(520, 640, 120, 1.9) + commit(640, 120, 'f2', 2.2, true) +
        `<g class="pop" ${d(2.4)}><rect x="566" y="40" width="150" height="28" rx="14" fill="var(--cz)" stroke="var(--c)" stroke-width="1.5"/><text x="641" y="59" text-anchor="middle" style="font-weight:600;font-size:13px;fill:var(--c)">feature/login</text><line x1="640" y1="68" x2="640" y2="96" stroke="var(--c)" stroke-width="2"/></g>` +
        txt(360, 340, 'main stays at c3 while the feature moves ahead', 's', 2.8),
    },
    {
      tag: 'MERGE', n: 'Merge', t: 'Merging joins the lines',
      stats: [['Strategy', '3-way merge'], ['Conflicts', '0'], ['New commit', 'm1'], ['Parents', '2']],
      say: 'When the feature is ready, you merge it into main. Git finds the common ancestor, compares both sides, and creates a merge commit with two parents. If both sides changed the same lines, Git stops and asks you to resolve the conflict by hand.',
      key: 'A merge commit has <b>two parents</b>. Conflicts only happen when <b>both sides edit the same lines</b>.',
      cmd: '$ git switch main\n$ git merge feature/login\nMerge made by the \'ort\' strategy.',
      svg: () =>
        commit(80, 250, 'c2', 0.1) + commit(220, 250, 'c3', 0.2) + commit(380, 250, 'c4', 0.3) + link(80, 220, 250, 0.15) + link(220, 380, 250, 0.25) +
        `<path class="pop" ${d(0.4)} d="M238 236 Q280 150 330 140" fill="none" stroke="var(--c)" stroke-width="3"/>` + commit(350, 130, 'f1', 0.5) + link(350, 480, 130, 0.6) + commit(480, 130, 'f2', 0.7) +
        `<path class="pop" ${d(1.4)} d="M500 140 Q560 170 588 230" fill="none" stroke="var(--c)" stroke-width="3" stroke-dasharray="6 4"/>` + `<line class="pop" ${d(1.4)} x1="402" y1="250" x2="578" y2="250" stroke="var(--c)" stroke-width="3" stroke-dasharray="6 4"/>` +
        commit(600, 250, 'm1', 1.8, true) + label(600, 160, 'main', 2.2) +
        txt(220, 330, 'common ancestor: c3', 's', 1) + txt(600, 330, 'merge commit · 2 parents', 's', 2.4),
    },
    {
      tag: 'REMOTE', n: 'Push & pull', t: 'Sharing through a remote',
      stats: [['Remote', 'origin'], ['Host', 'GitHub'], ['Pushed', '3 commits'], ['Behind', '0']],
      say: 'Your repository is complete on your laptop. A remote, usually called origin, is another copy on a server like GitHub. git push sends your new commits there. git pull fetches commits your teammates pushed and merges them into your branch. Everyone has the full history.',
      key: 'Git is <b>distributed</b>: every clone has the full history. push sends commits, pull brings them back.',
      cmd: '$ git push origin main\n$ git pull --rebase origin main',
      svg: () =>
        zone(20, 70, 220, 230, 'YOUR LAPTOP', 0.1) + zone(480, 70, 220, 230, 'TEAMMATE', 0.2) + node(250, 20, 220, 70, 'origin', 'github.com/…/the-ops-lab', 0.4, 'var(--cz)') +
        [0, 1, 2].map((i) => commit(70 + i * 60, 200, 'c' + (i + 2), 0.3 + i * 0.1)).join('') + [0, 1, 2].map((i) => commit(530 + i * 60, 200, 'c' + (i + 2), 0.4 + i * 0.1)).join('') +
        wire('M150 160 L300 90', 0.9) + txt(195, 115, 'push', 'm', 0.9) + wire('M420 90 L570 160', 1.5) + txt(525, 115, 'pull', 'm', 1.5) +
        dot('M150 160 L300 90', 1.2, 'var(--c)', 1, 6) + dot('M420 90 L570 160', 1.2, 'var(--c)', 1.7, 6) +
        term(160, 320, 400, ['$ git push origin main'], 2.2),
    },
  ],
};
