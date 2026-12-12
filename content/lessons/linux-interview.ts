// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// The question banner shown at the top of every interview scene.
const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;

export const linuxInterview: Lesson = {
  id: 'linux-interview', t: 'Linux Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Explain what happens when you run a command', 'Compare processes and threads', 'Tell hard links from soft links', 'Read load average correctly', 'Solve the "disk full but no big files" puzzle', 'Troubleshoot a slow server step by step'],
  scenes: [
    {
      tag: 'Q1', n: 'Run a command', t: 'What happens when you type ls and press Enter?',
      stats: [['Shell', 'bash'], ['Lookup', '$PATH'], ['Syscalls', 'fork, execve'], ['Exit', '0']],
      say: 'A strong answer walks the chain. The shell reads the line and splits it into words. It checks aliases and built ins, then searches the PATH and finds slash usr slash bin slash ls. It forks a child process, the child calls execve to load ls, and ls uses system calls like openat and getdents to read the directory. It writes the output, exits with code zero, and the shell, which was waiting, prints the prompt again.',
      key: 'Say the chain: <b>parse → PATH lookup → fork → execve → syscalls → exit code → wait</b>.',
      cmd: '$ type ls\nls is /usr/bin/ls\n$ strace -f -e trace=execve,getdents64 ls',
      svg: () => q(1, 'What happens when you type ls and press Enter?') +
        ['parse', 'find in $PATH', 'fork()', 'execve()', 'read dir', 'exit 0'].map((t, i) => node(20 + (i % 3) * 235, 90 + Math.floor(i / 3) * 130, 210, 64, t, ['split into words', '/usr/bin/ls', 'child process', 'load ls binary', 'openat · getdents', 'shell prints prompt'][i], 0.3 + i * 0.35, i === 5 ? 'var(--cz)' : 'var(--card)')).join('') +
        wire('M230 122 L255 122', 0.5) + wire('M465 122 L490 122', 0.9) + wire('M595 154 Q595 190 125 220', 1.2) + wire('M230 252 L255 252', 1.6) + wire('M465 252 L490 252', 2),
    },
    {
      tag: 'Q2', n: 'Process vs thread', t: 'What is the difference between a process and a thread?',
      stats: [['Process', 'own memory'], ['Thread', 'shared memory'], ['Crash', 'process: isolated'], ['Switch', 'thread: cheaper']],
      say: 'A process has its own memory space, file handles and PID. Processes are isolated, so one crashing does not hurt another. Threads live inside a process and share its memory, which makes them cheap to create and fast to talk to each other, but a bug in one thread can corrupt data for all of them. Nginx uses processes, many app servers use threads.',
      key: '<b>Processes isolate, threads share.</b> Isolation costs memory; sharing costs safety.',
      cmd: '$ ps -eLf | grep nginx   # -L shows threads\n$ cat /proc/812/status | grep Threads',
      svg: () => q(2, 'What is the difference between a process and a thread?') +
        [0, 1].map((i) => `<g class="pop" ${d(0.3 + i * 0.3)}><rect x="${40 + i * 160}" y="90" width="140" height="200" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="${110 + i * 160}" y="116" text-anchor="middle">process ${i + 1}</text><rect x="${55 + i * 160}" y="130" width="110" height="60" rx="8" fill="var(--cz)"/><text class="s" x="${110 + i * 160}" y="165" text-anchor="middle" style="fill:var(--ink)">own memory</text><path d="M${110 + i * 160} 205 q-8 15 0 30 q8 15 0 30" fill="none" stroke="var(--c)" stroke-width="3"/></g>`).join('') +
        `<g class="pop" ${d(1.2)}><rect x="400" y="90" width="290" height="200" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="545" y="116" text-anchor="middle">one process</text><rect x="415" y="130" width="260" height="60" rx="8" fill="var(--cz)"/><text class="s" x="545" y="165" text-anchor="middle" style="fill:var(--ink)">shared memory</text>${[0, 1, 2, 3].map((j) => `<path d="M${445 + j * 66} 205 q-8 15 0 30 q8 15 0 30" fill="none" stroke="var(--c)" stroke-width="3"/>`).join('')}</g>` +
        txt(190, 320, 'isolated · heavier', 's', 1.8) + txt(545, 320, 'threads share · lighter · riskier', 's', 2),
    },
    {
      tag: 'Q3', n: 'Hard vs soft link', t: 'Hard link vs soft link?',
      stats: [['Hard link', 'same inode'], ['Soft link', 'points to path'], ['Delete original', 'soft breaks'], ['Across disks', 'soft only']],
      say: 'A file name is just a label pointing to an inode, which holds the data. A hard link is a second name for the same inode, so deleting the original name changes nothing, the data stays until the last name is gone. A soft link, or symlink, stores a path to another name. Delete the original and the symlink breaks. Symlinks can cross disks and point to folders; hard links cannot.',
      key: '<b>Hard link = another name for the same inode.</b> <b>Soft link = a pointer to a path</b> that can break.',
      cmd: '$ ln report.txt hard.txt\n$ ln -s report.txt soft.txt\n$ ls -li\n4211 report.txt  4211 hard.txt  4298 soft.txt -> report.txt',
      svg: () => q(3, 'Hard link vs soft link?') +
        node(270, 250, 180, 70, 'inode 4211', 'the actual data', 0.2, 'var(--cz)') +
        node(60, 100, 170, 50, 'report.txt', 'name', 0.5) + node(275, 100, 170, 50, 'hard.txt', 'hard link', 0.8) + node(490, 100, 170, 50, 'soft.txt', '→ report.txt', 1.1, 'var(--card)', 'var(--line)') +
        wire('M145 150 L330 250', 0.7) + wire('M360 150 L360 250', 1) + `<path class="pop flow" ${d(1.3)} d="M490 125 L230 125" fill="none" stroke="var(--mute)" stroke-width="2.2"/>` +
        cross(145, 125, 2.2) + txt(145, 180, 'delete report.txt', 's', 2.2) + txt(360, 345, 'hard.txt still works · soft.txt is now broken', 's', 2.6),
    },
    {
      tag: 'Q4', n: 'Load average', t: 'Load average is 4.0. Is that bad?',
      stats: [['Load 1m', '4.00'], ['CPU cores', '4'], ['Per core', '1.0'], ['Verdict', 'full, not overloaded']],
      say: 'It depends on the number of CPU cores. Load average is roughly how many tasks are running or waiting, averaged over one, five and fifteen minutes. On a four core machine, a load of four means every core is busy but nothing is queuing. On one core, four means three tasks are always waiting. On Linux it also counts tasks stuck waiting for disk, so high load can mean slow storage, not busy CPUs.',
      key: '<b>Divide load by cores.</b> Above 1.0 per core means queuing. On Linux, disk waits count too.',
      cmd: '$ uptime\n 10:42  up 12 days,  load average: 4.00, 3.10, 2.05\n$ nproc\n4',
      svg: () => q(4, 'Load average is 4.0. Is that bad?') +
        zone(30, 80, 310, 260, '4 CORES  ·  load 4.0', 0.2) + zone(380, 80, 310, 260, '1 CORE  ·  load 4.0', 0.4) +
        [0, 1, 2, 3].map((i) => `<g class="pop" ${d(0.6 + i * 0.15)}><rect x="${50 + i * 70}" y="120" width="60" height="60" rx="8" fill="var(--c)"/><text x="${80 + i * 70}" y="155" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">busy</text></g>`).join('') + txt(185, 230, 'every core busy, no queue', 'h', 1.4) + txt(185, 255, 'OK, but no headroom', 's', 1.5) +
        `<g class="pop" ${d(1.2)}><rect x="400" y="120" width="60" height="60" rx="8" fill="var(--c)"/><text x="430" y="155" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">busy</text></g>` +
        [0, 1, 2].map((i) => `<g class="pop" ${d(1.5 + i * 0.2)}><rect x="${480 + i * 66}" y="128" width="56" height="44" rx="8" fill="var(--card)" stroke="#e5383b" stroke-width="2" stroke-dasharray="5 3"/><text x="${508 + i * 66}" y="155" text-anchor="middle" style="font-size:12px;font-weight:600;fill:#e5383b">wait</text></g>`).join('') +
        txt(535, 230, '3 tasks always waiting', 'h', 2.2) + txt(535, 255, 'Overloaded', 's', 2.3),
    },
    {
      tag: 'Q5', n: 'Disk full puzzle', t: 'df says 100% full, du finds nothing big. Why?',
      stats: [['df', '100%'], ['du', '38 GB of 50'], ['Hidden', '12 GB'], ['Culprit', 'deleted open file']],
      say: 'Classic trap. Someone deleted a huge log file, but a running process still has it open. The name is gone, so du cannot see it, but the space is not freed until the process closes the file. Find it with lsof plus L one, which lists open files with no names left. Restart the process, or truncate the file through slash proc, and the space comes back.',
      key: 'Space is freed when the <b>last open handle closes</b>, not when the name is deleted. Use <code>lsof +L1</code>.',
      cmd: '$ sudo lsof +L1\nnginx  812  www  5w  REG  12G  0  /var/log/nginx/access.log (deleted)\n$ sudo systemctl reload nginx',
      svg: () => q(5, 'df says 100% full, du finds nothing big. Why?') +
        meter(40, 100, 300, 'df  (what the disk sees)', '50 / 50 GB', 1, 0.3, '#e5383b') + meter(40, 170, 300, 'du  (files with names)', '38 / 50 GB', 0.76, 0.6) +
        node(420, 90, 260, 60, 'nginx (PID 812)', 'still writing to fd 5', 1, 'var(--cz)') + wire('M550 150 L550 200', 1.4) +
        `<g class="pop" ${d(1.6)}><rect x="430" y="200" width="240" height="64" rx="10" fill="var(--card)" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/><text class="h" x="550" y="228" text-anchor="middle">access.log (deleted)</text><text class="s" x="550" y="248" text-anchor="middle">12 GB, no name, still open</text></g>` +
        term(40, 260, 340, ['$ sudo lsof +L1', '… access.log (deleted)  12G'], 2.2) + txt(550, 300, 'reload nginx → 12 GB freed', 'h', 2.8),
    },
    {
      tag: 'Q6', n: 'Slow server', t: 'The server is slow. Walk me through it.',
      stats: [['Method', 'USE'], ['CPU', 'top · mpstat'], ['Memory', 'free · vmstat'], ['Disk / net', 'iostat · ss']],
      say: 'Show a method, not random commands. Start with uptime for load. Then check each resource for utilisation, saturation and errors, the USE method. CPU with top or mpstat. Memory with free and vmstat, watching for swapping. Disk with iostat, looking at wait time. Network with ss and the error counters. Finally read the logs with journalctl or dmesg. State what you would look for at each step.',
      key: 'Use the <b>USE method</b>: for every resource check <b>Utilisation, Saturation, Errors</b>, then the logs.',
      cmd: '$ uptime; top -bn1 | head; free -h; vmstat 1 5; iostat -xz 1 3; ss -s; dmesg -T | tail',
      svg: () => q(6, 'The server is slow. Walk me through it.') +
        [['1', 'uptime', 'load trend'], ['2', 'CPU', 'top · mpstat'], ['3', 'Memory', 'free · vmstat · swap?'], ['4', 'Disk', 'iostat %util · await'], ['5', 'Network', 'ss · errors · drops'], ['6', 'Logs', 'journalctl · dmesg']].map(([n, t, s], i) =>
          `<g class="pop" ${d(0.3 + i * 0.35)}><circle cx="60" cy="${102 + i * 46}" r="16" fill="var(--c)"/><text x="60" y="${107 + i * 46}" text-anchor="middle" style="fill:#fff;font-weight:700">${n}</text><text class="h" x="90" y="${107 + i * 46}">${t}</text><text class="s" x="200" y="${107 + i * 46}">${s}</text></g>`).join('') +
        zone(420, 90, 270, 250, 'FOR EACH RESOURCE', 0.6) + ['Utilisation', 'Saturation', 'Errors'].map((t, i) => node(440, 120 + i * 70, 230, 54, t, ['how busy is it?', 'is work queuing?', 'is anything failing?'][i], 1 + i * 0.4, 'var(--cz)')).join(''),
    },
  ],
};
