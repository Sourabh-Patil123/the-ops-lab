// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const C = (x, y, h, del, hot = false, ghost = false) =>
  `<g class="pop" ${d(del)}${ghost ? ' opacity=".35"' : ''}><circle cx="${x}" cy="${y}" r="20" fill="${hot ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3" ${ghost ? 'stroke-dasharray="5 4"' : ''}/><text class="m" x="${x}" y="${y + 40}" text-anchor="middle">${h}</text></g>`;
const L = (x1, y1, x2, y2, del, dash = false) => `<line class="pop" ${d(del)} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--c)" stroke-width="3" ${dash ? 'stroke-dasharray="6 4"' : ''}/>`;
const tag = (x, y, t, del, dark = false) =>
  `<g class="pop" ${d(del)}><rect x="${x - t.length * 4.2 - 14}" y="${y}" width="${t.length * 8.4 + 28}" height="26" rx="13" fill="${dark ? 'var(--ink)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="1.5"/><text x="${x}" y="${y + 18}" text-anchor="middle" style="font-weight:600;font-size:12.5px;fill:${dark ? 'var(--bg)' : 'var(--c)'}">${t}</text></g>`;

export const branching: Lesson = {
  id: 'branching', t: 'Branching, Merging and Rebasing', min: 10, lvl: 'Beginner',
  will: ['Recognise a fast-forward merge', 'Resolve a merge conflict', 'Rebase a branch onto main', 'Choose between merge and rebase', 'Cherry-pick a single fix', 'Undo safely with reset, revert and reflog'],
  scenes: [
    {
      tag: 'SETUP', n: 'Fast-forward', t: 'The simplest merge just moves a pointer',
      stats: [['main', 'c2 → f2'], ['New commit', 'none'], ['Type', 'fast-forward'], ['History', 'straight line']],
      say: 'If main has not moved since you made your branch, merging is trivial. Git simply slides the main pointer forward to the tip of your branch. No new commit is needed and history stays a straight line. This is called a fast forward merge.',
      key: 'If main has no new commits, a merge is a <b>fast-forward</b>: the pointer just moves.',
      cmd: '$ git switch main\n$ git merge feature/search\nUpdating c2..f2\nFast-forward',
      svg: () =>
        C(90, 200, 'c1', 0.1) + L(110, 200, 190, 200, 0.15) + C(210, 200, 'c2', 0.2) + L(230, 200, 330, 200, 0.5) + C(350, 200, 'f1', 0.6) + L(370, 200, 470, 200, 0.7) + C(490, 200, 'f2', 0.8, true) +
        tag(490, 120, 'feature/search', 0.9) +
        `<g class="pop" ${d(0.4)}><g>${tag(210, 250, 'main', 0)}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;280 0" keyTimes="0;.4;1" dur="2.2s" begin="1.4s" fill="freeze"/></g></g>` +
        txt(360, 340, 'main slides forward from c2 to f2', 's', 3),
    },
    {
      tag: 'CONFLICT', n: 'Conflicts', t: 'When both sides change the same line',
      stats: [['File', 'config.yml'], ['Conflicts', '1'], ['Markers', '<<< === >>>'], ['Fix', 'edit, add, commit']],
      say: 'If main and your branch both changed the same lines of a file, Git cannot guess which one is right, so it stops and marks the conflict in the file. Between the arrows you see main\'s version and your version. Edit the file to what it should be, delete the markers, then git add and commit to finish the merge.',
      key: 'Conflicts are normal. <b>Edit → remove markers → git add → git commit</b>. Small, frequent merges mean fewer conflicts.',
      cmd: '$ git merge feature/timeout\nCONFLICT (content): Merge conflict in config.yml\n$ git add config.yml && git commit',
      svg: () =>
        `<g class="pop" ${d(0.2)}><rect x="40" y="40" width="380" height="230" rx="10" fill="#0d1222"/><text class="s" x="56" y="64" style="fill:#8b95b5">config.yml</text>` +
        [['<<<<<<< HEAD', '#ff8a8a'], ['timeout: 30', '#d6e2ff'], ['=======', '#febc2e'], ['timeout: 60', '#d6e2ff'], ['>>>>>>> feature/timeout', '#7ee2a8']].map(([t, c], i) => `<text class="m pop" ${d(0.4 + i * 0.2)} x="56" y="${100 + i * 30}" style="fill:${c}">${t}</text>`).join('') + `</g>` +
        node(470, 60, 220, 56, 'main says 30', 'HEAD side', 1.4, 'var(--card)', '#e5383b') + node(470, 140, 220, 56, 'branch says 60', 'incoming side', 1.6, 'var(--card)', '#12a150') +
        wire('M580 196 L580 230', 2) + node(470, 230, 220, 56, 'you decide: 45', 'edit · add · commit', 2.2, 'var(--cz)'),
    },
    {
      tag: 'REBASE', n: 'Rebase', t: 'Rebase replays your commits on top of main',
      stats: [['Before', 'forked at c2'], ['After', 'on top of c4'], ['New hashes', 'f1′ f2′'], ['History', 'linear']],
      say: 'Rebase takes the commits on your branch and replays them, one by one, on top of the latest main. The result looks as if you started your work today. History becomes one clean line. Because the commits are recreated, they get new hashes, shown here with a little dash.',
      key: 'Rebase <b>rewrites</b> your commits onto a new base: clean, linear history, but new commit hashes.',
      cmd: '$ git switch feature/login\n$ git rebase main\nSuccessfully rebased and updated refs/heads/feature/login.',
      svg: () =>
        C(70, 260, 'c1', 0.1) + L(90, 260, 170, 260, 0.1) + C(190, 260, 'c2', 0.15) + L(210, 260, 290, 260, 0.2) + C(310, 260, 'c3', 0.2) + L(330, 260, 410, 260, 0.25) + C(430, 260, 'c4', 0.3) + tag(430, 320, 'main', 0.35) +
        `<path class="pop" ${d(0.4)} d="M205 245 Q240 160 290 150" fill="none" stroke="var(--c)" stroke-width="3" opacity=".35"/>` + C(310, 150, 'f1', 0.5, false, true) + L(330, 150, 390, 150, 0.55) + C(410, 150, 'f2', 0.6, false, true) +
        `<path class="pop" ${d(1.4)} d="M445 245 Q480 200 520 160" fill="none" stroke="var(--c)" stroke-width="3"/>` + C(540, 150, "f1′", 1.6) + L(560, 150, 610, 150, 1.8) + C(630, 150, "f2′", 2, true) + tag(630, 80, 'feature/login', 2.2) +
        txt(360, 60, 'old commits are left behind (ghosted)', 's', 2.4),
    },
    {
      tag: 'CHOOSE', n: 'Merge or rebase', t: 'Merge or rebase? And the golden rule',
      stats: [['Merge', 'keeps true history'], ['Rebase', 'clean line'], ['Shared branch', 'never rebase'], ['Your own branch', 'rebase freely']],
      say: 'Merge keeps history exactly as it happened, with a merge commit where lines joined. Rebase gives a neat straight line but rewrites commits. The golden rule: never rebase commits that other people already pulled, because you would rewrite history under their feet. Rebase your own local branch to tidy up, then merge it.',
      key: '<b>Golden rule:</b> rebase only commits nobody else has. Never rebase a shared branch like <code>main</code>.',
      cmd: '# tidy your branch before opening the PR\n$ git pull --rebase origin main\n# after a rebase you must force-push YOUR branch only\n$ git push --force-with-lease',
      svg: () =>
        zone(20, 30, 330, 320, 'MERGE', 0.1) + C(60, 220, 'c2', 0.3) + L(80, 220, 160, 220, 0.35) + C(180, 220, 'c3', 0.4) + L(200, 220, 260, 220, 0.45) + C(290, 220, 'm', 0.9, true) +
        `<path class="pop" ${d(0.5)} d="M75 205 Q110 130 160 130" fill="none" stroke="var(--c)" stroke-width="3"/>` + C(180, 130, 'f1', 0.6) + `<path class="pop" ${d(0.8)} d="M200 130 Q260 130 280 200" fill="none" stroke="var(--c)" stroke-width="3"/>` +
        txt(185, 300, 'true history · extra merge commit', 's', 1) +
        zone(370, 30, 330, 320, 'REBASE', 1.2) + ['c2', 'c3', "f1′"].map((h, i) => C(420 + i * 110, 220, h, 1.4 + i * 0.2, i === 2) + (i ? L(330 + i * 110, 220, 400 + i * 110, 220, 1.4 + i * 0.2) : '')).join('') +
        txt(535, 300, 'straight line · rewritten commits', 's', 1.9) +
        `<g class="pop" ${d(2.3)}><rect x="120" y="70" width="480" height="40" rx="20" fill="#e5383b"/><text x="360" y="96" text-anchor="middle" style="fill:#fff;font-weight:700">Never rebase what others have pulled</text></g>`,
    },
    {
      tag: 'PICK', n: 'Cherry-pick', t: 'Cherry-pick copies one commit',
      stats: [['From', 'main'], ['To', 'release/1.4'], ['Commit', 'h7 hotfix'], ['Copied as', 'h7′']],
      say: 'Sometimes you need just one commit somewhere else, like a security fix that landed on main but must also go to the release branch. git cherry pick copies that single commit onto your current branch as a new commit. Use it sparingly; if you cherry pick a lot, your branching strategy may need rethinking.',
      key: '<code>git cherry-pick &lt;hash&gt;</code> copies <b>one commit</b> to the current branch. Great for hotfixes.',
      cmd: '$ git switch release/1.4\n$ git cherry-pick h7a91c3\n[release/1.4 5d02e1b] Fix XSS in search',
      svg: () =>
        C(70, 110, 'c5', 0.1) + L(90, 110, 170, 110, 0.15) + C(190, 110, 'c6', 0.2) + L(210, 110, 290, 110, 0.25) + C(310, 110, 'h7', 0.3, true) + L(330, 110, 410, 110, 0.35) + C(430, 110, 'c8', 0.4) + tag(430, 40, 'main', 0.45) +
        C(70, 270, 'r1', 0.6) + L(90, 270, 170, 270, 0.65) + C(190, 270, 'r2', 0.7) + tag(110, 320, 'release/1.4', 0.75) +
        `<path class="pop flow" ${d(1.2)} d="M320 130 Q330 220 300 255" fill="none" stroke="var(--c)" stroke-width="2.5"/>` + L(210, 270, 290, 270, 1.6) + C(310, 270, "h7′", 1.8, true) +
        txt(520, 200, 'only the hotfix is copied', 'h', 2.2) + txt(520, 224, 'c8 stays on main', 's', 2.3),
    },
    {
      tag: 'UNDO', n: 'Undo', t: 'Undo safely: reset, revert, reflog',
      stats: [['Unpushed', 'reset'], ['Pushed', 'revert'], ['Lost commit', 'reflog'], ['Kept for', '90 days']],
      say: 'To undo commits nobody else has, git reset moves your branch back. Soft keeps the changes staged, hard throws them away. For commits already pushed, use git revert, which adds a new commit that undoes the old one, so nobody\'s history breaks. And if you think you lost work, git reflog lists every place HEAD has been, so you can get it back.',
      key: '<b>Local:</b> <code>reset</code>. <b>Shared:</b> <code>revert</code>. <b>Panic:</b> <code>reflog</code> — Git rarely truly loses a commit.',
      cmd: '$ git reset --soft HEAD~1      # undo last local commit, keep changes\n$ git revert a1f9c2e           # undo a pushed commit\n$ git reflog                   # find "lost" commits',
      svg: () =>
        zone(20, 30, 220, 320, 'RESET · local', 0.1) + C(80, 120, 'c1', 0.2) + L(100, 120, 160, 120, 0.25) + C(180, 120, 'c2', 0.3, false, true) + tag(80, 170, 'main', 0.8) + txt(130, 260, 'branch moves back', 's', 1) +
        zone(250, 30, 220, 320, 'REVERT · shared', 1.2) + C(300, 120, 'c1', 1.3) + L(320, 120, 340, 120, 1.35) + C(360, 120, 'c2', 1.4) + L(380, 120, 400, 120, 1.45) + C(420, 120, '¬c2', 1.7, true) + txt(360, 260, 'new commit undoes c2', 's', 1.9) +
        zone(480, 30, 220, 320, 'REFLOG · rescue', 2.1) + term(492, 70, 196, ['$ git reflog', 'a1f9 HEAD@{0} reset', 'c2e7 HEAD@{1} commit', '$ git reset c2e7'], 2.3),
    },
  ],
};
