// A pretend Ansible control node managing web1, web2 (Amazon Linux) and db1 (Ubuntu).
export type Res = { out: string; err?: boolean; why: string };
type Host = { name: string; ip: string; os: 'Amazon' | 'Ubuntu'; family: 'RedHat' | 'Debian'; pkgs: Set<string>; svc: Record<string, 'started' | 'stopped'>; enabled: Set<string>; files: Record<string, string>; users: Set<string> };

const INVENTORY = `[web]
web1 ansible_host=10.0.1.21
web2 ansible_host=10.0.1.22

[db]
db1 ansible_host=10.0.2.31 ansible_user=root

[all:vars]
ansible_user=ec2-user
ansible_ssh_private_key_file=~/.ssh/ansible_key
`;
const CFG = `[defaults]
inventory = inventory.ini
remote_user = ec2-user
private_key_file = ~/.ssh/ansible_key
forks = 5
`;
const WEB = `---
- name: Configure web servers
  hosts: web
  become: true
  vars:
    http_port: 80
  tasks:
    - name: Install nginx
      dnf: { name: nginx, state: present }
      tags: [install]
    - name: Nginx config from template
      template: { src: templates/nginx.conf.j2, dest: /etc/nginx/nginx.conf }
      notify: restart nginx
      tags: [config]
    - name: Home page
      copy: { src: files/index.html, dest: /usr/share/nginx/html/index.html }
      tags: [deploy]
    - name: Start and enable nginx
      service: { name: nginx, state: started, enabled: true }
      tags: [install]
  handlers:
    - name: restart nginx
      service: { name: nginx, state: restarted }
`;
const BROKEN = `---
- name: Developer tools
  hosts: web
  become: true
  tasks:
    - name: Install git
     dnf:
        name: git
        state: present
`;
const DEPLOY = `---
- name: Deploy shop.war to Tomcat
  hosts: web
  become: true
  serial: 1
  vars_files:
    - secrets.yml
  tasks:
    - name: Copy the new release
      copy: { src: shop.war, dest: /opt/tomcat/webapps/shop.war, owner: tomcat }
    - name: Wait until the app answers
      uri: { url: "http://localhost:8080/shop/", status_code: 200 }
      register: r
      until: r.status == 200
      retries: 10
      delay: 6
`;
const USERS = `---
- name: Team accounts
  hosts: all
  become: true
  tasks:
    - name: Install packages (Red Hat family)
      dnf: { name: [git, htop], state: present }
      when: ansible_os_family == "RedHat"
    - name: Install packages (Debian family)
      apt: { name: [git, htop], state: present, update_cache: true }
      when: ansible_os_family == "Debian"
    - name: Create team users
      user: { name: "{{ item }}", state: present }
      loop: [asha, ravi, meera]
`;
const SECRETS_PLAIN = `tomcat_deploy_password: Chang3-Me-Please\n`;
const VAULTED = `$ANSIBLE_VAULT;1.1;AES256\n61386139623865313434336536383862353334306136643533\n3966363338343735386633653438646130376634386533650a\n`;

const mkHost = (name: string, ip: string, os: Host['os']): Host => ({ name, ip, os, family: os === 'Amazon' ? 'RedHat' : 'Debian', pkgs: new Set(['python3', 'openssh-server']), svc: { sshd: 'started' }, enabled: new Set(['sshd']), files: {}, users: new Set(['ec2-user']) });

