// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const gitHistory: Lesson = {
  id: 'git-history', t: 'Reading history: log, show, diff and blame', min: 7, lvl: 'Beginner',
  will: ['Search history with git log and its flags', 'Inspect one commit with git show', 'Tell the three kinds of git diff apart', 'Find who changed a line with git blame', 'Summarise contributors with shortlog'],
  scenes: [
    S({ tag: 'LOG', n: 'git log', t: 'git log: the story of the project',
      stats: [['Compact', '--oneline'], ['Files changed', '--stat'], ['Full changes', '-p'], ['Last N', '-2']],
      say: 'git log lists commits, newest first, with the commit ID, author, date and message. dash dash oneline squeezes each to one line. dash 2 shows only the last two. dash dash stat adds which files changed and how many lines. dash p shows the actual changes. dash dash author filters by person, and dash dash graph dash dash all draws the branches.',
      key: '<code>git log --oneline</code> · <code>-2</code> · <code>--stat</code> · <code>-p</code> · <code>--author="Asha"</code> · <code>--oneline --graph --all</code>.',
      cmd: '$ git log --oneline -3\n$ git log --stat -1\n$ git log --oneline --author="Asha"',
      term: ['$ git log --oneline -3', '9e41c2a Fix cart total', '3b77d1f Add search box', 'a91c2e0 First version', '$ git log --stat -1', ' cart.py | 4 ++--', ' 1 file changed, 2 insertions(+), 2 deletions(-)'],
      boxes: [['--oneline', 'one line per commit'], ['--stat', 'which files changed'], ['-p', 'the full diff'], ['--author', 'one person\'s commits']] }),
    S({ tag: 'SHOW', n: 'git show', t: 'git show: open one commit',
      stats: [['Latest', 'git show'], ['Any commit', 'git show 3b77d1f'], ['IDs', 'first 7 chars'], ['HEAD~1', 'one before']],
      say: 'git show prints one commit in full: author, date, message, and the exact lines added and removed. With no argument it shows the latest commit, HEAD. Give it a commit ID, and the first seven characters are enough. HEAD tilde one means the commit before HEAD, HEAD tilde two the one before that.',
      key: '<code>git show</code> = latest · <code>git show 3b77d1f</code> = that commit · <code>HEAD~1</code>, <code>HEAD~2</code> = steps back from the latest.',
      cmd: '$ git show 3b77d1f',
      term: ['$ git show HEAD~1', 'commit 3b77d1f', 'Author: Ravi <ravi@example.com>', '    Add search box', 'diff --git a/search.py b/search.py', '+def search(q):', '+    return db.find(q)'],
      boxes: [['HEAD', 'where you are now'], ['HEAD~1', 'one commit back'], ['3b77d1f', 'short commit ID'], ['+ / -', 'lines added / removed']] }),
    S({ tag: 'DIFF', n: 'git diff', t: 'Three kinds of git diff', layout: 'chain', hot: 1,
      stats: [['Not staged yet', 'git diff'], ['Staged', 'git diff --staged'], ['Everything', 'git diff HEAD'], ['Two commits', 'git diff a b']],
      say: 'git diff with no arguments compares your working directory with the staging area: the changes you have NOT added yet. git diff dash dash staged compares the staging area with the last commit: exactly what your next commit will contain. git diff HEAD shows both together. You can also diff two commits or two branches. Always look at diff staged before committing.',
      key: '<code>git diff</code> = unstaged · <code>git diff --staged</code> = what will be committed · <code>git diff HEAD</code> = all changes since the last commit.',
      cmd: '$ git diff\n$ git diff --staged\n$ git diff HEAD',
      term: ['$ git diff            # edited, not yet added', '$ git add cart.py', '$ git diff            # (empty now)', '$ git diff --staged   # what the commit will contain', '-    total = price', '+    total = price * qty'],
      boxes: [['Working dir', 'your edits'], ['git diff', 'edits vs staging'], ['git diff --staged', 'staging vs last commit'], ['git diff HEAD', 'edits vs last commit']] }),
    S({ tag: 'BLAME', n: 'blame & shortlog', t: 'Who changed this line, and who works here?',
      stats: [['Per line', 'git blame'], ['Per person', 'git shortlog -sn'], ['Purpose', 'context, not blame'], ['Then', 'git show ID']],
      say: 'git blame shows, for every line of a file, the commit, author and date that last changed it. Despite the name it is for finding context, not people to blame: take the commit ID and git show it to read why the change was made. git shortlog groups commits by author, and with dash s n just counts them, a quick view of who works on a repository.',
      key: '<code>git blame cart.py</code> → commit per line → <code>git show &lt;id&gt;</code> for the reason. <code>git shortlog -sn</code> = commits per author.',
      cmd: '$ git blame cart.py\n$ git shortlog -sn',
      term: ['$ git blame cart.py', '9e41c2a (Asha 2026-12-14) total = price * qty', 'a91c2e0 (Ravi 2026-12-01) return total', '$ git shortlog -sn', '    14  Asha', '     9  Ravi'],
      boxes: [['git blame', 'last change per line'], ['git show <id>', 'read the reason'], ['git shortlog', 'commits per author'], ['-sn', 'counts, biggest first']] }),
  ],
};
