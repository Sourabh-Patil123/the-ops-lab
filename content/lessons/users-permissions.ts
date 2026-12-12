// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A row of a config file like /etc/passwd, split into coloured fields.
const fields = (x, y, parts, del) => {
  let cx = x;
  return parts.map(([t, hot], i) => { const w = t.length * 8.2 + 14; const s = `<g class="pop" ${d(del + i * 0.12)}><rect x="${cx}" y="${y}" width="${w}" height="30" rx="6" fill="${hot ? 'var(--cz)' : 'var(--zone)'}" stroke="${hot ? 'var(--c)' : 'var(--line)'}"/><text class="m" x="${cx + w / 2}" y="${y + 20}" text-anchor="middle">${t}</text></g>`; cx += w + 4; return s; }).join('');
};
const person = (x, y, t, del, col = 'var(--c)') =>
  `<g class="pop" ${d(del)}><circle cx="${x}" cy="${y}" r="16" fill="${col}"/><path d="M${x - 24} ${y + 46} Q${x - 24} ${y + 20} ${x} ${y + 20} Q${x + 24} ${y + 20} ${x + 24} ${y + 46} Z" fill="${col}"/><text class="h" x="${x}" y="${y + 68}" text-anchor="middle">${t}</text></g>`;

export const usersPermissions: Lesson = {
  id: 'users-permissions', t: 'Users, Groups and sudo', min: 8, lvl: 'Beginner',
  will: ['Read /etc/passwd and know what a UID is', 'Use groups to share access', 'Change ownership with chown', 'Run admin commands safely with sudo', 'Run apps as limited service accounts', 'Log in with SSH keys instead of passwords'],
  scenes: [
    {
      tag: 'SETUP', n: 'Users', t: 'Every user is a number',
      stats: [['root UID', '0'], ['System users', '1–999'], ['People', '1000+'], ['File', '/etc/passwd']],
      say: 'Linux tracks users by a number called the UID. Root is always zero and can do anything. Numbers below a thousand are system users made for services, like www data for the web server. People start at a thousand. Each line of etc passwd lists a user name, UID, group ID, home folder and login shell.',
      key: 'The kernel only sees <b>numbers</b>. UID 0 is root. Names are just labels in <code>/etc/passwd</code>.',
      cmd: '$ id sourabh\nuid=1000(sourabh) gid=1000(sourabh) groups=1000(sourabh),27(sudo),998(docker)',
      svg: () =>
        txt(40, 50, '/etc/passwd', 'h', 0, 'start') +
        fields(40, 70, [['root', 1], ['x'], ['0', 1], ['0'], ['root'], ['/root'], ['/bin/bash']], 0.2) +
        fields(40, 120, [['www-data', 1], ['x'], ['33', 1], ['33'], ['/var/www'], ['/usr/sbin/nologin']], 0.8) +
        fields(40, 170, [['sourabh', 1], ['x'], ['1000', 1], ['1000'], ['/home/sourabh'], ['/bin/bash']], 1.4) +
        txt(68, 222, 'name', 's', 2) + txt(150, 222, 'UID', 's', 2) +
        person(150, 260, 'root · 0', 2.2, '#e5383b') + person(360, 260, 'www-data · 33', 2.4, 'var(--mute)') + person(570, 260, 'sourabh · 1000', 2.6),
    },
    {
      tag: 'GROUPS', n: 'Groups', t: 'Groups share access between users',
      stats: [['Groups', '3'], ['docker', '2 members'], ['sudo', '1 member'], ['File', '/etc/group']],
      say: 'A group is a named set of users. Give a group access to something and every member gets it. Add yourself to the docker group and you can run docker without sudo. Add two developers to a deploy group and they can both write to the release folder. You need to log out and back in for new groups to apply.',
      key: 'Grant access to <b>groups, not people</b>. <code>usermod -aG</code> adds a user; the <b>-a</b> keeps existing groups.',
      cmd: '$ sudo usermod -aG docker sourabh\n$ newgrp docker   # or log out and in',
      svg: () =>
        person(80, 60, 'sourabh', 0.1) + person(80, 220, 'priya', 0.3, '#0e7490') +
        zone(240, 30, 200, 90, 'GROUP  sudo', 0.6) + zone(240, 150, 200, 90, 'GROUP  docker', 0.8) + zone(240, 270, 200, 90, 'GROUP  deploy', 1) +
        wire('M110 90 L240 75', 1.2) + wire('M110 100 L240 195', 1.3) + wire('M110 250 L240 205', 1.4) + wire('M110 260 L240 315', 1.5) +
        node(500, 45, 200, 60, 'run sudo', 'admin commands', 1.7, 'var(--cz)') + node(500, 165, 200, 60, '/var/run/docker.sock', 'run containers', 1.9, 'var(--cz)') + node(500, 285, 200, 60, '/srv/releases', 'write builds', 2.1, 'var(--cz)') +
        wire('M440 75 L500 75', 1.8) + wire('M440 195 L500 195', 2) + wire('M440 315 L500 315', 2.2),
    },
    {
      tag: 'OWNERSHIP', n: 'Ownership', t: 'Every file has an owner and a group',
      stats: [['Owner', 'deploy'], ['Group', 'www'], ['Mode', '640'], ['Others', 'no access']],
      say: 'Each file belongs to one user and one group. The permissions you saw earlier, read, write and execute, apply to the owner, the group and everyone else. chown changes who owns a file. chmod changes what each of them may do. Use dash R to apply it to a whole folder, but be careful, it is easy to break things.',
      key: '<code>chown user:group file</code> sets <b>who</b>. <code>chmod 640 file</code> sets <b>what they can do</b>.',
      cmd: '$ sudo chown -R deploy:www /srv/app\n$ chmod 640 /srv/app/.env\n$ ls -l /srv/app/.env\n-rw-r----- 1 deploy www 220 .env',
      svg: () =>
        `<g class="pop"><path d="M290 40 L410 40 L440 70 L440 190 L290 190 Z" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><path d="M410 40 L410 70 L440 70" fill="none" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="365" y="110" text-anchor="middle">.env</text><text class="m" x="365" y="134" text-anchor="middle">-rw-r-----</text></g>` +
        person(110, 70, 'deploy · owner', 0.5) + person(620, 70, 'www · group', 0.8, '#0e7490') + person(365, 250, 'others', 1.1, 'var(--mute)') +
        wire('M134 100 L290 110', 1.4) + wire('M596 100 L440 110', 1.6) + txt(210, 92, 'rw-  read + write', 'm', 1.4) + txt(520, 92, 'r--  read', 'm', 1.6) +
        cross(365, 215, 2) + txt(365, 345, '---  no access', 'm', 2.1),
    },
    {
      tag: 'PRIVILEGE', n: 'sudo', t: 'sudo: borrow root for one command',
      stats: [['Rule file', '/etc/sudoers'], ['Group', 'sudo'], ['Timeout', '15 min'], ['Logged', 'yes']],
      say: 'Logging in as root is risky, one typo can wreck the system. Instead, normal users run sudo before a single command. sudo checks the sudoers rules to see if you are allowed, asks for your own password, runs that one command as root, and writes it to the log. Edit sudoers only with visudo, which checks for mistakes.',
      key: 'Never work as root. Use <b>sudo per command</b>, so every admin action is allowed by a rule and logged.',
      cmd: '$ sudo systemctl restart nginx\n[sudo] password for sourabh:\n$ sudo visudo   # safe way to edit rules',
      svg: () =>
        person(70, 140, 'sourabh', 0.1) + wire('M100 170 L190 170', 0.4) + txt(145, 158, 'sudo …', 'm', 0.4) +
        node(190, 135, 150, 70, '/etc/sudoers', '%sudo ALL=(ALL) ALL', 0.6, 'var(--cz)') + wire('M340 170 L410 170', 1.2) + txt(375, 158, 'allowed', 'm', 1.2) +
        node(410, 135, 140, 70, 'runs as root', 'one command', 1.4) + wire('M480 205 L480 260', 1.8) + node(400, 260, 160, 56, 'auth.log', 'who · when · what', 2, 'var(--card)', 'var(--line)') +
        node(590, 135, 110, 70, 'nginx', 'restarted', 1.7, 'var(--card)', '#12a150') + wire('M550 170 L590 170', 1.6) +
        dot('M100 170 L190 170 L340 170 L410 170 L550 170 L590 170', 3, 'var(--c)', 0.8, 6),
    },
    {
      tag: 'LEAST PRIVILEGE', n: 'Service accounts', t: 'Apps run as their own limited user',
      stats: [['App user', 'appuser'], ['Shell', 'nologin'], ['Can write', '/srv/app only'], ['Blast radius', 'small']],
      say: 'Never run an app as root. Make a system user just for it, with no login shell and access only to its own folder. If attackers break into the app, they get that weak user, not the whole machine. They cannot read other apps\' secrets or install anything. This idea is called least privilege.',
      key: '<b>Least privilege</b>: each process gets only the access it needs. A hacked app should hit walls.',
      cmd: '$ sudo useradd --system --no-create-home --shell /usr/sbin/nologin appuser\n$ sudo chown -R appuser: /srv/app',
      svg: () =>
        zone(20, 20, 680, 340, 'SERVER', 0) +
        `<g class="pop" ${d(0.3)}><rect x="50" y="60" width="200" height="160" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="150" y="90" text-anchor="middle">/srv/app</text><text class="s" x="150" y="110" text-anchor="middle">owned by appuser</text></g>` +
        node(80, 130, 140, 60, 'app', 'runs as appuser', 0.6) +
        node(320, 60, 170, 56, '/etc/shadow', 'passwords', 0.9, 'var(--card)', 'var(--line)') + node(320, 140, 170, 56, '/srv/billing', 'other app', 1, 'var(--card)', 'var(--line)') + node(520, 60, 160, 56, 'apt install', 'system changes', 1.1, 'var(--card)', 'var(--line)') + node(520, 140, 160, 56, 'sshd config', '', 1.2, 'var(--card)', 'var(--line)') +
        `<path class="pop" ${d(1.6)} d="M220 160 L320 88" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/><path class="pop" ${d(1.7)} d="M220 165 L320 168" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/>` + cross(300, 100, 1.9) + cross(300, 168, 2) +
        txt(360, 270, 'Attacker gets appuser, not root', 'h', 2.3) + txt(360, 295, 'Permission denied, everywhere outside /srv/app', 's', 2.4),
    },
    {
      tag: 'ACCESS', n: 'SSH keys', t: 'Log in with keys, not passwords',
      stats: [['Key type', 'ed25519'], ['Private key', 'stays on laptop'], ['Passwords', 'disabled'], ['Brute force', 'useless']],
      say: 'Passwords can be guessed. SSH keys come in pairs. The private key stays on your laptop. The public key goes into authorized keys on the server. When you connect, the server sends a challenge only your private key can sign. Once keys work, turn off password login so bots trying millions of passwords get nowhere.',
      key: '<b>Public key on the server, private key never leaves you.</b> Then set <code>PasswordAuthentication no</code>.',
      cmd: '$ ssh-keygen -t ed25519\n$ ssh-copy-id sourabh@web1\n# /etc/ssh/sshd_config\nPasswordAuthentication no',
      svg: () =>
        zone(20, 60, 230, 240, 'YOUR LAPTOP', 0.1) + zone(470, 60, 230, 240, 'SERVER  web1', 0.2) +
        `<g class="pop" ${d(0.5)}><circle cx="100" cy="160" r="20" fill="none" stroke="var(--c)" stroke-width="5"/><path d="M120 160 L200 160 M180 160 L180 178 M195 160 L195 174" stroke="var(--c)" stroke-width="5" stroke-linecap="round"/><text class="s" x="135" y="210" text-anchor="middle" style="font-weight:600;fill:var(--ink)">private key</text></g>` +
        node(490, 130, 190, 60, 'authorized_keys', 'public key', 0.9, 'var(--cz)') +
        wire('M250 120 L470 120', 1.3) + txt(360, 108, 'challenge', 'm', 1.3) + wire('M470 220 L250 220', 1.9) + txt(360, 208, 'signed ✓', 'm', 1.9) +
        dot('M470 120 L250 120', 1.2, 'var(--mute)', 1.4, 5) + dot('M250 220 L470 220', 1.2, 'var(--c)', 2, 6) +
        node(490, 230, 190, 50, 'password bot', 'rejected', 2.4, 'var(--card)', '#e5383b') + cross(668, 238, 2.6),
    },
  ],
};
