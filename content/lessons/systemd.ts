// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A code panel with highlighted section headers like [Service].
const code = (x, y, w, lines, del) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${24 + lines.length * 21}" rx="10" fill="#0d1222"/>` +
  lines.map((l, i) => `<text class="m pop" ${d(del + 0.15 + i * 0.12)} x="${x + 16}" y="${y + 30 + i * 21}" style="fill:${l.startsWith('[') ? '#7ee2a8' : l.startsWith('#') ? '#8b95b5' : '#d6e2ff'};font-weight:${l.startsWith('[') ? 600 : 500}">${l}</text>`).join('') + `</g>`;
const state = (x, y, t, del, col) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="130" height="46" rx="23" fill="var(--card)" stroke="${col}" stroke-width="2.5"/><circle cx="${x + 22}" cy="${y + 23}" r="7" fill="${col}"/><text class="h" x="${x + 74}" y="${y + 28}" text-anchor="middle">${t}</text></g>`;

export const systemdLesson: Lesson = {
  id: 'systemd', t: 'Services with systemd', min: 8, lvl: 'Beginner',
  will: ['Know what a unit is', 'Read and write a service unit file', 'Start, stop and enable services', 'Make crashed services restart themselves', 'Order services with dependencies', 'Read service logs with journalctl'],
  scenes: [
    {
      tag: 'SETUP', n: 'Units', t: 'systemd manages everything as units',
      stats: [['PID', '1'], ['Units loaded', '214'], ['Failed', '0'], ['Boot target', 'multi-user']],
      say: 'systemd is the first process Linux starts, and it manages everything after that. It thinks in units. A service unit runs a program, like nginx. A timer unit runs something on a schedule, like cron. A socket unit waits for connections. A target is a group of units, like everything needed for a working server.',
      key: 'Everything systemd manages is a <b>unit</b>: <code>.service</code>, <code>.timer</code>, <code>.socket</code>, <code>.mount</code>, <code>.target</code>.',
      cmd: '$ systemctl list-units --type=service --state=running\nnginx.service   loaded active running  A high performance web server',
      svg: () =>
        node(270, 20, 180, 56, 'systemd', 'PID 1', 0.1, 'var(--cz)') +
        [['.service', 'nginx, sshd, app'], ['.timer', 'backup at 02:00'], ['.socket', 'wait on :22'], ['.mount', '/data disk'], ['.target', 'multi-user']].map(([t, s], i) =>
          wire(`M360 76 L${80 + i * 140} 150`, 0.4) + node(15 + i * 140, 150, 130, 64, t, s, 0.6 + i * 0.15, i === 0 ? 'var(--cz)' : 'var(--card)')).join('') +
        term(140, 260, 440, ['$ systemctl status nginx', '● nginx.service - active (running)'], 1.6),
    },
    {
      tag: 'CONFIG', n: 'Unit file', t: 'A service is a small text file',
      stats: [['File', 'app.service'], ['Path', '/etc/systemd/system'], ['Runs as', 'appuser'], ['Restart', 'on-failure']],
      say: 'You describe a service in a unit file with three sections. Unit says what it is and what it needs first. Service says what command to run, as which user, and what to do if it dies. Install says when it should start at boot. After editing it, run daemon reload so systemd reads the new file.',
      key: '<b>[Unit]</b> what and after what. <b>[Service]</b> how to run. <b>[Install]</b> when to start at boot.',
      cmd: '$ sudo nano /etc/systemd/system/app.service\n$ sudo systemctl daemon-reload',
      svg: () =>
        code(40, 20, 400, ['# /etc/systemd/system/app.service', '[Unit]', 'Description=Shop API', 'After=network-online.target postgresql.service', '[Service]', 'User=appuser', 'ExecStart=/opt/app/bin/server --port 8000', 'Restart=on-failure', '[Install]', 'WantedBy=multi-user.target'], 0.1) +
        node(480, 50, 210, 56, 'What + order', 'Description, After', 0.6, 'var(--cz)') + node(480, 150, 210, 56, 'How to run', 'User, ExecStart, Restart', 1.2, 'var(--cz)') + node(480, 250, 210, 56, 'Start at boot', 'WantedBy', 1.8, 'var(--cz)') +
        wire('M440 70 L480 78', 0.8) + wire('M440 155 L480 178', 1.4) + wire('M440 238 L480 278', 2),
    },
    {
      tag: 'LIFECYCLE', n: 'Lifecycle', t: 'Start, stop, enable',
      stats: [['start', 'now'], ['enable', 'at boot'], ['State', 'active'], ['Enabled', 'yes']],
      say: 'systemctl start runs the service right now. systemctl stop ends it. These do not survive a reboot. systemctl enable creates a link so it starts at every boot. Most of the time you want both, which is what enable dash dash now does. Status shows whether it is running and its last few log lines.',
      key: '<b>start</b> = now. <b>enable</b> = at every boot. <code>enable --now</code> does both.',
      cmd: '$ sudo systemctl enable --now app\nCreated symlink /etc/systemd/system/multi-user.target.wants/app.service',
      svg: () =>
        state(30, 160, 'inactive', 0.1, 'var(--mute)') + state(210, 160, 'activating', 0.7, '#e0a100') + state(390, 160, 'active', 1.3, '#12a150') + state(570, 160, 'failed', 2.2, '#e5383b') +
        wire('M160 183 L210 183', 0.6) + wire('M340 183 L390 183', 1.2) + `<path class="pop flow" ${d(2)} d="M520 170 Q545 140 570 170" fill="none" stroke="#e5383b" stroke-width="2.2"/>` +
        txt(185, 150, 'start', 'm', 0.6) + txt(365, 150, 'ready', 'm', 1.2) + txt(545, 132, 'crash', 'm', 2) +
        `<path class="pop flow" ${d(2.6)} d="M455 206 Q300 280 95 206" fill="none" stroke="var(--c)" stroke-width="2.2"/>` + txt(275, 270, 'stop', 'm', 2.6) +
        term(150, 300, 420, ['$ systemctl is-enabled app  →  enabled'], 2.8),
    },
    {
      tag: 'RELIABILITY', n: 'Restart', t: 'Crashed? systemd brings it back',
      stats: [['Restart', 'on-failure'], ['RestartSec', '5 s'], ['Restarts', '1'], ['Downtime', '~5 s']],
      say: 'Programs crash. With Restart equals on failure, systemd notices the process died with an error and starts it again after RestartSec, here five seconds. To stop a broken app restarting forever, StartLimitBurst caps how many times it tries within a window before giving up and marking it failed.',
      key: '<code>Restart=on-failure</code> + <code>RestartSec=5</code> turns a crash into a <b>5-second blip</b> instead of an outage.',
      cmd: '$ systemctl status app\n   Active: active (running) since 10:42:07; 3s ago\n  Process: 812 ExitCode=1 (restarted)',
      svg: () =>
        node(40, 140, 160, 70, 'app (PID 812)', 'running', 0.1, 'var(--cz)') + cross(200, 142, 0.9) + txt(120, 235, 'exit code 1', 'm', 1) +
        wire('M200 175 L290 175', 1.3) + node(290, 140, 140, 70, 'systemd', 'waits 5 s', 1.4) +
        `<g class="pop" ${d(1.6)}><circle cx="360" cy="260" r="30" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="360" cy="260" r="30" fill="none" stroke="var(--c)" stroke-width="6" stroke-dasharray="189" stroke-dashoffset="189" transform="rotate(-90 360 260)"><animate attributeName="stroke-dashoffset" from="189" to="0" dur="2s" begin="1.8s" fill="freeze"/></circle><text class="h" x="360" y="266" text-anchor="middle">5s</text></g>` +
        wire('M430 175 L520 175', 3.4) + node(520, 140, 160, 70, 'app (PID 1290)', 'running again', 3.6, 'var(--cz)') +
        txt(360, 345, 'StartLimitBurst=5 stops endless crash loops', 's', 4),
    },
    {
      tag: 'ORDER', n: 'Dependencies', t: 'Start things in the right order',
      stats: [['After', 'ordering'], ['Requires', 'hard need'], ['Wants', 'soft need'], ['Boot', 'parallel']],
      say: 'systemd starts many services at the same time to boot fast, so you tell it what depends on what. After means start me after that one. Requires means if that one fails, I fail too. Wants is softer: try to start it, but carry on without it. Here the app waits for the network and the database.',
      key: '<b>After</b> = order. <b>Requires</b> = hard dependency. <b>Wants</b> = nice to have. You usually need After plus one of the others.',
      cmd: '$ systemctl list-dependencies app\napp.service\n├─postgresql.service\n└─network-online.target',
      svg: () =>
        node(30, 60, 200, 56, 'network-online.target', '', 0.1) + node(30, 230, 200, 56, 'postgresql.service', '', 0.3) +
        wire('M230 88 L420 160', 0.8) + wire('M230 258 L420 190', 1) + txt(330, 110, 'After, Wants', 'm', 0.8) + txt(330, 250, 'After, Requires', 'm', 1) +
        node(420, 140, 160, 70, 'app.service', 'starts last', 1.4, 'var(--cz)') + wire('M580 175 L640 175', 1.8) + node(620, 150, 80, 50, 'ready', '', 2, 'var(--card)', '#12a150') +
        dot('M230 88 L420 160', 1.2, 'var(--c)', 0.9, 5) + dot('M230 258 L420 190', 1.2, 'var(--c)', 1.1, 5),
    },
    {
      tag: 'LOGS', n: 'journalctl', t: 'Every service logs to the journal',
      stats: [['Unit', 'app'], ['Since', '1 hour ago'], ['Errors', '2'], ['Follow', '-f']],
      say: 'Anything a service prints goes into the systemd journal, with the time, the unit name and the priority. You do not need to find log files. journalctl dash u app shows one service. Dash f follows new lines live, like tail. Dash p err shows only errors. Add dash dash since one hour ago to narrow it down.',
      key: '<code>journalctl -u app -f</code> is the first command to run when a service misbehaves.',
      cmd: '$ journalctl -u app --since "1 hour ago" -p err\nDec 12 10:42:02 web1 app[812]: ERROR db connection refused',
      svg: () =>
        [['nginx', 0.1], ['app', 0.3], ['sshd', 0.5]].map(([t, del], i) => node(30, 50 + i * 90, 140, 56, t, 'stdout · stderr', del) + wire(`M170 ${78 + i * 90} L270 168`, del + 0.3)).join('') +
        `<g class="pop" ${d(0.9)}><rect x="270" y="120" width="140" height="96" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="340" y="160" text-anchor="middle">journal</text><text class="s" x="340" y="180" text-anchor="middle">time · unit · level</text></g>` +
        wire('M410 168 L450 168', 1.3) + term(450, 70, 260, ['$ journalctl -u app -f', '10:41 INFO started', '10:42 ERROR db refused', '10:42 INFO restarting', '10:42 INFO started'], 1.5) +
        dot('M170 168 L270 168', 1.2, 'var(--c)', 1, 5),
    },
  ],
};
