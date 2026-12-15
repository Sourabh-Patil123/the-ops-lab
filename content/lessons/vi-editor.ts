// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const viEditor: Lesson = {
  id: 'vi-editor', t: 'Editing files with vi', min: 6, lvl: 'Beginner',
  will: ['Understand vi\'s modes', 'Insert text and save', 'Quit with or without saving', 'Search, delete and undo', 'Edit system files safely'],
  scenes: [
    S({ tag: 'MODES', n: 'Modes', t: 'vi has modes, and that is the whole secret', layout: 'chain', hot: 0,
      stats: [['Start in', 'NORMAL'], ['Type text in', 'INSERT'], ['Back to normal', 'Esc'], ['Commands start with', ':']],
      say: 'vi is on every Linux server, even the smallest. Beginners get stuck because it has modes. You open a file in normal mode, where keys are commands, not letters. Press i to enter insert mode and type text. Press escape to return to normal mode. Then type colon commands, like colon w q, to save and quit.',
      key: '<b>NORMAL</b> (keys are commands) → <code>i</code> → <b>INSERT</b> (type text) → <code>Esc</code> → NORMAL → <code>:wq</code>.',
      cmd: '$ vi notes.txt\n(i) type text (Esc) :wq',
      term: ['$ vi notes.txt', '~', '~', '"notes.txt" [New]', '  press i       → -- INSERT --', '  type your text', '  press Esc     → normal mode', '  type :wq      → saved and back at $'],
      boxes: [['NORMAL', 'keys are commands'], ['INSERT', 'i, a or o'], ['Esc', 'leave insert'], [':wq', 'save and quit']] }),
    S({ tag: 'SAVE', n: 'Save & quit', t: 'Save, quit, or escape without saving',
      stats: [['Save + quit', ':wq'], ['Quit, no save', ':q!'], ['Save only', ':w'], ['Quit if unchanged', ':q']],
      say: 'Colon w writes the file. Colon q quits, but vi refuses if you have unsaved changes. Colon w q saves and quits in one go. Colon q exclamation mark quits and throws your changes away, the escape hatch when you have made a mess. Shift Z Z also saves and quits.',
      key: '<code>:wq</code> save and quit · <code>:q!</code> quit and discard · <code>:w</code> save · <code>:q</code> quit (only if nothing changed).',
      cmd: ':wq\n"notes.txt" 3L written',
      term: [':q', 'E37: No write since last change', '      (add ! to override)', ':q!', '$          ← changes thrown away', '$ vi notes.txt', ':wq', '"notes.txt" 3L, 48B written'],
      boxes: [[':wq', 'save and quit'], [':q!', 'quit, discard changes'], [':w', 'save, stay in vi'], ['E37', 'vi protecting your work']], hot: 1 }),
    S({ tag: 'EDIT', n: 'Edit fast', t: 'Moving, deleting, searching, undoing',
      stats: [['Delete line', 'dd'], ['Undo', 'u'], ['Search', '/word'], ['Line numbers', ':set nu']],
      say: 'In normal mode, dd deletes the current line and u undoes. Slash followed by a word searches forward, and n jumps to the next match. Colon set n u shows line numbers, and colon followed by a number, like colon 42, jumps straight to that line, which is handy when an error says line 42. g g goes to the top and capital G to the bottom.',
      key: '<code>dd</code> delete line · <code>u</code> undo · <code>/word</code> then <code>n</code> · <code>:set nu</code> · <code>:42</code> go to line 42 · <code>gg</code> top · <code>G</code> bottom.',
      cmd: '/listen\n:set nu\n:42',
      term: ['/listen', '  42     listen 80;', ':set nu', '  1 user nginx;', '  2 worker_processes auto;', 'dd     (line deleted)', 'u      (line restored)'],
      boxes: [['dd / u', 'delete line / undo'], ['/word, n', 'search, next match'], [':set nu', 'show line numbers'], [':42 / gg / G', 'jump to a line']] }),
    S({ tag: 'SAFE', n: 'System files', t: 'Editing system files safely',
      stats: [['Owner of /etc', 'root'], ['Open with', 'sudo vi'], ['Backup first', 'cp .bak'], ['Test nginx', 'nginx -t']],
      say: 'Files in slash etc belong to root, so open them with sudo vi. Before you change a config, copy it to a dot bak file so you can roll back in seconds. After saving, test the config before restarting the service. nginx has nginx dash t for that. A typo found by the test costs nothing; a typo found by a restart takes the site down.',
      key: '<code>sudo cp nginx.conf nginx.conf.bak</code> → <code>sudo vi nginx.conf</code> → <code>sudo nginx -t</code> → <code>sudo systemctl reload nginx</code>.',
      cmd: '$ sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak\n$ sudo vi /etc/nginx/nginx.conf\n$ sudo nginx -t',
      term: ['$ cd /etc/nginx', '$ sudo cp nginx.conf nginx.conf.bak', '$ sudo vi nginx.conf', '$ sudo nginx -t', 'syntax is ok', 'test is successful', '$ sudo systemctl reload nginx'],
      boxes: [['Back up', 'cp file file.bak'], ['Edit', 'sudo vi'], ['Test', 'nginx -t'], ['Apply', 'systemctl reload']] }),
  ],
};
