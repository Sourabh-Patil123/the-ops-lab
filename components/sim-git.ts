// A small but real-feeling Git simulator for the Playground: commits with file snapshots,
// a staging area, branches, merges with conflicts, amend, interactive rebase, reset, revert,
// stash, tags, blame, a GitHub remote with fetch/pull/push, and clone.
export type Res = { out: string; err?: boolean; why: string };
type Tree = Record<string, string>;
type Commit = { id: string; msg: string; author: string; date: string; parent: string | null; parent2?: string; tree: Tree };

let seq = 0;
const hid = () => { seq++; return ((Date.now() + seq * 7919) * 2654435761 % 0xfffffff).toString(16).padStart(7, 'a').slice(0, 7); };
const lines = (s?: string) => (s ?? '').replace(/\n$/, '').split('\n').filter((l, i, a) => !(a.length === 1 && l === ''));

export function makeGit() {
  const st = {
    commits: {} as Record<string, Commit>,
    branches: {} as Record<string, string | null>,
    head: 'main', detached: null as string | null,
    work: {} as Tree, index: {} as Tree,
    stash: [] as { work: Tree; index: Tree; base: Tree; msg: string }[],
    tags: {} as Record<string, string>,
    reflog: [] as string[],
    name: 'Sourabh Patil', email: 'you@example.com',
    remote: null as null | { url: string; branches: Record<string, string> },
    upstream: {} as Record<string, string>,
    merging: null as null | { other: string; files: string[] },
    rebase: null as null | { base: string | null; todo: { act: string; id: string; msg?: string }[] },
  };
  const mk = (msg: string, tree: Tree, parent: string | null, author = `${st.name} <${st.email}>`, parent2?: string) => { const c: Commit = { id: hid(), msg, author, date: 'Tue Dec 15 2026', parent, parent2, tree: { ...tree } }; st.commits[c.id] = c; return c; };
  const headId = () => st.detached ?? st.branches[st.head] ?? null;
  const headTree = (): Tree => { const h = headId(); return h ? st.commits[h].tree : {}; };
  const setHead = (id: string | null, why: string) => { if (st.detached) st.detached = id; else st.branches[st.head] = id; st.reflog.unshift(`${id ?? '0000000'} HEAD@{0}: ${why}`); st.reflog = st.reflog.map((r, i) => r.replace(/HEAD@\{\d+\}/, `HEAD@{${i}}`)); };
  const chain = (id: string | null): Commit[] => { const out: Commit[] = []; let c = id ? st.commits[id] : null; while (c) { out.push(c); c = c.parent ? st.commits[c.parent] : null; } return out; };
  const isAnc = (a: string | null, b: string | null) => !a || chain(b).some((c) => c.id === a);
  const resolve = (ref?: string): string | null => {
    if (!ref || ref === 'HEAD') return headId();
    const m = ref.match(/^(.*?)(~(\d*)|\^+)$/); if (m) { let id = resolve(m[1] || 'HEAD'); const n = m[2].startsWith('~') ? +(m[3] || 1) : m[2].length; for (let i = 0; i < n && id; i++) id = st.commits[id].parent; return id; }
    if (ref in st.branches) return st.branches[ref]; if (ref in st.tags) return st.tags[ref];
    if (ref.startsWith('origin/') && st.remote) { const t = st.remote.branches[ref.slice(7)] ?? null; return t && hidden.has(t) ? st.commits[t].parent : t; }
    const hit = Object.keys(st.commits).filter((k) => k.startsWith(ref)); return hit.length === 1 ? hit[0] : null;
  };
  const diffTrees = (a: Tree, b: Tree) => { const files = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(); return files.filter((f) => a[f] !== b[f]); };
  const fileDiff = (f: string, a?: string, b?: string) => { const A = lines(a), B = lines(b); return [`diff --git a/${f} b/${f}`, a === undefined ? 'new file' : b === undefined ? 'deleted file' : '', `--- a/${f}`, `+++ b/${f}`, ...A.filter((l) => !B.includes(l)).map((l) => '-' + l), ...B.filter((l) => !A.includes(l)).map((l) => '+' + l)].filter(Boolean).join('\n'); };
  const untracked = () => Object.keys(st.work).filter((f) => !(f in st.index) && !(f in headTree()));
  const glob = (pat: string) => { if (!pat.includes('*')) return [pat]; const re = new RegExp('^' + pat.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$'); return [...new Set([...Object.keys(st.work), ...Object.keys(st.index)])].filter((f) => re.test(f)); };
  const short = (c: Commit) => `${c.id} ${c.msg}`;
  const branchLabel = () => (st.detached ? `HEAD detached at ${st.detached}` : `On branch ${st.head}`);

  // ---- starting repository ----
  const seed = () => {
    Object.assign(st, { commits: {}, branches: {}, head: 'main', detached: null, stash: [], tags: {}, reflog: [], upstream: {}, merging: null, rebase: null });
    const t1 = { 'README.md': '# Shop\n', 'app.py': 'timeout = 30\nprint("shop")\n' };
    const c1 = mk('Initial commit', t1, null, 'Ravi <ravi@example.com>');
    const c2 = mk('Add cart', { ...t1, 'cart.py': 'def total(price):\n    return price\n' }, c1.id, 'Asha <asha@example.com>');
    st.branches.main = c2.id; st.reflog = [`${c2.id} HEAD@{0}: commit: Add cart`, `${c1.id} HEAD@{1}: commit (initial): Initial commit`];
    st.index = { ...c2.tree }; st.work = { ...c2.tree, 'app.py': 'timeout = 45\nprint("shop")\n', 'README.md': '# Shop\nAn online shop.\n' };
    st.remote = { url: 'git@github.com:team/shop.git', branches: { main: c2.id } }; st.upstream = { main: 'origin/main' };
    teammate = true;
  };
  let teammate = false;
  const ensureTeammate = () => { if (!teammate || !st.remote || !st.remote.branches.main) return; teammate = false; const tip = st.commits[st.remote.branches.main]; const c = mk('Add payments', { ...tip.tree, 'payments.py': 'def pay(amount):\n    return True\n' }, tip.id, 'Ravi <ravi@example.com>'); st.remote.branches.main = c.id; hidden.add(c.id); };
  const hidden = new Set<string>();
  seed();

  const ahead = () => { if (st.detached || !st.remote || !st.upstream[st.head]) return ''; const r = resolve('origin/' + st.head); const h = headId(); const R = new Set(chain(r).map((c) => c.id)), H = new Set(chain(h).map((c) => c.id)); const a = [...H].filter((x) => !R.has(x)).length; const b = [...R].filter((x) => !H.has(x)).length; return a && b ? `Your branch and 'origin/${st.head}' have diverged (${a} and ${b} different commits).` : a ? `Your branch is ahead of 'origin/${st.head}' by ${a} commit${a > 1 ? 's' : ''}.` : b ? `Your branch is behind 'origin/${st.head}' by ${b} commit${b > 1 ? 's' : ''}.` : `Your branch is up to date with 'origin/${st.head}'.`; };

  const status = (): Res => {
    const H = headTree(); const staged = diffTrees(H, st.index); const unst = Object.keys({ ...st.index, ...st.work }).filter((f) => f in st.index && st.work[f] !== st.index[f]); const un = untracked();
    const kind = (a: Tree, b: Tree, f: string) => (!(f in a) ? 'new file' : !(f in b) ? 'deleted' : 'modified');
    const out = [branchLabel(), ahead(), st.merging ? `You have unmerged paths. (fix conflicts and run "git commit")` : '', staged.length ? 'Changes to be committed:\n' + staged.map((f) => `\t${kind(H, st.index, f)}:   ${f}`).join('\n') : '', unst.length ? 'Changes not staged for commit:\n' + unst.map((f) => `\t${f in st.work ? 'modified' : 'deleted'}:   ${f}`).join('\n') : '', un.length ? 'Untracked files:\n' + un.map((f) => `\t${f}`).join('\n') : '', !staged.length && !unst.length && !un.length ? 'nothing to commit, working tree clean' : ''].filter(Boolean).join('\n');
    return { out, why: 'status shows which AREA each change is in: "not staged" = edited in the working directory, "to be committed" = staged with git add, "untracked" = new files Git is not tracking yet.' };
  };

  const commit = (msg: string, opts: { amend?: boolean; all?: boolean; noEdit?: boolean; resetAuthor?: boolean } = {}): Res => {
    if (opts.all) Object.keys(st.work).forEach((f) => { if (f in st.index || f in headTree()) st.index[f] = st.work[f]; });
    const h = headId();
    if (opts.amend) {
      if (!h) return { out: 'fatal: You have nothing to amend.', err: true, why: 'There is no commit yet.' };
      const old = st.commits[h]; const c = mk(opts.noEdit || !msg ? old.msg : msg, st.index, old.parent, opts.resetAuthor ? `${st.name} <${st.email}>` : old.author);
      setHead(c.id, `commit (amend): ${c.msg}`);
      const pushed = st.remote && Object.values(st.remote.branches).some((r) => r === h || isAnc(h, r));
      return { out: `[${st.detached ? 'detached HEAD' : st.head} ${c.id}] ${c.msg}${opts.resetAuthor ? `\n Author: ${st.name} <${st.email}>` : ''}`, why: `--amend replaced the last commit (${h} → ${c.id}): new ID, ${opts.noEdit ? 'same message' : 'new message'}${opts.resetAuthor ? ', author reset to your current git config' : ''}, plus anything you had staged. ${pushed ? 'Careful: that commit was already pushed, so pushing now needs --force-with-lease and will disturb teammates. Use git revert for shared commits.' : 'Safe here because it was not pushed yet.'}` };
    }
    if (!msg) return { out: 'error: switch `m\' requires a value  (use git commit -m "message")', err: true, why: 'Every commit needs a message saying what and why.' };
    if (!diffTrees(headTree(), st.index).length && !st.merging) return { out: `${branchLabel()}\nnothing to commit (use "git add" to stage changes)`, err: true, why: 'Nothing is staged. git add the files first (or use git commit -am for already-tracked files).' };
    if (st.merging && Object.values(st.index).some((v) => v.includes('<<<<<<<'))) return { out: 'error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use "git add <file>"', err: true, why: 'Remove the <<<<<<< ======= >>>>>>> markers from the file (for example rewrite it with echo "..." > file), git add it, then commit.' };
    const c = mk(msg, st.index, h, undefined, st.merging ? resolve(st.merging.other) ?? undefined : undefined); const wasMerge = !!st.merging; st.merging = null;
    setHead(c.id, `commit${h ? '' : ' (initial)'}: ${msg}`);
    const ch = diffTrees(h ? st.commits[h].tree : {}, c.tree);
    return { out: `[${st.detached ? 'detached HEAD' : st.head}${h ? '' : ' (root-commit)'} ${c.id}] ${msg}\n ${ch.length} file${ch.length === 1 ? '' : 's'} changed`, why: wasMerge ? 'The merge is complete: this merge commit has two parents.' : `Saved a snapshot of everything staged as commit ${c.id}. ${opts.all ? '-a staged every already-tracked modified file first (new files still need git add).' : ''}`.trim() };
  };

  const checkoutTree = (t: Tree) => { st.index = { ...t }; const un = untracked(); const keep = Object.fromEntries(un.map((f) => [f, st.work[f]])); st.work = { ...t, ...keep }; };
  const dirty = () => diffTrees(headTree(), st.index).length > 0 || Object.keys(st.work).some((f) => f in st.index && st.work[f] !== st.index[f]);

  const merge = (ref: string): Res => {
    const other = resolve(ref); const h = headId(); if (!other) return { out: `merge: ${ref} - not something we can merge`, err: true, why: 'Give an existing branch name (git branch lists them).' };
    if (isAnc(other, h)) return { out: 'Already up to date.', why: `Everything in ${ref} is already in ${st.head}.` };
    if (isAnc(h, other)) { setHead(other, `merge ${ref}: Fast-forward`); checkoutTree(st.commits[other].tree); return { out: `Updating ${h}..${other}\nFast-forward`, why: `Fast-forward: ${st.head} had no new commits of its own, so Git just moved the pointer forward to ${ref}. No merge commit needed.` }; }
    const base = chain(h).find((c) => isAnc(c.id, other))!; const A = st.commits[h!].tree, B = st.commits[other].tree, O = base.tree;
    const out: Tree = { ...A }; const conflicts: string[] = [];
    [...new Set([...Object.keys(A), ...Object.keys(B)])].forEach((f) => { if (B[f] === O[f] || A[f] === B[f]) return; if (A[f] === O[f]) { if (B[f] === undefined) delete out[f]; else out[f] = B[f]; return; } conflicts.push(f); out[f] = `<<<<<<< HEAD\n${lines(A[f]).filter((l) => !lines(B[f]).includes(l)).join('\n')}\n=======\n${lines(B[f]).filter((l) => !lines(A[f]).includes(l)).join('\n')}\n>>>>>>> ${ref}\n${lines(A[f]).filter((l) => lines(B[f]).includes(l)).join('\n')}\n`; });
    if (conflicts.length) { st.work = { ...st.work, ...out }; st.index = { ...out }; st.merging = { other: ref, files: conflicts }; return { out: conflicts.map((f) => `Auto-merging ${f}\nCONFLICT (content): Merge conflict in ${f}`).join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.', err: true, why: `Both branches changed the same lines of ${conflicts.join(', ')}, so Git cannot choose. cat the file to see the <<<<<<< ======= >>>>>>> markers, write the version you want (e.g. echo "timeout = 60" > ${conflicts[0]}), then git add ${conflicts[0]} and git commit. git merge --abort gives up instead.` }; }
    st.index = { ...out }; st.work = { ...st.work, ...out }; const c = mk(`Merge branch '${ref}' into ${st.head}`, out, h, undefined, other); setHead(c.id, `merge ${ref}`);
    return { out: `Merge made by the 'ort' strategy.\n ${diffTrees(A, out).length} files changed`, why: `Both branches had new commits, so Git created a merge commit (${c.id}) with two parents. git log --oneline --graph --all draws it.` };
  };

  const pushRes = (a: string[]): Res => {
    if (!st.remote) return { out: "fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n    git remote add <name> <url>", err: true, why: 'This repository has no remote yet. Add one: git remote add origin git@github.com:you/shop.git' };
    if (a.includes('--tags')) { const n = Object.keys(st.tags).length; return n ? { out: Object.keys(st.tags).map((t) => ` * [new tag]  ${t} -> ${t}`).join('\n'), why: 'Tags are not pushed by default; --tags sends them, so GitHub shows them as releases.' } : { out: 'Everything up-to-date', why: 'No tags to push. Create one with git tag -a v1.0.0 -m "First release".' }; }
    const args = a.filter((x) => !x.startsWith('-')); const b = args[1] || st.head; const force = a.includes('--force') || a.includes('-f'); const lease = a.includes('--force-with-lease');
    if (st.detached) return { out: 'fatal: You are not currently on a branch.', err: true, why: 'Switch to a branch (git switch -c name) before pushing.' };
    if (!a.includes('-u') && !a.includes('--set-upstream') && !st.upstream[b] && args.length < 2) return { out: `fatal: The current branch ${b} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push -u origin ${b}`, err: true, why: 'The first push of a branch needs -u origin BRANCH, which also remembers the link so plain git push works next time.' };
    if (b === 'main') ensureTeammate(); const r = st.remote.branches[b]; const h = st.branches[b] ?? null;
    if (r && h && !isAnc(r, h) && !force && !lease) return { out: ` ! [rejected]        ${b} -> ${b} (fetch first)\nerror: failed to push some refs to '${st.remote.url}'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. Integrate the remote changes (e.g. 'git pull ...') before pushing again.`, err: true, why: 'Someone pushed commits you do not have. Never force over them: run git pull --rebase (or git pull), fix any conflicts, then push.' };
    if (!h) return { out: `error: src refspec ${b} does not match any`, err: true, why: 'There are no commits on this branch yet. Commit something first.' };
    const was = r; st.remote.branches[b] = h; hidden.delete(r ?? ''); if (a.includes('-u') || a.includes('--set-upstream')) st.upstream[b] = `origin/${b}`;
    return { out: `To ${st.remote.url}\n ${was ? `${force || lease ? '+ ' : '  '}${was}...${h}` : '* [new branch]     '}  ${b} -> ${b}${a.includes('-u') ? `\nbranch '${b}' set up to track 'origin/${b}'.` : ''}`, why: `${was ? 'Uploaded your new commits.' : `Created ${b} on GitHub.`}${a.includes('-u') ? ' -u remembered origin/' + b + ' as the upstream, so next time just git push / git pull.' : ''}${force ? ' --force overwrote the remote branch: dangerous on shared branches. Prefer --force-with-lease.' : lease ? ' --force-with-lease only overwrote because nobody else had pushed in the meantime.' : ''}` };
  };

  const fetch = (): Res => {
    if (!st.remote) return { out: 'fatal: \'origin\' does not appear to be a git repository', err: true, why: 'Add a remote first.' };
    ensureTeammate(); const tip = st.remote.branches.main;
    if (tip && hidden.has(tip)) { hidden.delete(tip); const from = st.commits[tip].parent; return { out: `From ${st.remote.url.replace(/^git@github.com:/, 'github.com:')}\n   ${from}..${tip}  main       -> origin/main`, why: 'fetch DOWNLOADED a teammate\'s new commit (Ravi: "Add payments") into origin/main, but did not touch your files or your main branch. Look at it with git log --oneline main..origin/main, then merge or rebase it (git pull does both).' }; }
    return { out: '', why: 'Nothing new on the remote. fetch only downloads; it never changes your work.' };
  };

  const rebaseOnto = (onto: string): Res => {
    const h = headId(); const o = resolve(onto); if (!o) return { out: `fatal: invalid upstream '${onto}'`, err: true, why: 'Rebase onto an existing branch, like main or origin/main.' };
    if (isAnc(h, o)) { setHead(o, `rebase: fast-forward`); checkoutTree(st.commits[o].tree); return { out: `Successfully rebased and updated refs/heads/${st.head}.`, why: 'Nothing of yours to replay, so the branch simply moved forward.' }; }
    if (isAnc(o, h)) return { out: `Current branch ${st.head} is up to date.`, why: 'Already on top of ' + onto + '.' };
    const mine = chain(h).filter((c) => !isAnc(c.id, o)).reverse(); let tip = o; let tree = { ...st.commits[o].tree };
    mine.forEach((c) => { const p = c.parent ? st.commits[c.parent].tree : {}; diffTrees(p, c.tree).forEach((f) => { if (c.tree[f] === undefined) delete tree[f]; else tree[f] = c.tree[f]; }); tip = mk(c.msg, tree, tip, c.author).id; });
    setHead(tip, `rebase (finish): onto ${o}`); checkoutTree(st.commits[tip].tree);
    return { out: `Successfully rebased and updated refs/heads/${st.head}.`, why: `Your ${mine.length} commit${mine.length > 1 ? 's were' : ' was'} replayed on top of ${onto}, so history is a straight line. They got NEW IDs, which is why you only rebase commits nobody else has.` };
  };

  const rebaseEdit = (raw: string): Res => {
    const rb = st.rebase!; const t = raw.trim();
    if (t === ':q!' || t === 'git rebase --abort') { st.rebase = null; return { out: 'Successfully aborted', why: 'Nothing changed: the rebase was cancelled.' }; }
    if (t === ':wq' || t === ':x') {
      let tip = rb.base; let tree: Tree = rb.base ? { ...st.commits[rb.base].tree } : {}; const msgs: string[] = []; let last: Commit | null = null;
      for (const it of rb.todo) { const c = st.commits[it.id]; if (it.act === 'drop') continue; const p = c.parent ? st.commits[c.parent].tree : {}; diffTrees(p, c.tree).forEach((f) => { if (c.tree[f] === undefined) delete tree[f]; else tree[f] = c.tree[f]; });
        if ((it.act === 'squash' || it.act === 'fixup') && last) { const m = it.act === 'squash' ? `${last.msg}` : last.msg; delete st.commits[last.id]; last = mk(m, tree, last.parent, last.author); tip = last.id; msgs.push(`${it.act}: ${c.msg}`); continue; }
        last = mk(it.act === 'reword' && it.msg ? it.msg : c.msg, tree, tip, c.author); tip = last.id; if (it.act === 'reword') msgs.push(`reword: "${c.msg}" → "${last.msg}"`); }
      st.rebase = null; setHead(tip, 'rebase -i (finish)'); checkoutTree(tip ? st.commits[tip].tree : {});
      return { out: `Successfully rebased and updated refs/heads/${st.head}.\n` + chain(tip).slice(0, 4).map(short).join('\n'), why: `Applied: ${msgs.join('; ') || 'no changes (all pick)'}. Every rewritten commit has a NEW ID: only do this before pushing.` };
    }
    const m = t.match(/^(p|pick|r|reword|s|squash|f|fixup|d|drop)\s+([0-9a-f]{4,7}|\d)(?:\s+(.+))?$/);
    if (!m) return { out: 'Type a line like:  squash d4e5f6   reword a1b2c3 New message   drop 0a9b8c\nthen :wq to apply, or :q! to cancel.', err: true, why: 'You are editing the rebase to-do list. Each commit starts as pick.' };
    const act = { p: 'pick', r: 'reword', s: 'squash', f: 'fixup', d: 'drop' }[m[1][0] as 'p'] ?? m[1]; const it = /^\d$/.test(m[2]) ? rb.todo[+m[2] - 1] : rb.todo.find((x) => x.id.startsWith(m[2]));
    if (!it) return { out: `error: no commit ${m[2]} in this rebase`, err: true, why: 'Use one of the IDs shown in the list.' };
    if ((act === 'squash' || act === 'fixup') && rb.todo.indexOf(it) === 0) return { out: "error: cannot 'squash' without a previous commit", err: true, why: 'The first (oldest) line must stay pick or reword; squash merges a commit into the one ABOVE it.' };
    it.act = act; if (m[3]) it.msg = m[3].replace(/^["']|["']$/g, '');
    return { out: rb.todo.map((x) => `${x.act.padEnd(6)} ${x.id} ${x.act === 'reword' && x.msg ? x.msg + '   (new message)' : st.commits[x.id].msg}`).join('\n'), why: `${act} set for ${it.id}. Change more lines, then :wq to apply or :q! to cancel.` };
  };

  // ---------- simple files in the repo folder ----------
  const fileCmd = (head: string, a: string[], raw: string): Res | null => {
    if (head === 'ls') { const fs = Object.keys(st.work).sort(); return { out: (a.includes('-a') ? '.git  ' : '') + fs.join('  '), why: 'Files in the working directory. The hidden .git folder (ls -a) is the repository itself.' }; }
    if (head === 'cat') { const f = a[0]; if (!f || !(f in st.work)) return { out: `cat: ${f ?? ''}: No such file or directory`, err: true, why: 'ls shows the files.' }; return { out: st.work[f].replace(/\n$/, ''), why: st.work[f].includes('<<<<<<<') ? 'Conflict markers: between <<<<<<< HEAD and ======= is YOUR version, between ======= and >>>>>>> is THEIRS. Rewrite the file with the lines you want, then git add it.' : 'cat prints the file.' }; }
    if (head === 'touch') { a.forEach((f) => { if (!(f in st.work)) st.work[f] = ''; }); return { out: '', why: `Created ${a.join(', ')}. Git sees new files as untracked until you git add them.` }; }
    if (head === 'rm' && !a.length) return null;
    if (head === 'echo') { const m = raw.match(/^echo\s+(?:(["'])(.*)\1|(.*?))\s*(>>?)\s*(\S+)\s*$/); if (!m) return { out: raw.replace(/^echo\s+/, '').replace(/^["']|["']$/g, ''), why: 'echo prints text. Add > file to write it, >> file to append.' }; const txt = (m[2] ?? m[3] ?? '') + '\n'; const f = m[5]; st.work[f] = m[4] === '>>' ? (st.work[f] ?? '') + txt : txt; return { out: '', why: `${m[4] === '>>' ? 'Appended to' : 'Wrote'} ${f}. git status will now show it as ${f in st.index ? 'modified' : 'untracked'}.` }; }
    return null;
  };

  const exec = (raw: string): Res => {
    const line = raw.trim();
    if (st.rebase) return rebaseEdit(line);
    const tok = (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => x.replace(/^(["'])(.*)\1$/, '$2'));
    const [head, ...a] = tok;
    if (head !== 'git') { const r = fileCmd(head, a, line); if (r) return r; return { out: `${head}: not available in Git mode`, err: true, why: 'Git mode understands git commands plus ls, cat, touch and echo "text" > file to edit files.' }; }
    const [sub, ...r] = a; const flag = (f: string) => r.includes(f); const plain = r.filter((x) => !x.startsWith('-'));
    switch (sub) {
      case undefined: case 'help': case '--help': return { out: HELP, why: 'Everything from the Git lessons. Edit files with echo "text" > file or >> file.' };
      case '--version': case '-v': case 'version': return { out: 'git version 2.47.1', why: 'Check Git is installed.' };
      case 'init': { if (flag('--bare')) return { out: 'Initialized empty Git repository', why: 'Bare repos are for servers.' }; const keep = { ...st.work }; Object.assign(st, { commits: {}, branches: { main: null }, head: 'main', detached: null, work: keep, index: {}, stash: [], tags: {}, reflog: [], remote: null, upstream: {}, merging: null, rebase: null }); teammate = false; hidden.clear(); return { out: 'Initialized empty Git repository in /home/ops/shop/.git/', why: 'git init created the hidden .git folder: a brand-new repository with no commits and no remote. Your files are still here but untracked: git add -A, then commit.' }; }
      case 'config': {
        if (flag('--list') || flag('-l')) return { out: `user.name=${st.name}\nuser.email=${st.email}\ninit.defaultbranch=main\ncore.editor=vi`, why: 'Your settings. --global ones live in ~/.gitconfig.' };
        if (flag('--edit') || flag('-e')) return { out: `[user]\n\tname = ${st.name}\n\temail = ${st.email}\n[init]\n\tdefaultBranch = main`, why: 'This is ~/.gitconfig, opened in your editor on a real machine.' };
        const k = plain[0]; const v = plain.slice(1).join(' ');
        if (k === 'user.name') { if (!v) return { out: st.name, why: 'Your commit name.' }; st.name = v; return { out: '', why: `Commits will now say "${v}". Existing commits keep their old author: git commit --amend --reset-author fixes the last one.` }; }
        if (k === 'user.email') { if (!v) return { out: st.email, why: 'Your commit email.' }; st.email = v; return { out: '', why: 'Use your GitHub email so commits link to your profile.' }; }
        if (k === 'credential.helper') return { out: '', why: v === 'store' ? 'store saves your username and token in PLAIN TEXT in ~/.git-credentials. Avoid it on shared machines; prefer SSH keys or your OS keychain.' : 'cache keeps your credentials in memory for 15 minutes (--timeout changes it), then forgets them. Nothing is written to .git.' };
        if (k === 'init.defaultBranch' || k === 'init.defaultbranch') return { out: '', why: 'New repositories will start on that branch name. GitHub uses main; older guides use master.' };
        return { out: 'usage: git config [--global] user.name "Name" | user.email | --list', err: true, why: 'Set who you are once with --global.' };
      }
      case 'status': return status();
      case 'add': {
        if (!r.length) return { out: 'Nothing specified, nothing added.', err: true, why: 'Name files, a pattern like python*, or . / -A for everything.' };
        const all = r.includes('.') || flag('-A') || flag('--all');
        const files = all ? [...new Set([...Object.keys(st.work), ...Object.keys(st.index)])] : plain.flatMap(glob);
        const bad = files.find((f) => !(f in st.work) && !(f in st.index)); if (bad) return { out: `fatal: pathspec '${bad}' did not match any files`, err: true, why: 'No such file. ls shows the files.' };
        files.forEach((f) => { if (f in st.work) st.index[f] = st.work[f]; else delete st.index[f]; });
        if (st.merging && files.some((f) => st.merging!.files.includes(f)) && files.every((f) => !(st.work[f] ?? '').includes('<<<<<<<'))) return { out: '', why: 'Conflict marked as resolved. Now git commit to finish the merge.' };
        return { out: '', why: `Staged ${all ? 'every change (new, modified and deleted files)' : files.join(', ')}. ${all ? 'git add . and git add -A both stage everything in this folder.' : ''} git diff --staged shows exactly what the next commit will contain.`.trim() };
      }
      case 'commit': {
        const mi = r.findIndex((x) => x === '-m' || x === '-am' || x === '-ma'); const msg = mi >= 0 ? r[mi + 1] ?? '' : '';
        return commit(msg, { amend: flag('--amend'), all: r.includes('-a') || r.includes('-am') || r.includes('-ma'), noEdit: flag('--no-edit') || (flag('--amend') && mi < 0), resetAuthor: flag('--reset-author') });
      }
      case 'log': {
        const all = flag('--all'); const n = Number((r.find((x) => /^-\d+$/.test(x)) || '-50').slice(1)); const au = (r.find((x) => x.startsWith('--author=')) || '').slice(9) || (r.includes('--author') ? r[r.indexOf('--author') + 1] : '');
        let cs = chain(headId()); if (all) { const seen = new Set(cs.map((c) => c.id)); Object.values(st.branches).forEach((b) => chain(b).forEach((c) => { if (!seen.has(c.id)) { seen.add(c.id); cs.push(c); } })); }
        const range = plain.find((x) => x.includes('..')); if (range) { const [x, y] = range.split('..'); const X = resolve(x), Y = resolve(y); cs = chain(Y).filter((c) => !chain(X).some((d) => d.id === c.id)); }
        if (au) cs = cs.filter((c) => c.author.toLowerCase().includes(au.toLowerCase())); cs = cs.slice(0, n);
        if (!cs.length) return { out: range ? '' : 'fatal: your current branch does not have any commits yet', err: !range, why: range ? `No commits in ${range}.` : 'Make a first commit.' };
        const labels = (c: Commit) => { const l = [...(c.id === headId() ? [st.detached ? 'HEAD' : `HEAD -> ${st.head}`] : []), ...Object.entries(st.branches).filter(([b, id]) => id === c.id && b !== st.head).map(([b]) => b), ...(st.remote ? Object.entries(st.remote.branches).filter(([b]) => resolve('origin/' + b) === c.id).map(([b]) => `origin/${b}`) : []), ...Object.entries(st.tags).filter(([, id]) => id === c.id).map(([t]) => `tag: ${t}`)]; return l.length ? ` (${l.join(', ')})` : ''; };
        const stat = (c: Commit) => { const p = c.parent ? st.commits[c.parent].tree : {}; const fs = diffTrees(p, c.tree); return fs.map((f) => ` ${f} | ${Math.max(1, Math.abs(lines(c.tree[f]).length - lines(p[f]).length) || 2)} ${'+'.repeat(2)}`).join('\n') + `\n ${fs.length} file${fs.length === 1 ? '' : 's'} changed`; };
        const out = cs.map((c) => flag('--oneline') ? `${flag('--graph') ? (c.parent2 ? '*   ' : '* ') : ''}${c.id}${labels(c)} ${c.msg}` : `commit ${c.id}${labels(c)}\n${c.parent2 ? `Merge: ${c.parent} ${c.parent2}\n` : ''}Author: ${c.author}\nDate:   ${c.date}\n\n    ${c.msg}` + (flag('--stat') ? '\n\n' + stat(c) : '') + (flag('-p') ? '\n\n' + diffTrees(c.parent ? st.commits[c.parent].tree : {}, c.tree).map((f) => fileDiff(f, c.parent ? st.commits[c.parent].tree[f] : undefined, c.tree[f])).join('\n') : '')).join(flag('--oneline') ? '\n' : '\n\n');
        const tips = [flag('--oneline') && '--oneline: one line each.', flag('--stat') && '--stat: which files changed.', flag('-p') && '-p: the full changes.', au && `--author filtered to "${au}".`, flag('--graph') && '--graph --all draws every branch.', range && `${range} = commits in the right side that are not in the left.`].filter(Boolean).join(' ');
        return { out, why: tips || 'Newest first. Try --oneline, -2, --stat, -p, --author="Asha" or --oneline --graph --all.' };
      }
      case 'show': { const id = resolve(plain[0]); if (!id) return { out: `fatal: bad revision '${plain[0] ?? 'HEAD'}'`, err: true, why: 'Use a commit ID from git log, HEAD, HEAD~1 or a branch name.' }; const c = st.commits[id]; const p = c.parent ? st.commits[c.parent].tree : {}; return { out: `commit ${c.id}\nAuthor: ${c.author}\nDate:   ${c.date}\n\n    ${c.msg}\n\n` + diffTrees(p, c.tree).map((f) => fileDiff(f, p[f], c.tree[f])).join('\n'), why: `git show opens one commit: who, when, why, and exactly what changed. ${plain[0] ? '' : 'With no argument it shows HEAD (the latest).'}`.trim() }; }
      case 'diff': {
        const staged = flag('--staged') || flag('--cached'); const vsHead = plain[0] === 'HEAD';
        const A = staged || vsHead ? headTree() : st.index; const B = staged ? st.index : st.work; const fs = diffTrees(A, B).filter((f) => staged || vsHead || f in st.index);
        return { out: fs.map((f) => fileDiff(f, A[f], B[f])).join('\n'), why: staged ? '--staged compares the staging area with the last commit: exactly what git commit would save.' : vsHead ? 'git diff HEAD shows ALL changes since the last commit, staged or not.' : 'Plain git diff shows edits you have NOT staged yet. Once you git add, they move to git diff --staged.' };
      }
      case 'blame': { const f = plain[0]; const h = headId(); if (!f || !h || !(f in st.commits[h].tree)) return { out: `fatal: no such path '${f ?? ''}' in HEAD`, err: true, why: 'Blame a committed file, e.g. git blame app.py.' }; const L = lines(st.commits[h].tree[f]); const out = L.map((l, i) => { const c = chain(h).reverse().find((x) => lines(x.tree[f]).includes(l)) || st.commits[h]; return `${c.id} (${c.author.split(' <')[0].padEnd(13)} ${c.date.slice(4)} ${i + 1}) ${l}`; }); return { out: out.join('\n'), why: 'For each line: the last commit that changed it, its author and date. Then git show <id> to read WHY.' }; }
      case 'shortlog': { const cs = chain(headId()); const by: Record<string, string[]> = {}; cs.forEach((c) => { const n = c.author.split(' <')[0]; (by[n] = by[n] || []).push(c.msg); }); const rows = Object.entries(by).sort((x, y) => y[1].length - x[1].length); return { out: r.some((x) => /s/.test(x) && x.startsWith('-')) ? rows.map(([n, m]) => `${String(m.length).padStart(6)}  ${n}`).join('\n') : rows.map(([n, m]) => `${n} (${m.length}):\n      ${m.join('\n      ')}`).join('\n\n'), why: 'shortlog groups commits by author. -sn shows just the counts, biggest first.' }; }
      case 'restore': {
        const f = plain[0]; if (!f) return { out: 'fatal: you must specify path(s) to restore', err: true, why: 'Name a file.' };
        if (flag('--staged') || flag('-S')) { const fs = f === '.' ? Object.keys({ ...st.index, ...headTree() }) : [f]; fs.forEach((x) => { const H = headTree(); if (x in H) st.index[x] = H[x]; else delete st.index[x]; }); return { out: '', why: `Unstaged ${f === '.' ? 'everything' : f}. Your edits are still in the working directory (git status shows them as not staged).` }; }
        if (!(f in st.index)) return { out: `error: pathspec '${f}' did not match any file(s) known to git`, err: true, why: 'restore brings back the committed/staged version of a tracked file.' };
        st.work[f] = st.index[f]; return { out: '', why: `Threw away your uncommitted edits to ${f}: it is back to the last staged/committed version. This cannot be undone.` };
      }
      case 'rm': { const f = plain[0]; if (!f || !(f in st.index)) return { out: `fatal: pathspec '${f ?? ''}' did not match any files`, err: true, why: 'git rm works on tracked files.' }; delete st.index[f]; if (!flag('--cached')) { delete st.work[f]; return { out: `rm '${f}'`, why: 'Deleted the file AND staged the deletion. Commit to record it.' }; } return { out: `rm '${f}'`, why: `--cached stopped TRACKING ${f} but left it on disk (now untracked). Add it to .gitignore (echo "${f}" >> .gitignore) and commit. This is how you un-commit a .env file; if it held secrets, rotate them anyway.` }; }
      case 'checkout': case 'switch': {
        const dash = r.indexOf('--');
        if (sub === 'checkout' && dash >= 0) { const ref = dash > 0 ? r[dash - 1] : 'HEAD'; const f = r[dash + 1]; const id = resolve(ref); if (!id || !f || !(f in st.commits[id].tree)) return { out: `error: pathspec '${f ?? ''}' did not match any file(s) known to git`, err: true, why: 'Use git checkout <commit-or-branch> -- <file>.' }; st.work[f] = st.commits[id].tree[f]; st.index[f] = st.commits[id].tree[f]; return { out: `Updated 1 path from ${id}`, why: `Brought back ${f} as it was in ${ref}. The modern equivalent is git restore --source=${ref} ${f}.` }; }
        const create = r[0] === '-c' || r[0] === '-b'; const name = create ? r[1] : r[0]; if (!name) return { out: `usage: git ${sub} [-c] BRANCH`, err: true, why: 'Give a branch name.' };
        if (name === '-') { const prev = (st.reflog.find((x) => x.includes('moving from')) || '').match(/moving from (\S+) to/); if (prev) return exec(`git switch ${prev[1]}`); }
        if (create) { if (name in st.branches) return { out: `fatal: a branch named '${name}' already exists`, err: true, why: 'Pick a new name or switch to it.' }; st.branches[name] = headId(); st.reflog.unshift(`${headId()} HEAD@{0}: checkout: moving from ${st.head} to ${name}`); st.head = name; st.detached = null; return { out: `Switched to a new branch '${name}'`, why: `Created ${name} at the current commit and switched to it (checkout -b does the same). Your uncommitted changes came along.` }; }
        if (name in st.branches) { if (dirty() && diffTrees(headTree(), st.commits[st.branches[name]!]?.tree ?? {}).some((f) => st.work[f] !== headTree()[f])) return { out: `error: Your local changes to the following files would be overwritten by checkout:\n\t${diffTrees(headTree(), st.work).join('\n\t')}\nPlease commit your changes or stash them before you switch branches.`, err: true, why: 'Commit or git stash your work first, then switch.' }; st.reflog.unshift(`${st.branches[name]} HEAD@{0}: checkout: moving from ${st.head} to ${name}`); st.head = name; st.detached = null; checkoutTree(st.branches[name] ? st.commits[st.branches[name]!].tree : {}); return { out: `Switched to branch '${name}'`, why: `Now on ${name}. Files changed to match its latest commit.` }; }
        const id = resolve(name); if (id && sub === 'checkout') { st.detached = id; checkoutTree(st.commits[id].tree); return { out: `Note: switching to '${name}'.\n\nYou are in 'detached HEAD' state.\nHEAD is now at ${id} ${st.commits[id].msg}`, why: 'Detached HEAD: you checked out a commit, not a branch. Look around freely; to keep new commits here, create a branch with git switch -c NAME.' }; }
        return { out: `fatal: invalid reference: ${name}`, err: true, why: 'No such branch. git branch lists them; add -c to create one.' };
      }
      case 'branch': {
        if (flag('-m') || flag('-M')) { const [o, n] = plain.length === 2 ? plain : [st.head, plain[0]]; if (!(o in st.branches) || !n) return { out: 'usage: git branch -m OLD NEW', err: true, why: 'Rename an existing branch.' }; st.branches[n] = st.branches[o]; delete st.branches[o]; if (st.head === o) st.head = n; return { out: '', why: `Renamed ${o} to ${n}. On GitHub, rename there too or push the new name.` }; }
        if (flag('-d') || flag('-D')) { const b = plain[0]; if (!b || !(b in st.branches)) return { out: `error: branch '${b ?? ''}' not found.`, err: true, why: 'git branch lists branches.' }; if (b === st.head) return { out: `error: Cannot delete branch '${b}' checked out`, err: true, why: 'Switch away first.' }; if (flag('-d') && !isAnc(st.branches[b], headId())) return { out: `error: The branch '${b}' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D ${b}'.`, err: true, why: '-d refuses to delete unmerged work; -D forces it.' }; delete st.branches[b]; return { out: `Deleted branch ${b}.`, why: 'Deleted the local branch (its commits stay reachable from where it was merged).' }; }
        if (plain[0]) { if (plain[0] in st.branches) return { out: `fatal: a branch named '${plain[0]}' already exists`, err: true, why: '' }; st.branches[plain[0]] = headId(); return { out: '', why: `Created ${plain[0]} but you are still on ${st.head}. git switch ${plain[0]} to move (or git switch -c to do both).` }; }
        const rem = flag('-a') && st.remote ? Object.keys(st.remote.branches).map((b) => `  remotes/origin/${b}`) : [];
        return { out: [...Object.keys(st.branches).map((b) => (b === st.head && !st.detached ? '* ' : '  ') + b), ...rem].join('\n'), why: 'Branches are just movable pointers to commits; * marks the one you are on. -a also lists remote branches.' };
      }
      case 'merge': { if (flag('--abort')) { if (!st.merging) return { out: 'fatal: There is no merge to abort', err: true, why: '' }; st.merging = null; checkoutTree(headTree()); return { out: '', why: 'Merge cancelled: back to how things were before.' }; } return merge(plain[0]); }
      case 'rebase': {
        if (flag('--abort')) return { out: 'fatal: No rebase in progress?', err: true, why: '' };
        if (flag('-i') || flag('--interactive')) { const base = plain[0]; const b = resolve(base); const h = headId(); if (!base || (b === null && !/~\d+$/.test(base))) return { out: 'usage: git rebase -i HEAD~3', err: true, why: 'Say how far back: HEAD~3 = the last three commits.' }; const cs = chain(h).filter((c) => !chain(b).some((x) => x.id === c.id)).reverse(); if (!cs.length) return { out: 'Nothing to do', why: '' }; st.rebase = { base: b, todo: cs.map((c) => ({ act: 'pick', id: c.id })) }; return { out: cs.map((c) => `pick ${c.id} ${c.msg}`).join('\n') + '\n\n# Commands: p pick, r reword <msg>, s squash, f fixup, d drop\n# Type e.g.  squash ' + cs.length + '   (line number or commit ID), then :wq', why: 'The editor lists your commits OLDEST first, each as pick. Type lines like "squash <id>", "reword <id> New message" or "drop <id>", then :wq to apply (or :q! to cancel).' }; }
        return rebaseOnto(plain[0] || (st.upstream[st.head] ?? 'main'));
      }
      case 'reset': {
        const mode = flag('--hard') ? 'hard' : flag('--soft') ? 'soft' : 'mixed'; const ref = plain[0] ?? 'HEAD';
        if (plain[0] && !resolve(ref) && !(plain[0] in st.index)) return { out: `fatal: ambiguous argument '${ref}': unknown revision`, err: true, why: 'Use HEAD~1, HEAD^ or a commit ID.' };
        if (plain[0] && plain[0] in st.index && !resolve(ref)) { const H = headTree(); st.index[plain[0]] = H[plain[0]]; return { out: `Unstaged changes after reset:\nM\t${plain[0]}`, why: 'git reset FILE unstages it (same as git restore --staged).' }; }
        const id = resolve(ref); const from = headId(); setHead(id, `reset: moving to ${ref}`);
        if (mode === 'soft') return { out: '', why: `--soft moved ${st.head} back to ${id}. The undone commit's changes are still STAGED, ready to recommit. Only for commits you have not pushed.` };
        st.index = id ? { ...st.commits[id].tree } : {};
        if (mode === 'mixed') return { out: 'Unstaged changes after reset:\n' + diffTrees(st.index, st.work).map((f) => `M\t${f}`).join('\n'), why: `Moved back to ${id}; the undone changes are kept as UNSTAGED edits (default --mixed).` };
        checkoutTree(st.index);
        return { out: `HEAD is now at ${id} ${id ? st.commits[id].msg : ''}`, why: `--hard moved back to ${id} AND threw away the changes. ${from && !st.reflog.slice(1).some(() => false) ? `Changed your mind? git reflog still knows ${from}: git reset --hard ${from}.` : ''} Never reset commits you already pushed: use git revert.` };
      }
      case 'revert': { const id = resolve(plain[0]); if (!id) return { out: 'usage: git revert <commit>', err: true, why: 'Give a commit ID from git log, or HEAD.' }; const c = st.commits[id]; const p = c.parent ? st.commits[c.parent].tree : {}; const t = { ...headTree() }; diffTrees(p, c.tree).forEach((f) => { if (p[f] === undefined) delete t[f]; else t[f] = p[f]; }); st.index = t; checkoutTree(t); const n = mk(`Revert "${c.msg}"`, t, headId()); setHead(n.id, `revert: ${c.msg}`); return { out: `[${st.head} ${n.id}] Revert "${c.msg}"`, why: 'revert ADDED a new commit that undoes the old one. History is kept, so it is the safe way to undo something already pushed and shared.' }; }
      case 'cherry-pick': { const id = resolve(plain[0]); if (!id) return { out: 'usage: git cherry-pick <commit>', err: true, why: 'Give a commit ID or branch name (its latest commit).' }; const c = st.commits[id]; const p = c.parent ? st.commits[c.parent].tree : {}; const t = { ...headTree() }; diffTrees(p, c.tree).forEach((f) => { if (c.tree[f] === undefined) delete t[f]; else t[f] = c.tree[f]; }); st.index = t; checkoutTree(t); const n = mk(c.msg, t, headId(), c.author); setHead(n.id, `cherry-pick: ${c.msg}`); return { out: `[${st.head} ${n.id}] ${c.msg}`, why: `Copied just that one commit onto ${st.head} with a new ID. Typical use: bring one hotfix to a release branch without merging everything.` }; }
      case 'reflog': return { out: st.reflog.slice(0, 12).join('\n'), why: 'reflog records every place HEAD has been, even commits no branch points to any more. After a bad reset --hard, find the old ID here and git reset --hard <id>.' };
      case 'stash': {
        const op = plain[0] ?? 'push';
        if (op === 'push' || op === 'save') { if (!dirty()) return { out: 'No local changes to save', why: 'Nothing to stash.' }; st.stash.unshift({ work: { ...st.work }, index: { ...st.index }, base: { ...headTree() }, msg: `WIP on ${st.head}: ${headId()} ${st.commits[headId()!]?.msg ?? ''}` }); checkoutTree(headTree()); return { out: `Saved working directory and index state ${st.stash[0].msg}`, why: 'Your uncommitted changes are shelved and the working directory is clean, so you can switch branches. git stash pop brings them back.' }; }
        if (op === 'list') return { out: st.stash.map((s, i) => `stash@{${i}}: ${s.msg}`).join('\n'), why: st.stash.length ? 'Newest first.' : 'The stash is empty.' };
        if (op === 'pop' || op === 'apply') { const s = st.stash[0]; if (!s) return { out: 'No stash entries found.', err: true, why: 'Stash something first.' }; Object.keys({ ...s.work, ...s.base }).forEach((f) => { if (s.work[f] !== s.base[f]) { if (s.work[f] === undefined) delete st.work[f]; else st.work[f] = s.work[f]; } }); Object.keys({ ...s.index, ...s.base }).forEach((f) => { if (s.index[f] !== s.base[f]) { if (s.index[f] === undefined) delete st.index[f]; else st.index[f] = s.index[f]; } }); if (op === 'pop') st.stash.shift(); return { out: `${status().out}${op === 'pop' ? '\nDropped refs/stash@{0}' : ''}`, why: op === 'pop' ? 'pop restored the changes AND removed them from the stash.' : 'apply restored the changes but kept a copy in the stash (drop it later).' }; }
        if (op === 'drop') { if (!st.stash.length) return { out: 'No stash entries found.', err: true, why: '' }; st.stash.shift(); return { out: 'Dropped refs/stash@{0}', why: 'Deleted the newest stash.' }; }
        if (op === 'clear') { st.stash = []; return { out: '', why: 'Deleted every stash. There is no undo.' }; }
        return { out: 'usage: git stash [push|list|pop|apply|drop|clear]', err: true, why: '' };
      }
      case 'remote': {
        if (flag('-v') || !plain.length) return st.remote ? { out: `origin\t${st.remote.url} (fetch)\norigin\t${st.remote.url} (push)`, why: 'origin is just the conventional name for the main remote.' } : { out: '', why: 'No remotes yet. git remote add origin URL' };
        if (plain[0] === 'add') { if (st.remote) return { out: 'error: remote origin already exists.', err: true, why: 'Change it with git remote set-url origin URL.' }; st.remote = { url: plain[2] || '', branches: {} }; return { out: '', why: `origin now points to ${plain[2]}. Next: git push -u origin ${st.head}.` }; }
        if (plain[0] === 'remove' || plain[0] === 'rm') { st.remote = null; st.upstream = {}; return { out: '', why: 'Removed origin.' }; }
        if (plain[0] === 'set-url') { if (st.remote) st.remote.url = plain[2]; return { out: '', why: 'Changed the remote URL (e.g. from HTTPS to SSH).' }; }
        return { out: 'usage: git remote add origin URL | -v', err: true, why: '' };
      }
      case 'push': return pushRes(r);
      case 'fetch': return fetch();
      case 'pull': { if (!st.remote) return { out: 'fatal: no remote', err: true, why: 'Add a remote first.' }; const f = fetch(); const rb = resolve('origin/' + st.head); if (!rb) return { out: 'There is no tracking information for the current branch.', err: true, why: `Push it first with git push -u origin ${st.head}.` }; const res = flag('--rebase') ? rebaseOnto(`origin/${st.head}`) : merge(`origin/${st.head}`); return { out: [f.out, res.out].filter(Boolean).join('\n'), err: res.err, why: `pull = fetch + ${flag('--rebase') ? 'rebase: your local commits were replayed on top of the new ones, keeping history straight' : 'merge'}. ${res.why}` }; }
      case 'clone': { const url = plain[0]; if (!url) return { out: 'usage: git clone URL', err: true, why: 'Give a repository URL.' }; seed(); ensureTeammate(); hidden.clear(); st.branches.main = st.remote!.branches.main; st.work = {}; checkoutTree(st.commits[st.branches.main!].tree); st.remote!.url = url; const name = url.split('/').pop()!.replace(/\.git$/, ''); return { out: `Cloning into '${name}'...\nremote: Enumerating objects: 9, done.\nReceiving objects: 100% (9/9), done.`, why: 'clone copied the whole repository with ALL its history and set origin to that URL. In Git mode you are now inside it: try git log --oneline and git remote -v.' }; }
      case 'tag': { if (!plain.length && !flag('-a')) return { out: Object.keys(st.tags).join('\n'), why: Object.keys(st.tags).length ? 'Your tags.' : 'No tags yet. git tag -a v1.0.0 -m "First release"' }; const name = flag('-a') ? r[r.indexOf('-a') + 1] : plain[0]; st.tags[name] = headId()!; return { out: '', why: `Tagged ${headId()} as ${name}${flag('-a') ? ' (annotated: stores who and when, plus a message)' : ''}. Tags mark releases. Push them with git push --tags.` }; }
      case 'clean': { const un = untracked(); if (flag('-n') || flag('--dry-run')) return { out: un.map((f) => `Would remove ${f}`).join('\n'), why: '-n is a dry run: it only lists what would be deleted. Always look first.' }; if (!r.some((x) => /f/.test(x))) return { out: 'fatal: clean.requireForce defaults to true and neither -i, -n, nor -f given; refusing to clean', err: true, why: 'git clean deletes untracked files permanently, so it insists on -f. Preview with -n.' }; un.forEach((f) => delete st.work[f]); return { out: un.map((f) => `Removing ${f}`).join('\n'), why: 'Deleted untracked files. They were never committed, so they are gone for good.' }; }
      default: return { out: `git: '${sub}' is not a git command in this playground. See 'git help'.`, err: true, why: 'Type git help to see what is supported.' };
    }
  };
  const prompt = () => (st.rebase ? 'rebase -i (edit, then :wq)' : `ops@shop (${st.detached ? st.detached : st.head}${st.merging ? '|MERGING' : ''})`);
  return { exec, prompt, st };
}

const HELP = `Start & config:  git init · git config --global user.name "Name" · user.email · --list · git status
Stage & commit:  git add FILE | python* | . | -A · git commit -m MSG · -am MSG · --amend [-m MSG | --no-edit | --reset-author]
History:         git log [--oneline -2 --stat -p --author=NAME --graph --all] · git show [ID|HEAD~1] · git diff [--staged | HEAD] · git blame FILE · git shortlog -sn
Undo:            git restore FILE · restore --staged FILE · git rm [--cached] FILE · git checkout HEAD -- FILE · git reset [--soft|--hard] HEAD~1 · git revert ID · git reflog
Branches:        git branch [-m old new | -d name] · git switch [-c] NAME · git checkout -b NAME · git merge NAME · git rebase main · git rebase -i HEAD~3 · git cherry-pick ID
Stash:           git stash · stash list · stash pop · stash apply · stash drop · stash clear
GitHub:          git remote add origin URL · remote -v · git push -u origin main · git push · git fetch · git pull [--rebase] · git clone URL · git tag -a v1.0.0 -m MSG · git push --tags
Files:           ls · cat FILE · touch FILE · echo "text" > FILE · echo "more" >> FILE · git clean -n | -f`;