const parseKV = (s: string) => { const o: Record<string, string> = {}; for (const m of s.matchAll(/(\w+)=("[^"]*"|'[^']*'|\S+)/g)) o[m[1]] = m[2].replace(/^["']|["']$/g, ''); return o; };
const tokens = (c: string) => (c.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => x.replace(/^(["'])(.*)\1$/, '$2'));
const bar = (s: string) => `${s} ${'*'.repeat(Math.max(3, 56 - s.length))}`;

export function makeAnsible() {
  const files: Record<string, string> = {
    'inventory.ini': INVENTORY, 'ansible.cfg': CFG, 'web.yml': WEB, 'broken.yml': BROKEN, 'deploy.yml': DEPLOY, 'users.yml': USERS, 'secrets.yml': SECRETS_PLAIN,
    'templates/nginx.conf.j2': 'server {\n    listen {{ http_port }};\n    server_name {{ inventory_hostname }};\n    root /usr/share/nginx/html;\n}\n',
    'files/index.html': '<h1>Deployed by Ansible</h1>\n', 'shop.war': '(binary web archive, 4.2 MB)\n', 'group_vars/web.yml': '# variables for every host in [web]\n',
  };
  const hosts: Record<string, Host> = { web1: mkHost('web1', '10.0.1.21', 'Amazon'), web2: mkHost('web2', '10.0.1.22', 'Amazon'), db1: mkHost('db1', '10.0.2.31', 'Ubuntu') };
  for (const h of ['web1', 'web2']) { hosts[h].pkgs.add('tomcat'); hosts[h].svc.tomcat = 'started'; hosts[h].users.add('tomcat'); }
  const groups = (): Record<string, string[]> => { const g: Record<string, string[]> = { all: [] }; let cur = ''; for (const ln of (files['inventory.ini'] || '').split('\n')) { const t = ln.trim(); const m = t.match(/^\[([\w:]+)\]$/); if (m) { cur = m[1]; if (!cur.includes(':')) g[cur] = g[cur] || []; continue; } if (!t || t.startsWith('#') || cur.includes(':')) continue; const n = t.split(/\s+/)[0]; if (hosts[n]) { (g[cur] = g[cur] || []).push(n); if (!g.all.includes(n)) g.all.push(n); } } return g; };
  const hostLine = (n: string) => (files['inventory.ini'] || '').split('\n').find((l) => l.trim().startsWith(n + ' ')) || '';
  const reach = (n: string): string | null => { const l = hostLine(n); if (/ansible_user=root\b/.test(l)) return `Failed to connect to the host via ssh: root@${hosts[n].ip}: Permission denied (publickey).`; return null; };
  const resolve = (pat: string): string[] | null => { const g = groups(); const out: string[] = []; for (const p of pat.split(/[,:]/).filter(Boolean)) { if (g[p]) out.push(...g[p]); else if (g.all.includes(p)) out.push(p); else return null; } return [...new Set(out)]; };
  let vaultPass = '';

  const ls = (a: string[]): Res => {
    const dir = (a.find((x) => !x.startsWith('-')) || '').replace(/\/$/, '');
    const names = new Set<string>(); for (const f of Object.keys(files)) { if (dir && !f.startsWith(dir + '/')) continue; const rest = dir ? f.slice(dir.length + 1) : f; names.add(rest.includes('/') ? rest.split('/')[0] + '/' : rest); }
    if (!names.size) return { out: `ls: cannot access '${dir}': No such file or directory`, err: true, why: 'That folder does not exist here.' };
    return { out: [...names].sort().join('  '), why: dir ? `Files inside ${dir}/.` : 'The Ansible project: inventory.ini (which servers), ansible.cfg (settings), playbooks (*.yml), templates/ and files/. Start with: cat inventory.ini' };
  };

  // -------- ad-hoc --------
  const adhoc = (raw: string): Res => {
    const t = tokens(raw); let pat = ''; let mod = 'command'; let args = ''; let become = false; let check = false;
    for (let i = 1; i < t.length; i++) { const x = t[i]; if (x === '-m') mod = t[++i] || ''; else if (x === '-a') args = t[++i] || ''; else if (x === '-b' || x === '--become') become = true; else if (x === '-C' || x === '--check') check = true; else if (x === '-i') i++; else if (!x.startsWith('-') && !pat) pat = x; }
    if (!pat) return { out: 'usage: ansible <host-pattern> [-m MODULE] [-a ARGS] [-b]', err: true, why: 'Say which hosts first: all, web, db, or a host name like web1.' };
    const hs = resolve(pat);
    if (!hs) return { out: `[WARNING]: Could not match supplied host pattern, ignoring: ${pat}\n[WARNING]: No hosts matched, nothing to do`, err: true, why: `"${pat}" is not a group or host in inventory.ini. Groups here: ${Object.keys(groups()).join(', ')}.` };
    const kv = parseKV(args); const outs: string[] = []; let anyFail = false; let anyChanged = false;
    for (const n of hs) {
      const h = hosts[n]; const bad = reach(n);
      if (bad) { outs.push(`${n} | UNREACHABLE! => {\n    "changed": false,\n    "msg": "${bad}",\n    "unreachable": true\n}`); anyFail = true; continue; }
      const ok = (changed: boolean, extra = '') => { if (changed) anyChanged = true; outs.push(`${n} | ${changed ? 'CHANGED' : 'SUCCESS'} => {\n    "changed": ${changed}${extra}\n}`); };
      const fail = (msg: string) => { anyFail = true; outs.push(`${n} | FAILED! => {\n    "changed": false,\n    "msg": "${msg}"\n}`); };
      const needRoot = () => { if (!become) { fail(mod === 'user' ? 'useradd: Permission denied.' : 'This command has to be run under the root user.'); return true; } return false; };
      if (mod === 'ping') { outs.push(`${n} | SUCCESS => {\n    "changed": false,\n    "ping": "pong"\n}`); continue; }
      if (mod === 'setup') {
        const facts: Record<string, string> = { ansible_hostname: `"${n}"`, ansible_distribution: `"${h.os}"`, ansible_distribution_version: h.os === 'Amazon' ? '"2023"' : '"22.04"', ansible_os_family: `"${h.family}"`, ansible_pkg_mgr: h.family === 'RedHat' ? '"dnf"' : '"apt"', ansible_default_ipv4: `{"address": "${h.ip}"}`, ansible_processor_vcpus: n === 'db1' ? '4' : '2', ansible_memtotal_mb: n === 'db1' ? '15731' : '3834' };
        const f = (kv.filter || '*').replace(/\*/g, '.*'); const re = new RegExp('^' + f + '$');
        const sel = Object.entries(facts).filter(([k]) => re.test(k));
        outs.push(`${n} | SUCCESS => {\n    "ansible_facts": {\n${sel.map(([k, v]) => `        "${k}": ${v}`).join(',\n')}\n    },\n    "changed": false\n}`); continue;
      }
      if (mod === 'command' || mod === 'shell' || mod === 'raw') {
        const c = args.trim(); if (!c) { fail('no command given'); continue; }
        if (mod === 'command' && /[|><;&]/.test(c)) { fail(`[Errno 2] No such file or directory: b'${c.split(/\s*[|><;&]/)[0].split(' ').pop()}'... the command module does not run a shell, so | > ; are passed as plain arguments`); continue; }
        const user = become ? 'root' : 'ec2-user'; let o = '';
        if (/^uptime/.test(c)) o = ` 10:4${n.length} up ${n === 'db1' ? 41 : 3} days,  2 users,  load average: 0.0${n.length}, 0.03, 0.01`;
        else if (/^hostname/.test(c)) o = n;
        else if (/^whoami/.test(c)) o = user;
        else if (/^df/.test(c)) o = `Filesystem      Size  Used Avail Use% Mounted on\n/dev/xvda1       20G  ${n === 'web2' ? '17G  3.0G  85%' : '6.1G   14G  31%'} /`;
        else if (/^free/.test(c)) o = `               total        used        free\nMem:            ${n === 'db1' ? '15731   9012   6719' : '3834    1210    2624'}`;
        else if (/os-release/.test(c)) o = h.os === 'Amazon' ? 'NAME="Amazon Linux"\nVERSION="2023"' : 'NAME="Ubuntu"\nVERSION="22.04.4 LTS (Jammy Jellyfish)"';
        else if (/systemctl\s+(status|is-active)\s+(\S+)/.test(c)) { const s = c.match(/systemctl\s+\S+\s+(\S+)/)![1]; const st = h.svc[s]; if (!st && !h.pkgs.has(s)) { outs.push(`${n} | FAILED | rc=4 >>\nUnit ${s}.service could not be found.non-zero return code`); anyFail = true; continue; } o = st === 'started' ? 'active' : 'inactive'; }
        else if (/grep\s+-c|wc\s+-l/.test(c) && mod === 'shell') o = String(h.svc.nginx === 'started' ? 3 : 0);
        else if (/^ps/.test(c) && mod === 'shell') o = h.svc.nginx === 'started' ? 'root  812  nginx: master process\nnginx 813  nginx: worker process' : '';
        else if (/python3/.test(c) && mod === 'raw') o = 'Package python3 is already installed.';
        else o = '';
        outs.push(`${n} | CHANGED | rc=0 >>\n${o}`); anyChanged = true; continue;
      }
      if (['dnf', 'yum', 'apt', 'package'].includes(mod)) {
        if (needRoot()) continue;
        if ((mod === 'dnf' || mod === 'yum') && h.family === 'Debian') { fail(`Could not find a module for ${mod}... ${n} is Ubuntu: use apt, or the generic package module`); continue; }
        if (mod === 'apt' && h.family === 'RedHat') { fail(`Failed to find required executable "apt-get" in paths: /usr/sbin:/usr/bin`); continue; }
        const names = (kv.name || '').replace(/^\[|\]$/g, '').split(',').map((x) => x.trim()).filter(Boolean); const state = kv.state || 'present';
        if (!names.length) { fail('missing required argument: name'); continue; }
        if (names.some((x) => /nginxx|apache$/.test(x))) { fail(`No package ${names.find((x) => /nginxx|apache$/.test(x))} available.`); continue; }
        let ch = false; for (const p of names) { if (state === 'absent') { if (h.pkgs.has(p)) { ch = true; if (!check) { h.pkgs.delete(p); delete h.svc[p]; } } } else if (!h.pkgs.has(p) || state === 'latest' && p === 'nginx' && false) { ch = true; if (!check) { h.pkgs.add(p); if (['nginx', 'httpd', 'mariadb-server'].includes(p)) h.svc[p.replace('-server', '')] = h.svc[p.replace('-server', '')] || 'stopped'; } } }
        ok(ch, ch ? `,\n    "results": ["${state === 'absent' ? 'Removed' : 'Installed'}: ${names.join(', ')}"]` : `,\n    "msg": "Nothing to do"`); continue;
      }
      if (mod === 'service' || mod === 'systemd') {
        if (needRoot()) continue;
        const s = kv.name; if (!s) { fail('missing required argument: name'); continue; }
        if (!(s in h.svc)) { fail(`Could not find the requested service ${s}: host`); continue; }
        let ch = false; const st = kv.state;
        if (st === 'started' && h.svc[s] !== 'started') ch = true; if (st === 'stopped' && h.svc[s] !== 'stopped') ch = true; if (st === 'restarted' || st === 'reloaded') ch = true;
        if (kv.enabled && /true|yes/.test(kv.enabled) && !h.enabled.has(s)) ch = true;
        if (!check) { if (st === 'started' || st === 'restarted' || st === 'reloaded') h.svc[s] = 'started'; if (st === 'stopped') h.svc[s] = 'stopped'; if (kv.enabled && /true|yes/.test(kv.enabled)) h.enabled.add(s); }
        ok(ch, `,\n    "name": "${s}",\n    "state": "${h.svc[s]}"`); continue;
      }
      if (mod === 'copy' || mod === 'template') {
        const dest = kv.dest; if (!dest) { fail('missing required argument: dest'); continue; }
        if (/^\/(etc|usr|opt|var)/.test(dest) && !become) { fail(`Destination ${dest.replace(/\/[^/]*$/, '')} not writable`); continue; }
        const body = kv.content ?? (kv.src ? files[kv.src] : undefined); if (body === undefined) { fail(`Could not find or access '${kv.src}'`); continue; }
        const ch = h.files[dest] !== body; if (!check) h.files[dest] = body; ok(ch, `,\n    "dest": "${dest}"`); continue;
      }
      if (mod === 'user') { if (needRoot()) continue; const u = kv.name; if (!u) { fail('missing required argument: name'); continue; } const del = kv.state === 'absent'; const ch = del ? h.users.has(u) : !h.users.has(u); if (!check) { if (del) h.users.delete(u); else h.users.add(u); } ok(ch, `,\n    "name": "${u}"`); continue; }
      if (mod === 'file') { const p = kv.path || kv.dest; if (!p) { fail('missing required argument: path'); continue; } if (/^\/(etc|usr|opt|var)/.test(p) && !become) { fail(`There was an issue creating ${p} as requested: [Errno 13] Permission denied`); continue; } const key = 'dir:' + p; const ch = !h.files[key]; if (!check) h.files[key] = kv.state || 'directory'; ok(ch, `,\n    "path": "${p}"`); continue; }
      return { out: `ERROR! couldn't resolve module/action '${mod}'. This often indicates a misspelling, missing collection, or incorrect module path.`, err: true, why: 'Modules here: ping, setup, command, shell, raw, dnf, yum, apt, package, service, copy, template, file, user. ansible-doc -l lists them all on a real system.' };
    }
    const whys: Record<string, string> = {
      ping: 'ping is not ICMP ping: it logs in over SSH and runs a tiny Python module, so "pong" proves SSH, the user, the key and Python all work.',
      setup: 'setup gathers facts: OS, IPs, CPUs, memory. Playbooks use them in templates and when: conditions. filter= narrows the output.',
      command: 'The default module. It runs the program directly, with no shell, so pipes and > do not work (use -m shell for those). It always reports CHANGED because Ansible cannot know what the command did.',
      shell: 'shell runs through /bin/sh, so pipes, > and $VARS work. Like command, it always reports CHANGED. Prefer a real module when one exists.',
      raw: 'raw sends the command straight over SSH, with no Python needed. Its main job: installing Python on a brand-new server.',
      dnf: 'Package modules take a desired state. Run it again and it says SUCCESS "changed": false, because the package is already there: idempotence.',
      service: 'state=started is a desired state, not an action: a second run changes nothing. enabled=true makes it start at boot.',
      copy: 'copy sends a file from the control node. It compares checksums, so an identical file reports changed: false.',
    };
    let why = whys[mod] || whys[mod === 'yum' || mod === 'apt' || mod === 'package' ? 'dnf' : mod === 'systemd' ? 'service' : mod === 'template' ? 'copy' : ''] || `The ${mod} module ran on ${hs.join(', ')}.`;
    if (outs.some((o) => o.includes('UNREACHABLE'))) why = 'UNREACHABLE means Ansible could not even log in. Look at the message: "root@... Permission denied (publickey)": db1 is set to log in as root, and root login is disabled on that server (as it should be). Fix the inventory to use ec2-user: cat inventory.ini, then sed -i \'s/ansible_user=root/ansible_user=ec2-user/\' inventory.ini';
    else if (outs.some((o) => o.includes('under the root user') || o.includes('Permission denied') || o.includes('not writable'))) why = 'You are logged in as ec2-user, a normal user. Add -b (become) so Ansible uses sudo for this task: ' + raw.replace(/^ansible\s+/, 'ansible ') + ' -b';
    else if (outs.some((o) => o.includes('is Ubuntu'))) why = 'db1 runs Ubuntu, which uses apt, not dnf. Target only the web group, use -m apt for db1, or use the generic package module that picks the right tool.';
    else if (outs.some((o) => o.includes('does not run a shell'))) why = 'command does not use a shell, so the | was passed as a plain argument. Use -m shell for pipes and redirects.';
    else if (check) why += ' (-C / --check: a dry run, nothing was changed.)';
    else if (anyChanged && ['dnf', 'yum', 'apt', 'package', 'service', 'copy', 'user', 'file'].includes(mod)) why += ' Run the same command again and watch CHANGED turn into SUCCESS.';
    return { out: outs.join('\n'), err: anyFail && !anyChanged && !outs.some((o) => o.includes('SUCCESS')), why };
  };

  // -------- playbooks --------
  type Task = { name: string; tags: string[]; run: (h: Host, ctx: Ctx) => 'ok' | 'changed' | 'skipping' | string; notify?: string; diff?: (h: Host, ctx: Ctx) => string };
  type Ctx = { check: boolean; vars: Record<string, string> };
  const port = (ctx: Ctx) => ctx.vars.http_port || (files['web.yml'].match(/http_port:\s*(\d+)/) || [])[1] || '80';
  const conf = (h: Host, ctx: Ctx) => `server {\n    listen ${port(ctx)};\n    server_name ${h.name};\n    root /usr/share/nginx/html;\n}\n`;
  const setFile = (h: Host, ctx: Ctx, p: string, body: string) => { if (h.files[p] === body) return 'ok'; if (!ctx.check) h.files[p] = body; return 'changed'; };
  const install = (pk: string[]) => (h: Host, ctx: Ctx) => { const miss = pk.filter((p) => !h.pkgs.has(p)); if (!miss.length) return 'ok'; if (!ctx.check) miss.forEach((p) => { h.pkgs.add(p); if (p === 'nginx') h.svc.nginx = h.svc.nginx || 'stopped'; }); return 'changed'; };
  const books: Record<string, { play: string; hostsOf: () => string[]; serial?: number; vault?: boolean; tasks: Task[]; handlers?: Record<string, (h: Host, ctx: Ctx) => void> }> = {
    'web.yml': { play: 'Configure web servers', hostsOf: () => groups().web || [], tasks: [
      { name: 'Install nginx', tags: ['install'], run: install(['nginx']) },
      { name: 'Nginx config from template', tags: ['config'], notify: 'restart nginx', run: (h, ctx) => h.pkgs.has('nginx') || ctx.check ? setFile(h, ctx, '/etc/nginx/nginx.conf', conf(h, ctx)) : 'Destination directory /etc/nginx does not exist', diff: (h, ctx) => { const old = h.files['/etc/nginx/nginx.conf']; const nw = conf(h, ctx); if (old === nw) return ''; const o = (old || '').split('\n'); const w = nw.split('\n'); return `--- before: /etc/nginx/nginx.conf\n+++ after: templates/nginx.conf.j2\n${w.map((l, i) => (o[i] === l ? '  ' + l : (o[i] ? '- ' + o[i] + '\n' : '') + '+ ' + l)).filter((l) => l.replace(/[+ -]/g, '')).join('\n')}`; } },
      { name: 'Home page', tags: ['deploy'], run: (h, ctx) => setFile(h, ctx, '/usr/share/nginx/html/index.html', files['files/index.html']) },
      { name: 'Start and enable nginx', tags: ['install'], run: (h, ctx) => { if (!h.pkgs.has('nginx')) return ctx.check ? 'changed' : 'Could not find the requested service nginx: host'; if (h.svc.nginx === 'started' && h.enabled.has('nginx')) return 'ok'; if (!ctx.check) { h.svc.nginx = 'started'; h.enabled.add('nginx'); } return 'changed'; } },
    ], handlers: { 'restart nginx': (h, ctx) => { if (!ctx.check && h.pkgs.has('nginx')) h.svc.nginx = 'started'; } } },
    'broken.yml': { play: 'Developer tools', hostsOf: () => groups().web || [], tasks: [{ name: 'Install git', tags: [], run: install(['git']) }] },
    'users.yml': { play: 'Team accounts', hostsOf: () => groups().all, tasks: [
      { name: 'Install packages (Red Hat family)', tags: [], run: (h, ctx) => h.family !== 'RedHat' ? 'skipping' : install(['git', 'htop'])(h, ctx) },
      { name: 'Install packages (Debian family)', tags: [], run: (h, ctx) => h.family !== 'Debian' ? 'skipping' : install(['git', 'htop'])(h, ctx) },
      { name: 'Create team users', tags: [], run: (h, ctx) => { const miss = ['asha', 'ravi', 'meera'].filter((u) => !h.users.has(u)); if (!miss.length) return 'ok'; if (!ctx.check) miss.forEach((u) => h.users.add(u)); return 'changed'; } },
    ] },
    'deploy.yml': { play: 'Deploy shop.war to Tomcat', hostsOf: () => groups().web || [], serial: 1, vault: true, tasks: [
      { name: 'Copy the new release', tags: [], run: (h, ctx) => setFile(h, ctx, '/opt/tomcat/webapps/shop.war', files['shop.war']) },
      { name: 'Wait until the app answers', tags: [], run: () => 'ok' },
    ] },
  };
  const yamlError = (f: string): string | null => {
    const body = files[f]; const lines = body.split('\n');
    for (let i = 1; i < lines.length; i++) { const m = lines[i].match(/^(\s*)(\w+):\s*$/); const p = lines[i - 1].match(/^(\s*)- name:/); if (m && p && m[1].length !== p[1].length + 2) return `ERROR! We were unable to read either as JSON nor YAML, these are the errors we got from each:\nSyntax Error while loading YAML.\n  did not find expected '-' indicator\n\nThe error appears to be in '/home/ec2-user/ansible/${f}': line ${i + 1}, column ${m[1].length + 1}, but may\nbe elsewhere in the file depending on the exact syntax problem.\n\nThe offending line appears to be:\n\n${lines[i - 1]}\n${lines[i]}\n${' '.repeat(m[1].length)}^ here`; }
    if (/\t/.test(body)) return `ERROR! Syntax Error while loading YAML.\n  found character '\\t' that cannot start any token`;
    return null;
  };
  const playbook = (raw: string): Res => {
    const t = tokens(raw); let f = ''; let check = false; let diff = false; let syntax = false; let limit = ''; let tags: string[] = []; let skip: string[] = []; let listTags = false; let listHosts = false; let listTasks = false; let askVault = false; const vars: Record<string, string> = {};
    for (let i = 1; i < t.length; i++) { const x = t[i]; if (x === '--check' || x === '-C') check = true; else if (x === '--diff' || x === '-D') diff = true; else if (x === '--syntax-check') syntax = true; else if (x === '-l' || x === '--limit') limit = t[++i] || ''; else if (x === '--tags' || x === '-t') tags = (t[++i] || '').split(','); else if (x === '--skip-tags') skip = (t[++i] || '').split(','); else if (x === '--list-tags') listTags = true; else if (x === '--list-hosts') listHosts = true; else if (x === '--list-tasks') listTasks = true; else if (x === '--ask-vault-pass' || x === '-J' || x.startsWith('--vault-password-file')) { askVault = true; if (x === '--vault-password-file') i++; } else if (x === '-e' || x === '--extra-vars') { Object.assign(vars, parseKV(t[++i] || '')); } else if (x === '-i' || x === '-u') i++; else if (!x.startsWith('-') && !f) f = x; }
    if (!f) return { out: 'usage: ansible-playbook [options] playbook.yml', err: true, why: 'Give a playbook file. Here: web.yml, users.yml, deploy.yml, broken.yml.' };
    if (!(f in files)) return { out: `ERROR! the playbook: ${f} could not be found`, err: true, why: 'No such file. ls shows the playbooks in this project.' };
    const bad = yamlError(f); if (bad) return { out: bad, err: true, why: `YAML is all about indentation. Here "dnf:" has 5 spaces but must line up with "name:" at 6 spaces, under the "- ". This is why you run --syntax-check before anything else. Fix it: sed -i 's/^     dnf:/      dnf:/' ${f}` };
    const b = books[f]; if (!b) return { out: `ERROR! '${f}' is not a playbook here`, err: true, why: 'Run one of: web.yml, users.yml, deploy.yml, broken.yml.' };
    if (syntax) return { out: `\nplaybook: ${f}`, why: '--syntax-check only parses the YAML and checks the structure. No servers are contacted. It passed: the file is valid. Next try --check for a dry run.' };
    let hs = b.hostsOf(); if (limit) { const l = resolve(limit) || []; hs = hs.filter((h) => l.includes(h)); }
    if (listHosts) return { out: `\nplaybook: ${f}\n\n  play #1 (${f === 'users.yml' ? 'all' : 'web'}): ${b.play}\tTAGS: []\n    pattern: ['${f === 'users.yml' ? 'all' : 'web'}']\n    hosts (${hs.length}):\n${hs.map((h) => '      ' + h).join('\n')}`, why: '--list-hosts shows which servers a run would touch, without touching them. Good habit before running against production.' };
    if (listTags || listTasks) return { out: `\nplaybook: ${f}\n\n  play #1: ${b.play}\n${listTags ? `      TASK TAGS: [${[...new Set(b.tasks.flatMap((x) => x.tags))].sort().join(', ')}]` : b.tasks.map((x) => `      ${x.name}\tTAGS: [${x.tags.join(', ')}]`).join('\n')}`, why: listTags ? 'Tags let you run part of a playbook: --tags config, or --skip-tags install.' : '--list-tasks shows the task names in order. Good task names make output readable.' };
    if (b.vault) {
      if (files['secrets.yml'].startsWith('$ANSIBLE_VAULT') && !askVault && !vaultPass) return { out: 'ERROR! Attempting to decrypt but no vault secrets found', err: true, why: 'secrets.yml is encrypted with Ansible Vault, so the run needs the vault password: add --ask-vault-pass (in Jenkins: --vault-password-file from a credential).' };
    }
    const ctx: Ctx = { check, vars }; const out: string[] = []; const rec: Record<string, { ok: number; changed: number; unreachable: number; failed: number; skipped: number }> = {};
    const sel = (x: Task) => (!tags.length || x.tags.some((g) => tags.includes(g))) && !x.tags.some((g) => skip.includes(g));
    if (b.vault && askVault && files['secrets.yml'].startsWith('$ANSIBLE_VAULT')) { out.push('Vault password: '); vaultPass = 'x'; }
    const batches = b.serial ? hs.map((h) => [h]) : [hs];
    for (const batch of batches) {
      out.push('', bar(`PLAY [${b.play}]`), '', bar('TASK [Gathering Facts]'));
      let live = [...batch]; const notified = new Set<string>();
      for (const n of batch) { rec[n] = rec[n] || { ok: 0, changed: 0, unreachable: 0, failed: 0, skipped: 0 }; const bad2 = reach(n); if (bad2) { out.push(`fatal: [${n}]: UNREACHABLE! => {"changed": false, "msg": "${bad2}", "unreachable": true}`); rec[n].unreachable++; live = live.filter((x) => x !== n); } else { out.push(`ok: [${n}]`); rec[n].ok++; } }
      for (const task of b.tasks.filter(sel)) {
        if (!live.length) break; out.push('', bar(`TASK [${task.name}]`));
        for (const n of [...live]) { const h = hosts[n]; const d = diff && task.diff ? task.diff(h, ctx) : ''; const r = task.run(h, ctx);
          if (r === 'ok') { out.push(`ok: [${n}]`); rec[n].ok++; }
          else if (r === 'changed') { if (d) out.push(d); out.push(`changed: [${n}]`); rec[n].ok++; rec[n].changed++; if (task.notify) notified.add(n + '|' + task.notify); }
          else if (r === 'skipping') { out.push(`skipping: [${n}]`); rec[n].skipped++; }
          else { out.push(`fatal: [${n}]: FAILED! => {"changed": false, "msg": "${r}"}`); rec[n].failed++; live = live.filter((x) => x !== n); }
        }
      }
      const hn = [...new Set([...notified].map((x) => x.split('|')[1]))];
      for (const name of hn) { const who = live.filter((n) => notified.has(n + '|' + name)); if (!who.length) continue; out.push('', bar(`RUNNING HANDLER [${name}]`)); for (const n of who) { b.handlers?.[name]?.(hosts[n], ctx); out.push(`changed: [${n}]`); rec[n].ok++; rec[n].changed++; } }
      if (b.serial && batch.some((n) => rec[n].failed)) break;
    }
    out.push('', bar('PLAY RECAP'));
    for (const n of Object.keys(rec)) { const r = rec[n]; out.push(`${n.padEnd(10)}: ok=${r.ok}    changed=${r.changed}    unreachable=${r.unreachable}    failed=${r.failed}    skipped=${r.skipped}    rescued=0    ignored=0`); }
    const tot = Object.values(rec); const ch = tot.reduce((a, r) => a + r.changed, 0); const fl = tot.some((r) => r.failed || r.unreachable);
    let why = '';
    if (tot.some((r) => r.unreachable)) why = 'db1 is UNREACHABLE: the inventory tells Ansible to log in as root, and root SSH login is disabled there. Fix the inventory: sed -i \'s/ansible_user=root/ansible_user=ec2-user/\' inventory.ini';
    else if (fl && f === 'web.yml') why = '--tags config ran the template task alone, but nginx was never installed, so /etc/nginx does not exist. Tags skip tasks, including the ones other tasks depend on. Run the whole playbook first.';
    else if (check) why = `--check is a dry run: it reports what WOULD change (${ch} changes) without changing anything.${diff ? ' --diff shows the exact lines a template or file would change.' : ' Add --diff to see the line changes too.'} Now run it for real.`;
    else if (f === 'deploy.yml') why = `serial: 1 deploys to one server at a time (one PLAY block per host), so the site stays up and a failure stops the rollout early.${files['secrets.yml'].startsWith('$ANSIBLE_VAULT') ? ' The secrets were decrypted in memory with the vault password.' : ' Warning: secrets.yml is plain text, so anyone with the repo can read the Tomcat password. Encrypt it: ansible-vault encrypt secrets.yml'}`;
    else if (f === 'users.yml') why = 'when: skipped the dnf task on db1 (Ubuntu) and the apt task on web1/web2 (Amazon Linux), using the ansible_os_family fact. loop: created three users with one task.';
    else if (ch === 0) why = 'changed=0 everywhere: every server already matches the playbook, so nothing was touched and the handler did not run. That is idempotence: safe to run again and again.';
    else if (Object.values(rec).some((r) => r.changed) && tags.length) why = `Only tasks tagged ${tags.join(',')} ran. The config changed, so the handler restarted nginx.`;
    else why = `PLAY RECAP: ok counts every successful task, changed counts the ones that actually did something. The template changed, so "restart nginx" ran once per host at the end. Run it again: changed should be 0.${vars.http_port ? ` -e http_port=${vars.http_port} overrode the playbook variable.` : ''}`;
    return { out: out.join('\n'), err: fl && !ch, why };
  };

  const vault = (a: string[]): Res => {
    const [sub, f] = a; if (!sub) return { out: 'usage: ansible-vault {create,encrypt,decrypt,view,edit,rekey} FILE', err: true, why: 'Vault encrypts files that hold secrets, so they can live in Git safely.' };
    if (sub === 'create') { if (!f) return { out: 'ERROR! ansible-vault create requires a file name', err: true, why: '' }; if (files[f]) return { out: `ERROR! ${f} exists, please use 'edit' instead`, err: true, why: 'create is for new files. Use encrypt for an existing plain file.' }; files[f] = VAULTED; return { out: 'New Vault password: \nConfirm New Vault password: \n(editor opened, you typed your secrets, :wq)', why: `${f} was created already encrypted. It is safe to commit; the vault password is not.` }; }
    if (!f || !(f in files)) return { out: `ERROR! input is not vault encrypted data or the file ${f || ''} does not exist`, err: true, why: 'Try: ansible-vault encrypt secrets.yml' };
    const enc = files[f].startsWith('$ANSIBLE_VAULT');
    if (sub === 'encrypt') { if (enc) return { out: 'ERROR! input is already encrypted', err: true, why: `${f} is already a vault file. Use ansible-vault edit or view.` }; files[f] = VAULTED; return { out: 'New Vault password: \nConfirm New Vault password: \nEncryption successful', why: `cat ${f} now shows only AES256 ciphertext. Playbooks still read the variables normally when you run them with --ask-vault-pass.` }; }
    if (sub === 'decrypt') { if (!enc) return { out: 'ERROR! input is not vault encrypted data', err: true, why: 'It is already plain text.' }; files[f] = SECRETS_PLAIN; return { out: 'Vault password: \nDecryption successful', why: 'Decrypting writes the secret back to disk in plain text: do not commit it like this. Prefer view or edit.' }; }
    if (sub === 'view') { if (!enc) return { out: 'ERROR! input is not vault encrypted data', err: true, why: 'This file is not encrypted: cat shows it already, and so would anyone with the repo.' }; return { out: 'Vault password: \n' + SECRETS_PLAIN, why: 'view decrypts in memory only: the file on disk stays encrypted.' }; }
    if (sub === 'edit') return enc ? { out: 'Vault password: \n(editor opened on the decrypted text; saved and re-encrypted)', why: 'edit decrypts into a temporary file, opens your editor, and re-encrypts on save.' } : { out: 'ERROR! input is not vault encrypted data', err: true, why: 'Encrypt it first: ansible-vault encrypt ' + f };
    if (sub === 'rekey') return { out: 'Vault password: \nNew Vault password: \nRekey successful', why: 'rekey changes the vault password, e.g. after someone leaves the team.' };
    return { out: `ERROR! unknown action ${sub}`, err: true, why: 'Actions: create, encrypt, decrypt, view, edit, rekey.' };
  };

  const galaxy = (a: string[]): Res => {
    if (a[0] === 'init' || (a[0] === 'role' && a[1] === 'init')) { const p = a[a[0] === 'init' ? 1 : 2]; if (!p) return { out: 'ERROR! - you must specify a role name', err: true, why: '' }; for (const d of ['tasks/main.yml', 'handlers/main.yml', 'templates/.keep', 'files/.keep', 'vars/main.yml', 'defaults/main.yml', 'meta/main.yml', 'README.md']) files[`${p}/${d}`] = d.endsWith('main.yml') ? '---\n' : ''; return { out: `- Role ${p.split('/').pop()} was created successfully`, why: `A role skeleton: tasks/, handlers/, templates/, files/, vars/, defaults/, meta/. Try: ls ${p}` }; }
    if ((a[0] === 'role' && a[1] === 'install') || a[0] === 'install') { const r = a[a[0] === 'install' ? 1 : 2]; if (r === '-r') return { out: '- downloading role \'java\', owned by geerlingguy\n- geerlingguy.java (2.3.0) was installed successfully\nStarting collection install process\namazon.aws:7.0.0 was installed successfully', why: 'requirements.yml pins exact versions, so every laptop and the pipeline install the same roles.' }; if (!r) return { out: 'ERROR! - you must specify a role', err: true, why: '' }; return { out: `- downloading role '${r.split('.').pop()}', owned by ${r.split('.')[0]}\n- ${r} (2.3.0) was installed successfully`, why: 'Galaxy roles go into ~/.ansible/roles. Read a role before you run it: it will run with root on your servers.' }; }
    if (a[0] === 'collection' && a[1] === 'install') return { out: `Starting galaxy collection install process\n${a[2] || 'amazon.aws'}:7.0.0 was installed successfully`, why: 'Collections bundle modules, roles and plugins, e.g. amazon.aws adds modules to manage EC2, S3 and more.' };
    return { out: 'usage: ansible-galaxy init roles/NAME | role install NAME | collection install NAME | install -r requirements.yml', err: true, why: '' };
  };

  const exec = (raw: string): Res => {
    const c = raw.trim(); const a = tokens(c); const head = a[0];
    if (head === 'help') return HELP;
    if (head === 'pwd') return { out: '/home/ec2-user/ansible', why: 'The project folder on the control node.' };
    if (head === 'whoami') return { out: 'ec2-user', why: 'A normal user. Ansible logs into the servers as ec2-user too, and uses become (sudo) for root tasks.' };
    if (head === 'ls') return ls(a.slice(1));
    if (head === 'cat') { const f = a[1]; if (!f || !(f in files)) return { out: `cat: ${f || ''}: No such file or directory`, err: true, why: 'ls shows the files.' }; const w: Record<string, string> = { 'inventory.ini': 'The inventory: groups [web] and [db]. Notice db1 has ansible_user=root: that will fail, because root SSH login is disabled.', 'ansible.cfg': 'Project settings: which inventory, which SSH user and key. Ansible picks up ansible.cfg from the current folder.', 'web.yml': 'A play for the web group with four tasks and one handler. The template task notifies the handler, so nginx restarts only when its config changes.', 'broken.yml': 'Look closely at the indentation of "dnf:". Check it: ansible-playbook broken.yml --syntax-check', 'deploy.yml': 'serial: 1 rolls out one server at a time. vars_files loads secrets.yml.', 'secrets.yml': files[f].startsWith('$ANSIBLE_VAULT') ? 'Encrypted with Vault: safe to commit.' : 'A password in plain text! Anyone with repo access can read it. Encrypt it: ansible-vault encrypt secrets.yml', 'users.yml': 'when: picks the right package manager per OS family, and loop: creates three users with one task.', 'templates/nginx.conf.j2': 'A Jinja2 template: {{ http_port }} and {{ inventory_hostname }} are filled in per server.' }; return { out: files[f].replace(/\n$/, ''), why: w[f] || `Contents of ${f}.` }; }
    if (head === 'sed') { const m = c.match(/^sed\s+-i\s+(['"])s\/(.*?)\/(.*?)\/(g?)\1\s+(\S+)$/); if (!m) return { out: "usage here: sed -i 's/OLD/NEW/' FILE", err: true, why: 'sed -i edits a file in place.' }; const f = m[5]; if (!(f in files)) return { out: `sed: can't read ${f}: No such file or directory`, err: true, why: '' }; let re: RegExp; try { re = new RegExp(m[2], m[4] ? 'gm' : 'm'); } catch { return { out: 'sed: -e expression #1: invalid pattern', err: true, why: '' }; } const before = files[f]; files[f] = before.split('\n').map((l) => l.replace(new RegExp(re.source, m[4] ? 'g' : ''), m[3])).join('\n'); return { out: '', why: before === files[f] ? 'Nothing matched, so the file is unchanged. Check the exact text with cat.' : `Edited ${f}. cat ${f} to check it.` }; }
    if (head === 'ansible' && (a[1] === '--version' || a[1] === '-v' && a.length === 2)) return { out: 'ansible [core 2.15.3]\n  config file = /home/ec2-user/ansible/ansible.cfg\n  configured module search path = [\'/home/ec2-user/.ansible/plugins/modules\']\n  python version = 3.11.6\n  jinja version = 3.1.2', why: 'Installed only on this control node. "config file" tells you which ansible.cfg is in effect: useful when a setting seems ignored.' };
    if (head === 'ansible') return adhoc(c);
    if (head === 'ansible-playbook') return playbook(c);
    if (head === 'ansible-inventory') { const g = groups(); if (a.includes('--graph')) return { out: '@all:\n  |--@ungrouped:\n' + Object.entries(g).filter(([k]) => k !== 'all').map(([k, v]) => `  |--@${k}:\n${v.map((h) => `  |  |--${h}`).join('\n')}`).join('\n'), why: 'The groups and hosts Ansible sees. Use these names as host patterns: ansible web -m ping.' }; return { out: JSON.stringify({ all: { children: Object.keys(g).filter((k) => k !== 'all') }, ...Object.fromEntries(Object.entries(g).filter(([k]) => k !== 'all').map(([k, v]) => [k, { hosts: v }])) }, null, 2), why: '--list prints the inventory as JSON. --graph is easier to read.' }; }
    if (head === 'ansible-vault') return vault(a.slice(1));
    if (head === 'ansible-galaxy') return galaxy(a.slice(1));
    if (head === 'ansible-doc') { const m = a[1]; if (m === '-l') return { out: 'ansible.builtin.apt        Manages apt-packages\nansible.builtin.command    Execute commands on targets\nansible.builtin.copy       Copy files to remote locations\nansible.builtin.dnf        Manages packages with dnf\nansible.builtin.file       Manage files and file properties\nansible.builtin.ping       Try to connect to host, verify a usable python\nansible.builtin.service    Manage services\nansible.builtin.setup      Gathers facts about remote hosts\nansible.builtin.shell      Execute shell commands on targets\nansible.builtin.template   Template a file out to a target host\nansible.builtin.user       Manage user accounts', why: 'A few of the thousands of modules. ansible-doc MODULE shows its options and examples.' }; if (!m) return { out: 'usage: ansible-doc MODULE | -l', err: true, why: '' }; return { out: `> ANSIBLE.BUILTIN.${m.toUpperCase()}\n\nOPTIONS (= is mandatory):\n= name    ${m === 'dnf' || m === 'service' || m === 'user' ? 'Name of the package/service/user.' : 'See the docs.'}\n- state   ${m === 'service' ? 'started | stopped | restarted | reloaded' : 'present | absent | latest'}\n\nEXAMPLES:\n- name: Example\n  ansible.builtin.${m}: { name: nginx, state: ${m === 'service' ? 'started' : 'present'} }`, why: 'ansible-doc works offline and shows every option of a module, with examples. Faster than searching the web.' }; }
    if (head === 'curl') { const u = (a[1] || '').replace(/^https?:\/\//, ''); const [hn, pt = '80'] = u.split('/')[0].split(':'); const h = hosts[hn]; if (!h) return { out: `curl: (6) Could not resolve host: ${hn}`, err: true, why: 'Try curl web1 or curl web2.' }; const p = (h.files['/etc/nginx/nginx.conf'] || '').match(/listen (\d+)/)?.[1]; if (h.svc.nginx !== 'started' || p !== pt) return { out: `curl: (7) Failed to connect to ${hn} port ${pt}: Connection refused`, err: true, why: h.svc.nginx !== 'started' ? `Nothing listens on ${hn} yet. Run the web playbook: ansible-playbook web.yml` : `nginx on ${hn} listens on port ${p}, not ${pt}. Try curl ${hn}:${p}` }; return { out: (h.files['/usr/share/nginx/html/index.html'] || '<h1>Welcome to nginx</h1>\n').trim(), why: `${hn} serves the page the playbook copied. Every web server got the same result from one command.` }; }
    if (head === 'ssh') return { out: 'Last login: Wed Dec 16 10:40:02 2026 from 10.0.1.5\n(you could log in, but with Ansible you rarely need to: describe the change in a playbook instead)', why: 'Changes made by hand over SSH are not recorded anywhere and drift between servers. Put them in a playbook.' };
    return { out: `bash: ${head}: command not found`, err: true, why: 'This is an Ansible control node. Type help for the commands available here.' };
  };
  return { exec, files, hosts };
}

export const HELP: Res = {
  out: 'ls | cat FILE | sed -i \'s/OLD/NEW/\' FILE | curl web1\nansible --version | ansible-inventory --graph\nansible PATTERN -m MODULE -a "ARGS" [-b] [--check]\n   modules: ping setup command shell raw dnf apt package service copy template file user\nansible-playbook FILE [--syntax-check] [--check] [--diff] [--tags T] [--skip-tags T] [-l HOST] [-e k=v] [--list-hosts] [--list-tags] [--ask-vault-pass]\n   playbooks: web.yml users.yml deploy.yml broken.yml\nansible-vault create|encrypt|decrypt|view|edit FILE\nansible-galaxy init roles/NAME | role install NAME | collection install NAME\nansible-doc -l | ansible-doc MODULE',
  why: 'A pretend Ansible control node. Inventory: web1, web2 (Amazon Linux 2023) in [web], db1 (Ubuntu 22.04) in [db].',
};
