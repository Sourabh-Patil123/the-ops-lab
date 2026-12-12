// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');

export const gitInterview: Lesson = {
  id: 'git-interview', t: 'Git Interview Questions', min: 8, lvl: 'Interview prep',
  will: ['Explain fetch vs pull', 'Explain reset vs revert', 'Argue merge vs rebase', 'Undo the last commit, pushed or not', 'Recover a deleted branch', 'Handle a secret committed by mistake'],
  scenes: [
    {
      tag: 'Q1', n: 'fetch vs pull', t: 'What is the difference between git fetch and git pull?',
      stats: [['fetch', 'download only'], ['pull', 'fetch + merge'], ['Safe', 'fetch'], ['See first', 'git log ..origin/main']],
      say: 'git fetch downloads new commits from the remote and updates remote tracking branches like origin slash main, but it does not touch your own branch or files. git pull is fetch followed by a merge, or a rebase if you configure it. Fetch first when you want to look before you change anything.',
      key: '<b>pull = fetch + merge</b>. fetch is always safe; it never changes your working files.',
      cmd: '$ git fetch origin\n$ git log --oneline main..origin/main   # what is new?\n$ git pull --rebase',
      svg: () => q(1, 'What is the difference between git fetch and git pull?') +
        node(30, 110, 160, 60, 'origin (GitHub)', '', 0.2, 'var(--cz)') + wire('M190 140 L300 140', 0.5) + txt(245, 128, 'fetch', 'm', 0.5) +
        node(300, 110, 160, 60, 'origin/main', 'remote-tracking', 0.7) + wire('M460 140 L560 140', 1.3, 'var(--line)') + txt(510, 128, 'merge', 'm', 1.3) + node(560, 110, 140, 60, 'main', 'your branch', 0.9) +
        `<g class="pop" ${d(1.6)}><rect x="30" y="220" width="430" height="44" rx="22" fill="none" stroke="var(--c)" stroke-width="2.5" stroke-dasharray="6 4"/><text class="h" x="245" y="248" text-anchor="middle">git fetch stops here</text></g>` +
        `<g class="pop" ${d(2)}><rect x="30" y="290" width="670" height="44" rx="22" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="365" y="318" text-anchor="middle">git pull goes all the way</text></g>`,
    },
    {
      tag: 'Q2', n: 'reset vs revert', t: 'git reset vs git revert?',
      stats: [['reset', 'moves branch back'], ['revert', 'adds undo commit'], ['Shared branch', 'revert'], ['--hard', 'destroys changes']],
      say: 'git reset moves your branch pointer back to an earlier commit, effectively removing later commits from the branch. Soft keeps their changes staged, mixed keeps them as unstaged edits, hard throws them away. git revert leaves history alone and adds a new commit that does the opposite. On a shared branch, always revert.',
      key: '<b>reset rewrites history</b> (local only). <b>revert adds history</b> (safe for shared branches).',
      cmd: '$ git reset --soft HEAD~1\n$ git reset --hard origin/main   # careful: discards local work\n$ git revert 7b3d0a1',
      svg: () => q(2, 'git reset vs git revert?') + two('RESET', ['moves the branch pointer', '--soft: keep staged', '--mixed: keep as edits', '--hard: discard changes', 'rewrites history'], 'REVERT', ['adds a new "undo" commit', 'history is kept', 'safe after pushing', 'can revert a merge (-m 1)', 'use on main']),
    },
    {
      tag: 'Q3', n: 'merge vs rebase', t: 'Merge or rebase: which do you prefer?',
      stats: [['Merge', 'non-destructive'], ['Rebase', 'linear'], ['Rule', 'no rebase on shared'], ['Common', 'rebase locally, squash-merge']],
      say: 'A good answer shows you know the trade off, not that one is always right. Merge preserves exactly what happened and is safe on shared branches, at the cost of merge commits. Rebase gives a clean linear history and easier bisecting, but rewrites commits, so only use it on your own branch. Many teams rebase locally to stay current, then squash merge the PR.',
      key: 'Say the trade-off, then the golden rule: <b>never rebase commits others have pulled</b>.',
      cmd: '$ git config --global pull.rebase true\n$ git rebase -i HEAD~3   # tidy your own commits before review',
      svg: () => q(3, 'Merge or rebase: which do you prefer?') + two('MERGE', ['keeps true history', 'safe on shared branches', 'adds merge commits', 'history can look tangled'], 'REBASE', ['clean, linear history', 'easier git bisect / log', 'rewrites commit hashes', 'only on your own branch']),
    },
    {
      tag: 'Q4', n: 'Undo last commit', t: 'How do you undo the last commit?',
      stats: [['Not pushed', 'reset --soft HEAD~1'], ['Pushed', 'revert HEAD'], ['Wrong message', 'commit --amend'], ['Forgot a file', 'add + --amend']],
      say: 'First ask: has it been pushed? If not, git reset dash dash soft HEAD tilde one undoes the commit and keeps the changes staged, so you can fix and recommit. To just fix the message or add a forgotten file, use commit dash dash amend. If it was already pushed to a shared branch, use git revert HEAD instead of rewriting history.',
      key: 'Ask <b>"was it pushed?"</b> first. Not pushed: <code>reset --soft</code> or <code>--amend</code>. Pushed: <code>revert</code>.',
      cmd: '$ git commit --amend -m "Fix typo in search"\n$ git reset --soft HEAD~1\n$ git revert HEAD',
      svg: () => q(4, 'How do you undo the last commit?') +
        node(260, 80, 200, 56, 'Was it pushed?', '', 0.2, 'var(--cz)') + wire('M330 136 L170 190', 0.6) + wire('M390 136 L550 190', 0.6) + txt(225, 160, 'no', 'm', 0.6) + txt(495, 160, 'yes', 'm', 0.6) +
        node(40, 190, 260, 56, 'git reset --soft HEAD~1', 'undo, keep changes', 0.9) + node(40, 260, 260, 56, 'git commit --amend', 'fix message or add a file', 1.2) +
        node(420, 190, 260, 56, 'git revert HEAD', 'safe undo commit', 1.5, 'var(--cz)') + txt(550, 290, 'never force-push a shared branch', 's', 1.8),
    },
    {
      tag: 'Q5', n: 'Recover branch', t: 'You deleted a branch by mistake. Can you get it back?',
      stats: [['Tool', 'git reflog'], ['Kept', '~90 days'], ['Command', 'git branch name <hash>'], ['Remote copy', 'also works']],
      say: 'Usually yes. Deleting a branch only deletes the pointer, the commits are still there for a while. git reflog lists everywhere HEAD has been, with the hash of each commit. Find the last commit of the lost branch and run git branch with the name and that hash to recreate it. If it was pushed, you can also restore it from the remote.',
      key: 'Branches are pointers; <b>commits survive</b>. Find the hash in <code>git reflog</code>, then <code>git branch name &lt;hash&gt;</code>.',
      cmd: '$ git reflog | head\n9c4e2ab HEAD@{2}: commit: Add search filters\n$ git branch feature/search 9c4e2ab',
      svg: () => q(5, 'You deleted a branch by mistake. Can you get it back?') +
        term(40, 90, 380, ['$ git branch -D feature/search', 'Deleted branch (was 9c4e2ab).', '$ git reflog', '9c4e2ab HEAD@{2}: commit: filters', '$ git branch feature/search 9c4e2ab'], 0.3) +
        `<g class="pop" ${d(1.6)}><circle cx="560" cy="200" r="42" fill="var(--c)"/><text x="560" y="205" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:13px">9c4e2ab</text></g>` + `<g class="pop" ${d(2.2)}><rect x="490" y="110" width="140" height="30" rx="15" fill="var(--cz)" stroke="var(--c)"/><text x="560" y="130" text-anchor="middle" style="font-weight:600;font-size:12.5px;fill:var(--c)">feature/search</text><line x1="560" y1="140" x2="560" y2="158" stroke="var(--c)" stroke-width="2"/></g>` +
        txt(560, 280, 'the commit never left', 's', 2.4),
    },
    {
      tag: 'Q6', n: 'Leaked secret', t: 'You committed an API key. What now?',
      stats: [['Step 1', 'rotate the key'], ['Step 2', 'remove from history'], ['Tool', 'git filter-repo'], ['Prevent', 'gitleaks pre-commit']],
      say: 'The most important step comes first: treat the key as stolen and rotate it at the provider right away, because bots scan GitHub within minutes. Then remove it from the code and history with git filter repo or BFG, and force push, coordinating with the team. Finally prevent it next time: keep secrets in environment variables or a secret manager, add them to dot gitignore, and run a scanner like gitleaks in a pre commit hook and in CI.',
      key: '<b>Rotate first, clean history second, prevent third.</b> Deleting it in a new commit is not enough.',
      cmd: '$ git filter-repo --replace-text <(echo "sk_live_51H…==>REMOVED")\n$ git push --force --all\n$ gitleaks detect --source .',
      svg: () => q(6, 'You committed an API key. What now?') +
        [['1', 'Rotate the key now', 'assume it is stolen'], ['2', 'Remove from history', 'filter-repo · BFG · force-push'], ['3', 'Prevent it', '.gitignore · secret manager · gitleaks']].map(([n, t, s], i) =>
          `<g class="pop" ${d(0.3 + i * 0.6)}><circle cx="70" cy="${120 + i * 85}" r="22" fill="${i === 0 ? '#e5383b' : 'var(--c)'}"/><text x="70" y="${126 + i * 85}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:16px">${n}</text><text class="h" x="110" y="${116 + i * 85}">${t}</text><text class="s" x="110" y="${138 + i * 85}">${s}</text></g>`).join('') +
        node(470, 100, 220, 70, 'Not enough:', 'deleting it in a new commit', 2.2, 'var(--card)', '#e5383b') + cross(670, 110, 2.4),
    },
  ],
};
