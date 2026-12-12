// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// Script panel: lines with optional highlight index set and a callout per highlighted line.
const script = (x, y, w, lines, hot = [], del = 0) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${26 + lines.length * 22}" rx="10" fill="#0d1222"/>` +
  lines.map((l, i) => `${hot.includes(i) ? `<rect class="pop" ${d(del + 0.4 + hot.indexOf(i) * 0.5)} x="${x + 6}" y="${y + 14 + i * 22}" width="${w - 12}" height="22" rx="4" fill="var(--c)" opacity=".28"/>` : ''}<text class="m" xml:space="preserve" x="${x + 14}" y="${y + 30 + i * 22}" style="white-space:pre;fill:${l.trim().startsWith('#') ? '#8b95b5' : '#d6e2ff'}">${l.replace(/</g, '&lt;')}</text>`).join('') + `</g>`;
const note = (x, y, t, s, del) => node(x, y, 200, 52, t, s, del, 'var(--cz)');

export const bash: Lesson = {
  id: 'bash', t: 'Bash Scripting for Ops', min: 12, lvl: 'Intermediate',
  will: ['Start every script the safe way', 'Use variables, arguments and defaults', 'Branch on exit codes', 'Loop over servers and files', 'Clean up with functions and trap', 'Ship a real disk-check script with cron'],
  scenes: [
    {
      tag: 'SETUP', n: 'Anatomy', t: 'Start every script the safe way',
      stats: [['Shebang', '#!/usr/bin/env bash'], ['-e', 'stop on error'], ['-u', 'no unset vars'], ['pipefail', 'catch pipe errors']],
      say: 'Every script starts with a shebang line that says which program runs it. The next line matters most: set dash e u o pipefail. Dash e stops the script at the first failing command. Dash u stops if you use a variable you never set, catching typos. Pipefail makes a failure anywhere in a pipe count as a failure.',
      key: 'Line 2 of every script: <code>set -euo pipefail</code>. Without it, Bash happily keeps going after errors.',
      cmd: '$ chmod +x deploy.sh\n$ ./deploy.sh',
      svg: () =>
        script(30, 40, 380, ['#!/usr/bin/env bash', 'set -euo pipefail', '', '# deploy.sh - ship the latest build', 'APP_DIR=/srv/app', 'echo "Deploying to $APP_DIR"'], [0, 1], 0.1) +
        note(470, 46, 'Shebang', 'which interpreter', 0.6) + note(470, 116, 'Safety line', 'fail fast, fail loud', 1.1) +
        wire('M410 66 L470 72', 0.6) + wire('M410 88 L470 142', 1.1) +
        term(30, 250, 330, ['$ rm -rf "$DIR/"*', '# DIR unset → rm -rf /*  😱'], 1.8) + term(390, 250, 310, ['set -u → "DIR: unbound', 'variable", script stops'], 2.3),
    },
    {
      tag: 'INPUT', n: 'Variables', t: 'Variables, arguments and defaults',
      stats: [['$1', 'first arg'], ['$@', 'all args'], ['$#', 'arg count'], ['${X:-d}', 'default']],
      say: 'Variables hold values. Set them with no spaces around the equals sign, and always wrap them in double quotes when you use them, so spaces in names do not break things. Dollar one is the first argument passed to your script. Dollar sign brace, colon dash gives a default if a value is missing.',
      key: '<b>Always quote:</b> <code>"$var"</code>. Use <code>${ENV:-staging}</code> for safe defaults.',
      cmd: '$ ./deploy.sh production v1.4\nDeploying v1.4 to production',
      svg: () =>
        script(30, 30, 400, ['ENV="${1:-staging}"', 'VERSION="${2:?need a version}"', 'echo "Deploying $VERSION to $ENV"', 'echo "Got $# arguments: $@"'], [0, 1], 0.1) +
        term(30, 180, 400, ['$ ./deploy.sh production v1.4', 'Deploying v1.4 to production', '$ ./deploy.sh', 'deploy.sh: 2: need a version'], 1.4) +
        note(490, 36, '${1:-staging}', 'default if empty', 0.6) + note(490, 106, '${2:?msg}', 'stop if missing', 1.1) +
        wire('M430 54 L490 62', 0.6) + wire('M430 76 L490 132', 1.1) +
        node(490, 220, 200, 60, '"$VAR"', 'quotes save you', 1.8),
    },
    {
      tag: 'LOGIC', n: 'Exit codes', t: 'Every command answers 0 or not 0',
      stats: [['0', 'success'], ['1–255', 'failure'], ['$?', 'last code'], ['&& ||', 'chain']],
      say: 'Every command finishes with an exit code. Zero means success, anything else means failure, and dollar question mark holds the last one. if runs a command and checks its code. Double ampersand runs the next command only if the first succeeded. Double bar runs it only if the first failed. That is the basis of all script logic.',
      key: '<b>0 = success.</b> <code>cmd && ok || fail</code>, and <code>if cmd; then …; fi</code> checks the exit code.',
      cmd: '$ curl -fsS http://localhost:8000/health && echo UP || echo DOWN\nUP',
      svg: () =>
        script(30, 30, 420, ['if curl -fsS localhost:8000/health; then', '  echo "healthy"', 'else', '  echo "down, restarting"', '  systemctl restart app', 'fi'], [0], 0.1) +
        node(500, 40, 190, 50, 'curl', 'exit code ?', 0.6) +
        wire('M595 90 L540 150', 1) + wire('M595 90 L650 150', 1) + node(470, 150, 130, 50, '0', 'healthy', 1.2, 'var(--card)', '#12a150') + node(610, 150, 90, 50, '7', 'down', 1.4, 'var(--card)', '#e5383b') +
        wire('M655 200 L655 250', 1.8) + node(560, 250, 140, 50, 'restart app', '', 2, 'var(--cz)') +
        term(30, 220, 420, ['$ false; echo $?', '1', '$ true; echo $?', '0'], 2.2),
    },
    {
      tag: 'REPEAT', n: 'Loops', t: 'Loops do the boring work',
      stats: [['Servers', '3'], ['Checked', '3'], ['Failed', '1'], ['Time', '2 s']],
      say: 'A for loop runs the same commands for each item in a list. Here we loop over three servers, check uptime on each over SSH, and report any that fail. A while read loop does the same for each line of a file. This is how one command becomes a fleet-wide task.',
      key: '<code>for host in a b c; do …; done</code>. Use <code>while read -r line</code> for lines of a file.',
      cmd: '$ while read -r host; do ssh "$host" df -h /; done < hosts.txt',
      svg: () =>
        script(30, 30, 400, ['for host in web1 web2 web3; do', '  if ssh "$host" uptime; then', '    echo "$host ok"', '  else', '    echo "$host FAILED" >&2', '  fi', 'done'], [0], 0.1) +
        ['web1', 'web2', 'web3'].map((h, i) => node(500, 30 + i * 90, 190, 60, h, i === 1 ? 'FAILED' : 'ok · up 12 days', 0.8 + i * 0.7, i === 1 ? 'var(--card)' : 'var(--cz)', i === 1 ? '#e5383b' : 'var(--c)') + wire(`M430 52 L500 ${60 + i * 90}`, 0.7 + i * 0.7)).join('') +
        cross(670, 150, 2.2) + `<circle r="7" fill="var(--c)" stroke="#fff" stroke-width="2"><animateMotion path="M430 52 L500 60 M430 52 L500 150 M430 52 L500 240" dur="2.1s" begin="0.7s" repeatCount="indefinite"/></circle>`,
    },
    {
      tag: 'STRUCTURE', n: 'Functions & trap', t: 'Functions and clean-up with trap',
      stats: [['Functions', '2'], ['trap', 'EXIT'], ['Temp files', 'removed'], ['Logs', 'timestamped']],
      say: 'Functions give a name to a block of code you reuse, like a log function that adds the time to every message. trap runs a command when the script exits, even if it crashed halfway. Use it to delete temp files or release a lock, so a failed run never leaves a mess behind.',
      key: '<code>trap cleanup EXIT</code> runs your clean-up <b>no matter how</b> the script ends.',
      cmd: '$ ./backup.sh\n2026-12-12 10:42:01 starting backup\n2026-12-12 10:42:09 cleaned up /tmp/tmp.X81',
      svg: () =>
        script(30, 20, 420, ['log() { echo "$(date "+%F %T") $*"; }', 'TMP=$(mktemp -d)', 'cleanup() { rm -rf "$TMP"; log "cleaned up $TMP"; }', 'trap cleanup EXIT', '', 'log "starting backup"', 'tar czf "$TMP/db.tgz" /var/lib/db', 'aws s3 cp "$TMP/db.tgz" s3://backups/'], [0, 3], 0.1) +
        node(500, 40, 190, 54, 'log()', 'adds a timestamp', 0.6, 'var(--cz)') + node(500, 120, 190, 54, 'trap … EXIT', 'always runs at the end', 1.1, 'var(--cz)') +
        wire('M450 42 L500 66', 0.6) + wire('M450 108 L500 146', 1.1) +
        node(40, 250, 140, 50, 'script runs', '', 1.6) + wire('M180 275 L250 275', 1.8) + node(250, 250, 160, 50, 'aws s3 cp fails', '', 2, 'var(--card)', '#e5383b') + wire('M410 275 L480 275', 2.3) + node(480, 250, 210, 50, 'cleanup still runs', 'temp files gone', 2.5, 'var(--cz)'),
    },
    {
      tag: 'PRACTICE', n: 'Real script', t: 'A real ops script: disk alert',
      stats: [['Threshold', '85%'], ['Disk now', '91%'], ['Schedule', 'every 10 min'], ['Alert', 'Slack']],
      say: 'Put it together. This script checks how full the disk is, and if it is above eighty five percent, it posts an alert to a Slack webhook. A cron line runs it every ten minutes. It is short, safe, quoted, and it fails loudly. Small scripts like this are the daily bread of operations work.',
      key: 'Good ops scripts are <b>short, safe (set -euo pipefail), quoted, logged and scheduled</b>.',
      cmd: '$ crontab -e\n*/10 * * * * /opt/scripts/disk-check.sh >> /var/log/disk-check.log 2>&1',
      svg: () =>
        script(20, 20, 440, ['#!/usr/bin/env bash', 'set -euo pipefail', 'LIMIT="${LIMIT:-85}"', 'USED=$(df --output=pcent / | tail -1 | tr -dc 0-9)', 'if (( USED > LIMIT )); then', '  curl -fsS -X POST "$SLACK_URL" \\', '    -d "{\\"text\\":\\"$(hostname) disk ${USED}%\\"}"', 'fi'], [3, 4], 0.1) +
        node(500, 30, 190, 50, 'cron', 'every 10 min', 0.8) + wire('M595 80 L595 110', 1.2) +
        meter(500, 130, 190, 'Disk /', '91%', 0.91, 1.4, '#e5383b') +
        wire('M595 180 L595 230', 2.2) + node(500, 230, 190, 60, 'Slack alert', 'web1 disk 91%', 2.4, 'var(--cz)') + dot('M595 80 L595 230', 2, 'var(--c)', 2.6, 6),
    },
  ],
};

