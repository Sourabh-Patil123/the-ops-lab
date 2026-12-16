'use client';
import { useEffect, useRef, useState } from 'react';
import Header from './Header';
import type { Lab } from '@/content/labs';
import { makeLinux, LINUX_HELP } from './sim-linux';
import { makeGit } from './sim-git';
import { makeAnsible } from './sim-ansible';
import { newWorld, net, NET_CMDS, NET_HELP, ci, CI_CMDS, CI_HELP, aws, AWS_HELP, obs, OBS_CMDS, OBS_HELP } from './sim-extra';

type Mode = 'linux' | 'docker' | 'k8s' | 'git' | 'tf' | 'net' | 'ci' | 'aws' | 'obs' | 'ansible';
const EMPTY = (): Record<Mode, Line[]> => ({ linux: [], docker: [], k8s: [], git: [], tf: [], net: [], ci: [], aws: [], obs: [], ansible: [] });
type Line = { t: 'in' | 'out' | 'err' | 'note'; s: string };
type Res = { out: string; err?: boolean; why: string };

// ---------- a tiny pretend world ----------
type FS = Record<string, string | null>; // path -> file content, null = directory
const initFS = (): FS => ({
  '/': null, '/home': null, '/home/ops': null, '/home/ops/app': null, '/etc': null, '/var': null, '/var/log': null,
  '/home/ops/notes.txt': 'Remember: set -euo pipefail\n',
  '/home/ops/.bashrc': '# ~/.bashrc: runs every time you log in\nalias ll=\'ls -la\'\n',
  '/home/ops/.bash_history': '', '/root': null, '/tmp': null, '/usr': null, '/usr/lib': null, '/usr/lib/jvm': null, '/usr/lib/jvm/java-11-openjdk': null, '/usr/lib/jvm/java-17-openjdk': null,
  '/etc/os-release': 'NAME="Red Hat Enterprise Linux"\nVERSION="9.4 (Plow)"\nID="rhel"\nID_LIKE="fedora"\nPRETTY_NAME="Red Hat Enterprise Linux 9.4 (Plow)"\n',
  '/etc/ssh': null, '/etc/ssh/sshd_config': '# /etc/ssh/sshd_config (server side of SSH)\nPort 22\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\n',
  '/var/log/messages': 'Dec 15 10:41:02 opslab systemd[1]: Started Session 4 of User ops.\nDec 15 10:41:40 opslab sshd[812]: Accepted publickey for ops from 203.0.113.7\nDec 15 10:42:01 opslab kernel: xvda1: disk usage 73%\n',
  '/home/ops/app/app.py': 'print("hello from the ops lab")\n',
  '/home/ops/app/Dockerfile': 'FROM python:3.12-slim\nCOPY app.py .\nCMD ["python","app.py"]\n',
  '/etc/hostname': 'opslab\n',
  '/home/ops/nginx.conf': 'server {\n    listen 8080;\n    root /usr/share/nginx/html;\n}\n', '/home/ops/nginx.conf.bak': 'server {\n    listen 80;\n    root /usr/share/nginx/html;\n}\n',
  '/home/ops/index.html': '<h1>Hello from The Ops Lab</h1>\n', '/home/ops/a.txt': 'hello\n', '/home/ops/python1': '', '/home/ops/python2': '', '/home/ops/old-folder': null, '/home/ops/build': null, '/home/ops/build/app.js': 'console.log(1)\n', '/home/ops/projects': null, '/home/ops/projects/readme.md': '# projects\n',
  '/home/ops/access.log': '203.0.113.7 GET / 200\n198.51.100.4 GET /cart 200\n203.0.113.7 GET /checkout 500\n',
  '/home/ops/people.csv': 'id,name,city,team\n1,Asha,Pune,devops\n2,Ravi,Delhi,cloud\n3,Meera,Pune,devops\n4,John,Mumbai,qa\n5,Asha,Pune,devops\n6,Ravi,Delhi,cloud\n7,Kiran,Bengaluru,devops\n8,Sara,Mumbai,cloud\n',
  '/var/log/app.log': '10:41 INFO started\n10:42 ERROR db timeout\n10:42 INFO retry ok\n',
});
type Ctr = { id: string; name: string; image: string; status: 'Up' | 'Exited'; ports: string };
type Pod = { name: string; ready: boolean };
const rid = () => Math.random().toString(16).slice(2, 14);
const pname = () => 'web-7d4f-' + Math.random().toString(36).slice(2, 7);

const MODES: { id: Mode; label: string; prompt: string; hint: string; tries: [string, string][] }[] = [
  { id: 'linux', label: 'Linux', prompt: 'ops@opslab', hint: 'A Linux shell with a small pretend filesystem.', tries: [
    ['pwd', 'where am I?'], ['ls -l', 'list files with details'], ['cat notes.txt', 'print a file'], ['cd app', 'move into a folder'],
    ['cat /var/log/app.log', 'read a log'], ['grep ERROR /var/log/app.log', 'search a file'], ['mkdir scripts', 'make a folder'], ['ps', 'running processes'], ['df -h', 'disk space'], ['free -h', 'memory'],
    ['cat /var/log/app.log | grep ERROR | wc -l', 'pipe commands together'], ['tail -n 2 /var/log/app.log', 'last lines of a file'], ['find / -name "*.py"', 'search for files'], ['chmod 755 notes.txt', 'change permissions'],
    ['sudo -i', 'become root (exit to leave)'], ['touch python{1..5}', 'make 5 files at once'], ['echo hello > a.txt', 'write output into a file'], ['echo world >> a.txt', 'append to a file'], ['cat -n a.txt', 'numbered lines'],
    ['sudo yum install -y nginx', 'install a package'], ['sudo systemctl start nginx', 'start a service'], ['curl localhost', 'test the web server'], ['ps -ef | grep nginx', 'find its processes'],
    ['export course=DevOps', 'set a variable'], ['echo $course', 'read it back'], ['cat /etc/os-release', 'which Linux is this?'], ['vi notes.md', 'edit with vi (i, esc, :wq)'], ['ssh-keygen', 'make an SSH key pair'] ] },
  { id: 'docker', label: 'Docker', prompt: 'ops@opslab', hint: 'Run and manage pretend containers.', tries: [
    ['docker images', 'images on this machine'], ['docker run -d --name web -p 8080:80 nginx', 'start a container'], ['docker ps', 'running containers'],
    ['docker logs web', 'see its output'], ['docker exec web ls /usr/share/nginx/html', 'run a command inside'], ['docker inspect web', 'low-level details'], ['docker stop web', 'stop it'], ['docker ps -a', 'include stopped ones'], ['docker rm web', 'remove it'],
    ['docker build -t myapp:1.0 .', 'build an image'], ['docker network ls', 'networks'], ['docker volume create pgdata', 'make a volume'], ['docker compose up -d', 'start a whole stack'], ['docker compose down', 'stop the stack'],
    ['docker tag myapp:1.0 sourabh/myapp:1.0', 'name it for a registry'], ['docker login -u sourabh', 'log in (use a token)'], ['docker push sourabh/myapp:1.0', 'upload it'], ['docker system df', 'disk used by Docker'], ['docker swarm init', 'start a swarm'], ['docker service create --name web --replicas 3 -p 8080:80 nginx:1.27', 'a replicated service'], ['docker service ps web', 'where the replicas run'], ['docker service update --image nginx:1.28 web', 'rolling update'], ['docker service rollback web', 'undo it'] ] },
  { id: 'k8s', label: 'kubectl', prompt: 'ops@opslab', hint: 'A pretend Kubernetes cluster running a 3-replica Deployment.', tries: [
    ['kubectl get nodes', 'cluster machines'], ['kubectl get pods', 'running pods'], ['kubectl get deploy', 'deployments'], ['kubectl scale deploy/web --replicas=5', 'add pods'],
    ['kubectl delete pod <name>', 'watch it self-heal'], ['kubectl get svc', 'services'], ['kubectl logs <pod>', 'pod output'], ['kubectl rollout restart deploy/web', 'replace every pod'],
    ['kubectl apply -f web.yaml', 'deploy from a file'], ['kubectl get all', 'everything at once'], ['kubectl get events', 'what happened recently'], ['kubectl top pods', 'CPU and memory'], ['kubectl rollout undo deploy/web', 'go back a version'], ['kubectl get pods -n kube-system', 'another namespace'],
    ['kubectl config get-contexts', 'which cluster am I on?'], ['kubectl set image deploy/web web=nginx:1.28', 'roll out a new version'], ['kubectl rollout history deploy/web', 'revisions'], ['kubectl get rs', 'one ReplicaSet per revision'], ['kubectl get pods -n shop', 'a broken namespace'], ['kubectl get endpoints api -n shop', 'why does api not answer?'], ['kubectl autoscale deploy/web --cpu-percent=70 --min=2 --max=10', 'autoscaling'], ['kubectl get cronjobs', 'scheduled jobs'], ['kubectl auth can-i delete pods -n shop --as asha', 'test RBAC'] ] },
  { id: 'git', label: 'Git', prompt: 'ops@shop', hint: 'A pretend repo with two commits, two edited files and a GitHub remote. Edit files with echo "text" > file.', tries: [
    ['git status', 'what changed, in which area?'], ['git diff', 'unstaged edits'], ['git add app.py', 'stage one file'], ['git diff --staged', 'what will be committed'], ['git commit -m "Raise timeout"', 'save a snapshot'],
    ['git log --oneline', 'compact history'], ['git log --stat -1', 'files in the last commit'], ['git show HEAD~1', 'open one commit'], ['git blame app.py', 'who changed each line'], ['git commit --amend -m "Raise timeout to 45s"', 'fix the last message'],
    ['git stash', 'park your edits'], ['git stash pop', 'bring them back'], ['git switch -c feature', 'new branch'], ['git rebase -i HEAD~2', 'reword / squash / drop'], ['git reset --soft HEAD~1', 'undo a commit, keep changes'],
    ['git fetch', 'download teammates\' work'], ['git pull --rebase', 'get it and replay yours on top'], ['git push', 'upload'], ['git log --oneline --graph --all', 'every branch'], ['git reflog', 'everywhere HEAD has been'] ] },
  { id: 'tf', label: 'Terraform', prompt: 'ops@opslab', hint: 'A pretend Terraform project that builds a VPC and an S3 bucket.', tries: [
    ['terraform init', 'download providers'], ['terraform fmt', 'tidy the code'], ['terraform validate', 'check syntax'], ['terraform plan', 'preview changes'], ['terraform apply', 'make it real'],
    ['terraform state list', 'what Terraform manages'], ['terraform output', 'show outputs'], ['terraform plan', 'plan again: no changes'], ['terraform destroy', 'remove everything'] ] },
  { id: 'net', label: 'Networking', prompt: 'ops@web-1', hint: 'Troubleshoot pretend hosts: api.shop.local, db.shop.local, shop.example.com.', tries: [
    ['ip a', 'my IP address'], ['ping api.shop.local', 'is the host up?'], ['dig api.shop.local', 'DNS lookup'], ['dig nope.shop.local', 'a name that does not exist'], ['curl http://api.shop.local:8080/health', 'call the API'],
    ['ss -tlnp', 'which ports are listening'], ['curl -v http://api.shop.local:8081/health', 'verbose request'], ['curl -I https://shop.example.com', 'headers only'], ['nc -zv db.shop.local 5432', 'test a port'], ['traceroute shop.example.com', 'the route there'] ] },
  { id: 'ci', label: 'CI/CD', prompt: 'ops@shop-web', hint: 'A pretend repo whose GitHub Actions pipeline is red.', tries: [
    ['gh run list', 'recent pipeline runs'], ['gh run view 4512 --log-failed', 'why did it fail?'], ['cat .github/workflows/ci.yml', 'the pipeline file'], ['ls', 'files in the repo'], ['npm ci', 'install like CI does'],
    ['npm install', 'install and create the lockfile'], ['npm test', 'run the tests'], ['git add package-lock.json', 'stage it'], ['git commit -m "Commit lockfile"', 'commit'], ['git push', 'trigger CI'], ['gh run watch', 'watch the new run'] ] },
  { id: 'aws', label: 'AWS CLI', prompt: 'ops@laptop', hint: 'A pretend AWS account with two EC2 servers and an S3 bucket.', tries: [
    ['aws sts get-caller-identity', 'who am I?'], ['aws s3 ls', 'list buckets'], ['aws s3 mb s3://ops-backups-2026', 'make a bucket'], ['aws s3 cp backup.tgz s3://ops-backups-2026/db/', 'upload a file'], ['aws s3 ls s3://ops-backups-2026', 'list objects'],
    ['aws ec2 describe-instances', 'list servers'], ['aws ec2 stop-instances --instance-ids i-0f9e8d7c6b5a40321', 'stop the dev server'], ['aws logs tail /ecs/web', 'read logs'] ] },
  { id: 'ansible', label: 'Ansible', prompt: 'ec2-user@control', hint: 'A pretend Ansible control node managing web1, web2 (Amazon Linux) and db1 (Ubuntu).', tries: [
    ['cat inventory.ini', 'which servers, which groups'], ['ansible-inventory --graph', 'the groups as a tree'], ['ansible all -m ping', 'can Ansible log in everywhere?'], ["sed -i 's/ansible_user=root/ansible_user=ec2-user/' inventory.ini", 'fix db1: no root login'],
    ['ansible web -a "uptime"', 'run a command on a group'], ['ansible web -m dnf -a "name=htop state=present"', 'install without -b (fails)'], ['ansible web -b -m dnf -a "name=htop state=present"', 'install with become'], ['ansible web1 -m setup -a "filter=ansible_os*"', 'facts'],
    ['cat web.yml', 'a playbook'], ['ansible-playbook web.yml --syntax-check', 'check the YAML'], ['ansible-playbook web.yml --check --diff', 'dry run'], ['ansible-playbook web.yml', 'apply it'], ['ansible-playbook web.yml', 'again: changed=0'], ['curl web1', 'test the result'],
    ['ansible-playbook web.yml -e http_port=8080', 'override a variable'], ['ansible-playbook users.yml', 'when + loop'], ['ansible-playbook broken.yml --syntax-check', 'find the YAML error'], ['ansible-vault encrypt secrets.yml', 'encrypt a secret'], ['ansible-playbook deploy.yml --ask-vault-pass', 'rolling deploy'], ['ansible-galaxy init roles/nginx', 'make a role'] ] },
  { id: 'obs', label: 'Prometheus', prompt: 'promql', hint: 'A pretend Prometheus scraping a shop with three web instances.', tries: [
    ['targets', 'what is scraped'], ['alerts', 'what is firing'], ['query up', 'which targets are up'], ['query up == 0', 'only the down ones'], ['query rate(http_requests_total[5m])', 'requests per second'],
    ['query sum by (status) (rate(http_requests_total[5m]))', 'errors vs OK'], ['query histogram_quantile(0.95, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))', 'p95 latency'], ['curl localhost:8000/metrics', 'raw metrics page'] ] },
];

export default function Playground({ lab, onExit }: { lab?: Lab; onExit?: () => void } = {}) {
  const [mode, setMode] = useState<Mode>(lab?.mode ?? 'linux');
  const [step, setStep] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const labDone = !!lab && step >= lab.steps.length;
  const [lines, setLines] = useState<Record<Mode, Line[]>>(EMPTY());
  const [why, setWhy] = useState('Type a command, or click one on the right. Try "help".');
  const [input, setInput] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const fs = useRef<FS>(initFS());
  const cwd = useRef('/home/ops');
  const images = useRef(['nginx:latest', 'python:3.12-slim', 'redis:7']);
  const ctrs = useRef<Ctr[]>([]);
  const pods = useRef<Pod[]>([0, 1, 2].map(() => ({ name: pname(), ready: true })));
  const repo = useRef({ branch: 'main', branches: ['main'], staged: [] as string[], modified: ['app.py', 'README.md'], log: { main: ['7b3d0a1 Add cart', 'c1e2f90 Initial commit'] } as Record<string, string[]>, ahead: 0 });
  const tf = useRef({ init: false, applied: false });
  const world = useRef(newWorld());
  const dx = useRef({ login: '', swarm: false, svc: {} as Record<string, { image: string; replicas: number; prev?: string; port?: string }>, secrets: [] as string[] });
  const kx = useRef({ ctx: 'minikube', ns: ['default', 'kube-system', 'kube-public', 'shop'], rev: ['nginx:1.26', 'nginx:1.27'], apiSel: 'app=api', reportCpu: '8', reportPod: 'report-6b7f-q2w9e', hpa: false, labels: {} as Record<string, string>, taints: {} as Record<string, string>, svcWeb: true, jobs: ['nightly-backup-28911420'] });
  const gitRef = useRef<ReturnType<typeof makeGit> | null>(null);
  if (!gitRef.current) gitRef.current = makeGit();
  const gitSim = gitRef as { current: ReturnType<typeof makeGit> };
  const ansRef = useRef<ReturnType<typeof makeAnsible> | null>(null);
  if (!ansRef.current) ansRef.current = makeAnsible();
  const endRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLInputElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [lines, mode]);
  useEffect(() => { if (lab) return; try { const sp = new URLSearchParams(window.location.search); const q = sp.get('run'); const mq = sp.get('mode'); const md = (['git', 'ansible', 'docker', 'k8s'].includes(mq || '') ? mq : 'linux') as Mode; (sp.get('setup') || '').split('\n').filter(Boolean).forEach((c) => (md === 'git' ? gitSim.current.exec(c) : md === 'ansible' ? ansRef.current!.exec(c) : runRef.current?.(c, true))); if (q) { setMode(md); setInput(q); setWhy('Press Enter to run "' + q + '". The panel will explain what happened.'); setTimeout(() => inRef.current?.focus(), 50); } } catch {} }, [lab]);
  useEffect(() => {
  const m = MODES.find((x) => x.id === mode)!;
    if (!lines[mode].length) setLines((L) => ({ ...L, [mode]: [{ t: 'note', s: `${m.hint} Type "help" for commands.` }] }));
  }, [mode, lines]);

  const abs = (p: string) => {
    if (!p || p === '~') return '/home/ops';
    p = p.replace(/^~\//, '/home/ops/');
    const base = p.startsWith('/') ? [] : cwd.current.split('/').filter(Boolean);
    for (const part of p.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') base.pop(); else base.push(part);
    }
    return '/' + base.join('/');
  };
  const kidsFn = (dir: string) => Object.keys(fs.current).filter((k) => k !== dir && k.startsWith(dir === '/' ? '/' : dir + '/') && !k.slice(dir === '/' ? 1 : dir.length + 1).includes('/'));

  const kids = kidsFn;
  const mkLx = () => makeLinux({ f: () => fs.current, abs, kids: kidsFn, cwd: () => cwd.current, setCwd: (p) => { cwd.current = p; }, clearHist: () => setHist([]), exec: (c, a2, s2) => linuxRef.current!(c, a2, s2) });
  const runRef = useRef<((raw: string, silent?: boolean) => void) | null>(null);
  const linuxRef = useRef<((c: string, a: string[], s?: string) => Res) | null>(null);
  const lxRef = useRef<ReturnType<typeof makeLinux> | null>(null);
  if (!lxRef.current) lxRef.current = mkLx();
  const lx = lxRef.current;
  const linux = (cmd: string, a: string[], stdin?: string): Res => {
    const f = fs.current;
    if (cmd !== 'help') { const r2 = lx.more(cmd, a, stdin); if (r2) return r2; }
    if (NET_CMDS.includes(cmd)) return net(cmd, a);
    return linuxBase(cmd, a, stdin);
  };
  const linuxBase = (cmd: string, a: string[], stdin?: string): Res => {
    const f = fs.current;
    const src = (fileArg?: string): string | null => { if (fileArg) { const c = f[abs(fileArg)]; return typeof c === 'string' ? c : null; } return stdin ?? null; };
    const nArg = () => { const i = a.indexOf('-n'); return i >= 0 ? +a[i + 1] || 10 : 10; };
    const fileOf = () => a.filter((x, i) => !x.startsWith('-') && a[i - 1] !== '-n')[0];
    switch (cmd) {
      case 'head': case 'tail': { const c = src(fileOf()); if (c === null) return { out: `${cmd}: missing or unknown file`, err: true, why: `${cmd} needs a file, or input from a pipe.` }; const L = c.trimEnd().split('\n'); return { out: (cmd === 'head' ? L.slice(0, nArg()) : L.slice(-nArg())).join('\n'), why: cmd === 'head' ? 'head shows the first lines (10 by default, -n to change).' : 'tail shows the last lines. tail -f follows a log as it grows.' }; }
      case 'wc': { const c = src(fileOf()); if (c === null) return { out: 'wc: missing file', err: true, why: 'wc needs a file or piped input.' }; const L = c.trimEnd() ? c.trimEnd().split('\n') : []; return { out: a.includes('-l') ? String(L.length) : `${L.length} ${c.split(/\s+/).filter(Boolean).length} ${c.length}`, why: 'wc counts lines, words and bytes. wc -l counts lines only, great at the end of a pipe.' }; }
      case 'sort': { const c = src(fileOf()); if (c === null) return { out: 'sort: missing input', err: true, why: 'sort needs a file or piped input.' }; return { out: c.trimEnd().split('\n').sort().join('\n'), why: 'sort orders lines. sort | uniq -c is a classic way to count repeats.' }; }
      case 'chmod': { const t = a[1] && abs(a[1]); if (!a[0] || !t || !(t in f)) return { out: 'usage: chmod MODE FILE', err: true, why: 'chmod needs a mode like 755 and an existing file.' }; return { out: '', why: `chmod ${a[0]} sets permissions as owner/group/others digits (r=4, w=2, x=1). ${a[0] === '755' ? '755 = owner rwx, others r-x.' : ''}` }; }
      case 'chown': { const t = a[1] && abs(a[1]); if (!a[0] || !t || !(t in f)) return { out: 'usage: chown USER:GROUP FILE', err: true, why: 'chown needs an owner and an existing file.' }; if (lx.sys.root) return { out: '', why: `chown ${a[0]} gave ${a[1]} to that owner and group. Only root can give files away, which is why it needs sudo.` }; return { out: `chown: changing ownership of '${a[1]}': Operation not permitted`, err: true, why: 'Only root can give files away. Run it with sudo.' }; }
      case 'find': { const ni = a.indexOf('-name'); const pat = ni >= 0 ? (a[ni + 1] || '').replace(/["']/g, '') : ''; const base = abs(a[0] && !a[0].startsWith('-') ? a[0] : '.'); const re = new RegExp('^' + pat.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$'); const hits = Object.keys(f).filter((k) => k.startsWith(base === '/' ? '/' : base) && (!pat || re.test(k.split('/').pop()!))).sort(); return { out: hits.join('\n') || '(no matches)', why: 'find walks folders and matches names. find / -name "*.log" -mtime -1 finds logs changed today.' }; }
      case 'help': return { out: LINUX_HELP, why: 'Every command from the Linux track. Type any of them; the panel on the right explains what happened.' };
      case 'help-old': return { out: 'pwd  ls [-l]  cd DIR  cat FILE  head/tail [-n N] FILE  wc [-l]  sort  grep WORD [FILE]  find DIR -name PAT\nmkdir DIR  touch FILE  rm FILE  chmod MODE FILE  chown U:G FILE  echo TEXT\nwhoami  id  hostname  uname -a  ps  df -h  free -h  uptime  history  clear\nPipes work:  cat /var/log/app.log | grep ERROR | wc -l', why: 'These are the everyday commands from the Linux track.' };
      case 'pwd': return { out: cwd.current, why: 'pwd prints the working directory: the folder you are in now.' };
      case 'ls': {
        const long = a.includes('-l'); const target = abs(a.find((x) => !x.startsWith('-')) || '.');
        if (!(target in f)) return { out: `ls: cannot access '${a.at(-1)}': No such file or directory`, err: true, why: 'The path does not exist. Use ls on its parent to see what is there.' };
        if (f[target] !== null) return { out: target.split('/').pop()!, why: 'ls on a file just prints its name.' };
        const ks = kids(target).sort();
        const out = long ? ks.map((k) => `${f[k] === null ? 'drwxr-xr-x' : '-rw-r--r--'} 1 ops ops ${String(f[k]?.length ?? 4096).padStart(5)} Dec 12 10:42 ${k.split('/').pop()}${f[k] === null ? '/' : ''}`).join('\n') : ks.map((k) => k.split('/').pop() + (f[k] === null ? '/' : '')).join('  ');
        return { out: out || '(empty)', why: long ? 'ls -l shows permissions, owner, group, size and date. A leading d means directory.' : 'ls lists the files in a folder. Folders end with /.' };
      }
      case 'cd': {
        const t = abs(a[0] || '~');
        if (f[t] !== null || !(t in f)) return { out: `cd: ${a[0]}: No such directory`, err: true, why: 'cd only works on folders that exist. Try ls first.' };
        cwd.current = t; return { out: '', why: `cd changes the working folder. You are now in ${t}. "cd .." goes up, "cd ~" goes home.` };
      }
      case 'cat': {
        const num = a.includes('-n'); a = a.filter((x) => x !== '-n');
        if (num && a[0] && typeof f[abs(a[0])] === 'string') return { out: (f[abs(a[0])] as string).trimEnd().split('\n').map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join('\n'), why: 'cat -n numbers every line. Handy when an error message says "line 12".' };
        if (!a[0] && stdin !== undefined) return { out: stdin.trimEnd(), why: 'cat with piped input just passes it through.' };
        if (!a[0]) return { out: 'cat: missing file', err: true, why: 'cat needs a file name.' };
        const t = abs(a[0]); const c = f[t];
        if (c === undefined) return { out: `cat: ${a[0]}: No such file`, err: true, why: 'That file does not exist here. Check the name with ls.' };
        if (c === null) return { out: `cat: ${a[0]}: Is a directory`, err: true, why: 'cat prints files, not folders. Use ls for folders.' };
        return { out: c.trimEnd(), why: 'cat prints a whole file. For long files use less, or tail -f to follow a log.' };
      }
      case 'grep': {
        const [w, file] = a; const c = file ? f[abs(file)] : stdin;
        if (!w || typeof c !== 'string') return { out: 'usage: grep WORD FILE', err: true, why: 'grep needs a word and a file that exists.' };
        const hit = c.split('\n').filter((l) => l.includes(w));
        return { out: hit.join('\n') || '(no matches)', why: 'grep prints only the lines containing the word. Combine with pipes: cat log | grep ERROR | wc -l.' };
      }
      case 'echo': return { out: a.join(' ').replace(/^["']|["']$/g, ''), why: 'echo prints text. In scripts it is used for messages and to write files with > redirect.' };
      case 'mkdir': case 'touch': {
        const names = a.filter((x) => !x.startsWith('-')); const deep = a.includes('-p');
        if (!names.length) return { out: `${cmd}: missing name`, err: true, why: `${cmd} needs a name.` };
        if (names.length > 1 || deep) { for (const n of names) { const t = abs(n); if (cmd === 'touch') { if (!(t in f)) f[t] = ''; continue; } const parts = t.split('/').filter(Boolean); for (let i = 1; i <= parts.length; i++) { const pth = '/' + parts.slice(0, i).join('/'); if (!(pth in f)) { if (!deep && i < parts.length) return { out: `mkdir: cannot create directory '${n}': No such file or directory`, err: true, why: 'The parent folder does not exist. mkdir -p creates every missing folder along the path.' }; f[pth] = null; } } } return { out: '', why: cmd === 'touch' ? `touch created ${names.length} empty files at once. The shell expanded {1..5} into five names before touch even ran.` : deep ? 'mkdir -p created the whole path, including any missing parent folders, and does not complain if it already exists.' : `mkdir created ${names.length} folders.` }; }
        const t = abs(names[0]); if (t in f) return { out: cmd === 'touch' ? '' : `mkdir: cannot create directory '${names[0]}': File exists`, err: cmd !== 'touch', why: cmd === 'touch' ? 'The file already existed, so touch just updated its modified time.' : 'Something with that name is already there.' };
        f[t] = cmd === 'mkdir' ? null : ''; return { out: '', why: cmd === 'mkdir' ? 'mkdir creates a folder. Run ls to see it.' : 'touch creates an empty file (or updates the time on an existing one).' };
      }
      case 'rm': {
        const t = abs(a.find((x) => !x.startsWith('-')) || '');
        if (!(t in f)) return { out: `rm: cannot remove '${a.at(-1)}': No such file`, err: true, why: 'Nothing to remove at that path.' };
        if (f[t] === null && !a.some((x) => x.includes('r'))) return { out: `rm: ${a.at(-1)}: is a directory`, err: true, why: 'Folders need rm -r. Be careful: there is no recycle bin in Linux.' };
        Object.keys(f).forEach((k) => { if (k === t || k.startsWith(t + '/')) delete f[k]; });
        return { out: '', why: 'rm deletes permanently. On real servers double-check the path first.' };
      }
      case 'whoami': return { out: 'ops', why: 'whoami prints your user name.' };
      case 'id': return { out: 'uid=1000(ops) gid=1000(ops) groups=1000(ops),27(sudo),998(docker)', why: 'id shows your user ID and every group you belong to.' };
      case 'hostname': return { out: 'opslab', why: 'hostname prints the machine name.' };
      case 'uname': return { out: 'Linux opslab 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux', why: 'uname -a shows the kernel version and architecture.' };
      case 'ps': return { out: '  PID TTY          TIME CMD\n    1 ?        00:00:02 systemd\n  812 ?        00:00:00 sshd\n 1203 pts/0    00:00:00 bash\n 1288 pts/0    00:00:00 ps', why: 'ps lists processes. PID 1 is systemd; your shell is a child of sshd. Try ps aux on a real machine.' };
      case 'df': return { out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   29G   11G  73% /\ntmpfs           2.0G     0  2.0G   0% /dev/shm', why: 'df -h shows disk space per filesystem in human-readable sizes. Alert before Use% reaches ~85%.' };
      case 'free': return { out: '               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       1.6Gi       410Mi        12Mi       1.8Gi       2.0Gi\nSwap:             0B          0B          0B', why: 'free -h shows memory. Look at "available", not "free": Linux uses spare RAM as cache.' };
      case 'uptime': return { out: ' 10:42:07 up 12 days,  3:01,  1 user,  load average: 0.42, 0.38, 0.31', why: 'uptime shows how long the machine has run and the 1, 5 and 15 minute load averages. Compare load with the number of cores.' };
      case 'history': return { out: hist.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') || '(empty)', why: 'history lists commands you ran. Press the up arrow here to reuse them.' };
      default: return { out: `${cmd}: command not found`, err: true, why: 'This pretend shell knows a set of common commands. Type help to see them.' };
    }
  };

  linuxRef.current = linux;
  const docker = (a: string[]): Res => {
    const [sub, ...r] = a; const C = ctrs.current;
    const find = (n?: string) => C.find((c) => c.name === n || c.id.startsWith(n || '#'));
    switch (sub) {
      case undefined: case 'help': return { out: 'docker images | pull IMG | run [-d] [-it] [--rm] [--name N] [-p H:C] IMG | ps [-a] | logs N | exec -it N sh | attach N | inspect N | stats\nstop | start | restart | kill | rm [-f] N | rmi IMG | build -t TAG . | tag SRC DST | login -u USER --password-stdin | push IMG | history IMG\nsystem df | system prune | network ls|create | volume ls|create | compose up -d|ps|down\nswarm init | node ls | service create|ls|ps|scale|update|rollback | stack deploy -c FILE NAME | secret create', why: 'The core Docker commands from the Docker track.' };
      case 'images': return { out: 'REPOSITORY   TAG         IMAGE ID       SIZE\n' + images.current.map((i) => { const [r1, t] = i.split(':'); return `${r1.padEnd(12)} ${t.padEnd(11)} ${rid().slice(0, 12)}   ${r1 === 'nginx' ? '188MB' : r1 === 'redis' ? '117MB' : '130MB'}`; }).join('\n'), why: 'Images are read-only templates stored locally. Containers are started from them.' };
      case 'pull': { const img = r[0]?.includes(':') ? r[0] : `${r[0]}:latest`; if (!r[0]) return { out: 'usage: docker pull IMAGE', err: true, why: 'Name an image, like redis:7.' }; if (!images.current.includes(img)) images.current.push(img); return { out: `${img.split(':')[1]}: Pulling from library/${img.split(':')[0]}\nStatus: Downloaded newer image for ${img}`, why: 'pull downloads an image\'s layers from a registry (Docker Hub by default).' }; }
      case 'run': {
        let name = '', ports = '', img = ''; for (let i = 0; i < r.length; i++) { if (r[i] === '--name') name = r[++i]; else if (r[i] === '-p') ports = r[++i]; else if (['-e', '--env', '-v', '--volume', '--network', '--restart', '-w', '--memory', '--cpus', '--env-file', '-u', '--user', '--entrypoint'].includes(r[i])) i++; else if (!r[i].startsWith('-')) { img = r[i]; break; } }
        if (!img) return { out: 'usage: docker run [-d] [--name N] [-p 8080:80] IMAGE', err: true, why: 'run needs an image name at the end.' };
        if (name && find(name)) return { out: `docker: Error: the container name "/${name}" is already in use.`, err: true, why: 'Names must be unique. Remove the old one with docker rm, or pick another name.' };
        const full = img.includes(':') ? img : img + ':latest'; let pulled = ''; if (!images.current.includes(full)) { images.current.push(full); pulled = `Unable to find image '${full}' locally\nlatest: Pulling from library/${img}\n`; }
        const c: Ctr = { id: rid(), name: name || `ops_${Math.random().toString(36).slice(2, 7)}`, image: img, status: 'Up', ports: ports ? `0.0.0.0:${ports.split(':')[0]}->${ports.split(':')[1]}/tcp` : '' }; C.push(c);
        return { out: pulled + c.id, why: `run creates and starts a container${r.includes('-d') ? ' in the background (-d)' : ''}${ports ? `. -p ${ports} forwards host port ${ports.split(':')[0]} to container port ${ports.split(':')[1]}` : ''}. The long string is the container ID.` };
      }
      case 'ps': { const all = r.includes('-a'); const L = C.filter((c) => all || c.status === 'Up'); return { out: 'CONTAINER ID   IMAGE    STATUS          PORTS                  NAMES\n' + (L.map((c) => `${c.id.slice(0, 12)}   ${c.image.padEnd(8)} ${(c.status === 'Up' ? 'Up 2 minutes' : 'Exited (0)').padEnd(15)} ${c.ports.padEnd(22)} ${c.name}`).join('\n') || '(none)'), why: all ? 'ps -a includes stopped containers. They still use disk until removed.' : 'ps lists running containers. Add -a to see stopped ones too.' }; }
      case 'logs': { const c = find(r[0]); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use the name or ID from docker ps.' }; return { out: c.image.startsWith('nginx') ? '/docker-entrypoint.sh: Configuration complete; ready for start up\n172.17.0.1 - - [12/Dec/2026:10:42:07] "GET / HTTP/1.1" 200 615' : c.image.startsWith('redis') ? '1:M 12 Dec 10:42:07.001 * Ready to accept connections tcp' : 'hello from the ops lab', why: 'logs shows what the container printed to stdout/stderr. Add -f to follow live.' }; }
      case 'stop': case 'start': { const c = find(r[0]); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use the name or ID from docker ps -a.' }; c.status = sub === 'stop' ? 'Exited' : 'Up'; return { out: c.name, why: sub === 'stop' ? 'stop sends SIGTERM, waits up to 10 s, then SIGKILL. The container still exists (docker ps -a).' : 'start restarts a stopped container with the same settings.' }; }
      case 'rm': { const c = find(r.find((x) => !x.startsWith('-'))); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use the name or ID from docker ps -a.' }; if (c.status === 'Up' && !r.includes('-f')) return { out: `Error: cannot remove running container ${c.name}. Stop it first or use -f`, err: true, why: 'Stop it with docker stop, or force with docker rm -f.' }; ctrs.current = C.filter((x) => x !== c); return { out: c.name, why: 'rm deletes the container and its writable layer. The image stays.' }; }
      case 'exec': { const c = find(r.filter((x) => !x.startsWith('-'))[0]); const cmd2 = r.filter((x) => !x.startsWith('-')).slice(1).join(' '); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use a running container name from docker ps.' }; if (c.status !== 'Up') return { out: `Error: container ${c.name} is not running`, err: true, why: 'exec only works on running containers. Start it first.' }; const outs: Record<string, string> = { ls: 'bin  etc  home  usr  var', 'ls /usr/share/nginx/html': '50x.html  index.html', hostname: c.id.slice(0, 12), env: 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin\nHOSTNAME=' + c.id.slice(0, 12), sh: '# (interactive shell opened, type exit to leave)', bash: 'root@' + c.id.slice(0, 12) + ':/#' }; return { out: outs[cmd2] ?? `ran "${cmd2}" inside ${c.name}`, why: 'exec runs a command inside a running container. docker exec -it NAME sh gives you a shell for debugging.' }; }
      case 'inspect': { const c = find(r[0]); if (!c) return { out: `Error: No such object: ${r[0] ?? ''}`, err: true, why: 'Inspect a container name or ID from docker ps -a.' }; return { out: JSON.stringify([{ Id: c.id, Name: '/' + c.name, State: { Status: c.status === 'Up' ? 'running' : 'exited', ExitCode: 0 }, Config: { Image: c.image }, NetworkSettings: { IPAddress: '172.17.0.2', Ports: c.ports || null } }], null, 2), why: 'inspect prints the full JSON config: state, IP, mounts, ports. Add -f "{{.State.Status}}" to pick one field.' }; }
      case 'build': { const ti = r.indexOf('-t'); const tag = ti >= 0 ? r[ti + 1] : ''; if (!tag || !r.includes('.')) return { out: 'usage: docker build -t NAME:TAG .', err: true, why: 'Give a tag with -t and the build folder, usually a dot.' }; const full = tag.includes(':') ? tag : tag + ':latest'; if (!images.current.includes(full)) images.current.push(full); return { out: '[+] Building 4.2s (8/8) FINISHED\n => [1/3] FROM python:3.12-slim                 CACHED\n => [2/3] COPY app.py .                          0.1s\n => [3/3] CMD ["python","app.py"]                0.0s\n => naming to docker.io/library/' + full, why: 'build reads the Dockerfile in the folder and creates an image, one layer per step. Unchanged steps come from the cache.' }; }
      case 'network': { if (r[0] === 'create' && r[1]) return { out: rid() + rid(), why: `Created network ${r[1]}. Containers on it can reach each other by name.` }; return { out: 'NETWORK ID     NAME      DRIVER    SCOPE\n' + rid().slice(0, 12) + '   bridge    bridge    local\n' + rid().slice(0, 12) + '   host      host      local\n' + rid().slice(0, 12) + '   none      null      local', why: 'Every Docker host has bridge, host and none networks. Make your own with docker network create for name-based DNS.' }; }
      case 'volume': { if (r[0] === 'create' && r[1]) return { out: r[1], why: `Created volume ${r[1]}. Mount it with -v ${r[1]}:/path so data survives container removal.` }; return { out: 'DRIVER    VOLUME NAME\nlocal     pgdata', why: 'Volumes are Docker-managed storage that outlives containers.' }; }
      case 'compose': { const v = r[0]; if (v === 'up') { ['web', 'db'].forEach((n) => { const nm = 'shop-' + n + '-1'; if (!find(nm)) C.push({ id: rid(), name: nm, image: n === 'web' ? 'shop-web' : 'postgres:16', status: 'Up', ports: n === 'web' ? '0.0.0.0:8000->8000/tcp' : '5432/tcp' }); else find(nm)!.status = 'Up'; }); return { out: '✔ Network shop_default  Created\n✔ Container shop-db-1   Healthy\n✔ Container shop-web-1  Started', why: 'compose up starts every service in compose.yaml on its own network. Run docker ps to see them.' }; } if (v === 'down') { ctrs.current = C.filter((c) => !c.name.startsWith('shop-')); return { out: '✔ Container shop-web-1  Removed\n✔ Container shop-db-1   Removed\n✔ Network shop_default  Removed', why: 'compose down stops and removes the stack. Named volumes are kept unless you add -v.' }; } if (v === 'ps') return docker(['ps']); return { out: 'usage: docker compose up -d | down | ps', err: true, why: 'Try compose up -d, compose ps or compose down.' }; }
      case 'version': return { out: 'Client: Docker Engine - Community\n Version:    27.3.1\nServer: Docker Engine - Community\n Engine:\n  Version:   27.3.1\n  API version: 1.47', why: 'Two parts answer: the client (the docker command you type) and the server (dockerd, the daemon doing the work). If the Server part errors, the daemon is not running or you lack permission on its socket.' };
      case 'create': { const res = docker(['run', ...r]); if (res.err) return res; const c = C[C.length - 1] || ctrs.current[ctrs.current.length - 1]; if (c) c.status = 'Exited'; return { out: res.out, why: 'create makes the container but does not start it (status Created). docker start NAME runs it. docker run = create + start.' }; }
      case 'attach': { const c = find(r[0]); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use a running container name from docker ps.' }; return { out: `(attached to the main process of ${c.name}. Ctrl+P then Ctrl+Q detaches; Ctrl+C or exit would STOP the container)`, why: 'attach connects you to the container\'s main process, not a new shell. Leaving with exit or Ctrl+C stops the container. For debugging, use docker exec -it NAME sh instead.' }; }
      case 'kill': { const c = find(r[0]); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use the name or ID from docker ps.' }; c.status = 'Exited'; return { out: c.name, why: 'kill sends SIGKILL at once: no chance to finish requests or save state (exit code 137). Use docker stop first; kill only when stop hangs.' }; }
      case 'restart': { const c = find(r[0]); if (!c) return { out: `Error: No such container: ${r[0] ?? ''}`, err: true, why: 'Use the name or ID from docker ps -a.' }; c.status = 'Up'; return { out: c.name, why: 'restart = stop + start. Same container, same files and settings.' }; }
      case 'rmi': { const img = r.find((x) => !x.startsWith('-')) || ''; const full = img.includes(':') ? img : img + ':latest'; if (!images.current.includes(full)) return { out: `Error response from daemon: No such image: ${img}`, err: true, why: 'docker images lists what exists.' }; const user = C.find((c) => (c.image.includes(':') ? c.image : c.image + ':latest') === full); if (user && !r.includes('-f')) return { out: `Error response from daemon: conflict: unable to remove repository reference "${img}" - container ${user.id.slice(0, 12)} is using its referenced image`, err: true, why: `Container ${user.name} was created from this image. Remove the container first (docker rm -f ${user.name}).` }; images.current = images.current.filter((i) => i !== full); return { out: `Untagged: ${full}\nDeleted: sha256:${rid()}${rid()}`, why: 'rmi deletes an image from this machine. Registries still have their copy.' }; }
      case 'tag': { const [src, dst] = r; if (!src || !dst) return { out: 'usage: docker tag SOURCE[:TAG] TARGET[:TAG]', err: true, why: 'Give the existing image and the new name, e.g. docker tag shop:1.1 sourabh/shop:1.1' }; const fs2 = src.includes(':') ? src : src + ':latest'; if (!images.current.includes(fs2)) return { out: `Error response from daemon: No such image: ${src}`, err: true, why: 'Build it first: docker build -t ' + src + ' .' }; const fd = dst.includes(':') ? dst : dst + ':latest'; if (!images.current.includes(fd)) images.current.push(fd); return { out: '', why: `${fd} is now a second name for the same image (same IMAGE ID). The part before / is the registry account it will be pushed to.` }; }
      case 'login': { if (r.includes('-p') || r.includes('--password')) return { out: 'WARNING! Using --password via the CLI is insecure. Use --password-stdin.\nLogin Succeeded', why: 'A password on the command line ends up in shell history and CI logs. Pipe an access token instead: echo "$TOKEN" | docker login -u USER --password-stdin' }; const ui = r.indexOf('-u'); const u = ui >= 0 ? r[ui + 1] : 'sourabh'; dx.current.login = u; return { out: `${r.includes('--password-stdin') ? '' : 'Username: ' + u + '\nPassword: (paste an access token, not your account password)\n'}Login Succeeded`, why: 'Logged in to Docker Hub. Use an access token from Account settings → Security with only the scope you need. ECR: aws ecr get-login-password | docker login --username AWS --password-stdin ACCOUNT.dkr.ecr.REGION.amazonaws.com' }; }
      case 'push': { const img = r[0] || ''; const full = img.includes(':') ? img : img + ':latest'; if (!images.current.includes(full)) return { out: `An image does not exist locally with the tag: ${img.split(':')[0]}`, err: true, why: 'Tag it first: docker tag shop:1.1 sourabh/shop:1.1' }; if (!img.includes('/')) return { out: `denied: requested access to the resource is denied`, err: true, why: `An image called just "${img}" would go to the official library, which you cannot push to. Prefix it with your account: docker tag ${img} sourabh/${img}` }; if (!dx.current.login) return { out: 'denied: requested access to the resource is denied\nunauthorized: authentication required', err: true, why: 'Log in first: echo "$TOKEN" | docker login -u sourabh --password-stdin' }; return { out: `The push refers to repository [docker.io/${full.split(':')[0]}]\n5f70bf18a086: Pushed\na3ed95caeb02: Layer already exists\n${full.split(':')[1]}: digest: sha256:${rid()}${rid()} size: 1789`, why: 'Only new layers are uploaded; shared base layers already exist. Anyone allowed can now docker pull ' + full }; }
      case 'history': { const img = r[0] || ''; return { out: `IMAGE          CREATED BY                                      SIZE\n${rid().slice(0, 12)}   CMD ["python" "app.py"]                         0B\n<missing>      COPY . . # buildkit                             12kB\n<missing>      RUN pip install --no-cache-dir -r requir…       38MB\n<missing>      COPY requirements.txt . # buildkit              120B\n<missing>      WORKDIR /app                                    0B\n<missing>      FROM python:3.12-slim                           125MB`, why: `history shows the layers of ${img || 'the image'}, newest first, and which instruction made each one. Big layers are where to slim the image.` }; }
      case 'stats': return { out: 'CONTAINER ID   NAME   CPU %   MEM USAGE / LIMIT     NET I/O\n' + (C.filter((c) => c.status === 'Up').map((c, i) => `${c.id.slice(0, 12)}   ${c.name}   0.0${i + 2}%   ${7 + i * 3}.1MiB / 3.8GiB   1.2kB / 0B`).join('\n') || '(no running containers)'), why: 'stats shows live CPU and memory per container (--no-stream prints once). Compare with --memory limits.' };
      case 'cp': return { out: '', why: 'cp copies files between a container and the host: docker cp web:/etc/nginx/nginx.conf . (out) or docker cp index.html web:/usr/share/nginx/html/ (in). Good for debugging; real changes belong in the image.' };
      case 'system': { if (r[0] === 'df') return { out: `TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          ${images.current.length}         ${new Set(C.map((c) => c.image)).size}         1.2GB     640MB (53%)\nContainers      ${C.length}         ${C.filter((c) => c.status === 'Up').length}         2.1MB     ${C.filter((c) => c.status !== 'Up').length ? '1.4MB' : '0B'}\nLocal Volumes   1         1         48MB      0B`, why: 'system df shows what Docker uses on disk and how much could be reclaimed.' }; if (r[0] === 'prune') { const n = C.filter((c) => c.status !== 'Up').length; ctrs.current = C.filter((c) => c.status === 'Up'); return { out: `WARNING! This will remove:\n  - all stopped containers\n  - all networks not used by at least one container\n  - all dangling images\n  - unused build cache\nDeleted Containers: ${n}\nTotal reclaimed space: 412MB`, why: 'prune removes stopped containers, unused networks and dangling images. -a also removes every unused image; --volumes deletes volumes, which can be real data. Check first.' }; } return { out: 'usage: docker system df | prune', err: true, why: '' }; }
      case 'container': case 'image': { if (r[0] === 'prune') { if (sub === 'container') { const n = C.filter((c) => c.status !== 'Up').length; ctrs.current = C.filter((c) => c.status === 'Up'); return { out: `Deleted Containers: ${n}\nTotal reclaimed space: 1.4MB`, why: 'container prune removes every stopped container.' }; } return { out: 'Deleted Images:\ndeleted: sha256:' + rid() + '\nTotal reclaimed space: 230MB', why: 'image prune removes dangling images (no tag). Add -a for every image no container uses.' }; } if (r[0] === 'ls') return docker(sub === 'image' ? ['images'] : ['ps', ...r.slice(1)]); return { out: `usage: docker ${sub} ls | prune`, err: true, why: '' }; }
      case 'swarm': { if (r[0] === 'init') { if (dx.current.swarm) return { out: 'Error response from daemon: This node is already part of a swarm.', err: true, why: 'docker swarm leave --force to start over (on a test box only).' }; dx.current.swarm = true; return { out: 'Swarm initialized: current node (k3x9…) is now a manager.\n\nTo add a worker to this swarm, run the following command:\n\n    docker swarm join --token SWMTKN-1-3xq0…-9fz2 10.0.1.10:2377', why: 'This machine is now a swarm manager. Run the printed join command on other servers to add workers. Open 2377, 7946 and 4789 only between the cluster nodes.' }; } if (r[0] === 'join') return { out: 'This node joined a swarm as a worker.', why: 'Workers run tasks; managers schedule them and keep the cluster state.' }; if (r[0] === 'leave') { dx.current.swarm = false; dx.current.svc = {}; return { out: 'Node left the swarm.', why: 'A manager needs --force to leave, because leaving can break the cluster.' }; } if (r[0] === 'join-token') return { out: 'docker swarm join --token SWMTKN-1-3xq0…-9fz2 10.0.1.10:2377', why: 'Prints the join command again. Treat the token like a password.' }; return { out: 'usage: docker swarm init | join | join-token worker | leave', err: true, why: '' }; }
      case 'node': { if (!dx.current.swarm) return { out: 'Error response from daemon: This node is not a swarm manager. Use "docker swarm init" or "docker swarm join" to connect this node to swarm and try again.', err: true, why: 'Create a swarm first: docker swarm init' }; return { out: 'ID                            HOSTNAME   STATUS    AVAILABILITY   MANAGER STATUS   ENGINE VERSION\nk3x9q1w2e3r4t5y6u7i8o9p0 *    manager1   Ready     Active         Leader           27.3.1\nm4n5b6v7c8x9z0a1s2d3f4g5      worker1    Ready     Active                          27.3.1\np6o7i8u9y0t1r2e3w4q5a6s7      worker2    Ready     Active                          27.3.1', why: 'The swarm\'s machines. * is the one you are on. Use an odd number of managers (1, 3, 5).' }; }
      case 'service': { if (!dx.current.swarm) return { out: 'Error response from daemon: This node is not a swarm manager.', err: true, why: 'Services only exist in a swarm. Run docker swarm init first.' }; const S2 = dx.current.svc; const v = r[0]; const rest = r.slice(1);
        if (v === 'create') { let name = '', rep = 1, port = '', img = ''; for (let i = 0; i < rest.length; i++) { if (rest[i] === '--name') name = rest[++i]; else if (rest[i] === '--replicas') rep = +rest[++i] || 1; else if (rest[i] === '-p' || rest[i] === '--publish') port = rest[++i]; else if (!rest[i].startsWith('-')) { img = rest[i]; break; } } if (!img) return { out: 'usage: docker service create --name N --replicas 3 -p 8080:80 IMAGE', err: true, why: '' }; name = name || 'svc' + Object.keys(S2).length; if (S2[name]) return { out: `Error response from daemon: rpc error: name conflicts with an existing object: service ${name} already exists`, err: true, why: 'Pick another name, or change it with docker service update.' }; S2[name] = { image: img, replicas: rep, port }; return { out: `${rid()}\noverall progress: ${rep} out of ${rep} tasks\n${Array.from({ length: rep }, (_, i) => `${i + 1}/${rep}: running   [==================================================>]`).join('\n')}\nverify: Service converged`, why: `A service with ${rep} replicas, spread over the nodes.${port ? ` -p ${port} uses the routing mesh: port ${port.split(':')[0]} answers on EVERY node's IP.` : ''} If a node dies, its tasks are started elsewhere.` }; }
        if (v === 'ls') return { out: 'ID             NAME   MODE         REPLICAS   IMAGE          PORTS\n' + Object.entries(S2).map(([n, x]) => `${rid().slice(0, 12)}   ${n.padEnd(6)} replicated   ${x.replicas}/${x.replicas}        ${x.image.padEnd(14)} ${x.port ? '*:' + x.port.replace(':', '->') + '/tcp' : ''}`).join('\n'), why: 'REPLICAS shows running / desired.' };
        const n = rest.filter((x) => !x.startsWith('-') && !/^\d/.test(x)).pop() || ''; const x = S2[n];
        if (v === 'scale') { const m = rest.join(' ').match(/(\S+)=(\d+)/); if (!m || !S2[m[1]]) return { out: 'usage: docker service scale NAME=N', err: true, why: 'e.g. docker service scale web=5' }; S2[m[1]].replicas = +m[2]; return { out: `${m[1]} scaled to ${m[2]}\noverall progress: ${m[2]} out of ${m[2]} tasks\nverify: Service converged`, why: 'The swarm starts or stops tasks to match the new desired count.' }; }
        if (!x) return { out: `Error: no such service: ${n}`, err: true, why: 'docker service ls lists the services.' };
        if (v === 'ps') return { out: 'ID             NAME      IMAGE          NODE       DESIRED STATE   CURRENT STATE\n' + Array.from({ length: x.replicas }, (_, i) => `${rid().slice(0, 12)}   ${n}.${i + 1}   ${x.image.padEnd(14)} ${['manager1', 'worker1', 'worker2'][i % 3].padEnd(10)} Running         Running ${i + 1} minutes ago`).join('\n'), why: 'Each replica is a task placed on a node. Spreading them means one node failing does not take the service down.' };
        if (v === 'update') { const ii = rest.indexOf('--image'); if (ii < 0) return { out: 'usage: docker service update --image IMAGE NAME', err: true, why: '' }; x.prev = x.image; x.image = rest[ii + 1]; return { out: `${n}\noverall progress: ${x.replicas} out of ${x.replicas} tasks\nverify: Service converged`, why: `Rolling update from ${x.prev} to ${x.image}, a task at a time (--update-parallelism 1, --update-delay 10s to slow it). If it goes wrong: docker service rollback ${n}` }; }
        if (v === 'rollback') { if (!x.prev) return { out: `Error response from daemon: rpc error: service ${n} does not have a previous spec`, err: true, why: 'There is nothing to roll back to yet. Update it first.' }; [x.image, x.prev] = [x.prev, x.image]; return { out: `${n}\nrollback: manually requested rollback\noverall progress: rolling back update: ${x.replicas} out of ${x.replicas} tasks\nverify: Service converged`, why: `Back on ${x.image}. Rollback swaps to the previous service spec.` }; }
        if (v === 'rm') { delete S2[n]; return { out: n, why: 'Removed the service and all its tasks.' }; }
        if (v === 'logs') return { out: `${n}.1.${rid().slice(0, 6)}@worker1 | listening on :80`, why: 'service logs merges the logs of every replica.' };
        return { out: 'usage: docker service create | ls | ps | scale | update | rollback | logs | rm', err: true, why: '' }; }
      case 'stack': { if (!dx.current.swarm) return { out: 'this node is not a swarm manager. Use "docker swarm init" first', err: true, why: '' }; if (r[0] === 'deploy') { const nm = r[r.length - 1]; dx.current.svc[nm + '_web'] = { image: 'sourabh/shop:1.1', replicas: 3, port: '8080:8000' }; dx.current.svc[nm + '_db'] = { image: 'postgres:16', replicas: 1 }; return { out: `Creating network ${nm}_default\nCreating service ${nm}_web\nCreating service ${nm}_db`, why: 'stack deploy takes a Compose file and creates every service in the swarm, using the deploy: section for replicas and update settings. Run it again after changing the file to update.' }; } if (r[0] === 'ls') return { out: 'NAME   SERVICES\n' + [...new Set(Object.keys(dx.current.svc).filter((k) => k.includes('_')).map((k) => k.split('_')[0]))].map((k) => `${k}   2`).join('\n'), why: '' }; if (r[0] === 'services') return docker(['service', 'ls']); if (r[0] === 'rm') { Object.keys(dx.current.svc).filter((k) => k.startsWith(r[1] + '_')).forEach((k) => delete dx.current.svc[k]); return { out: `Removing service ${r[1]}_web\nRemoving service ${r[1]}_db`, why: '' }; } return { out: 'usage: docker stack deploy -c FILE NAME | ls | services NAME | rm NAME', err: true, why: '' }; }
      case 'secret': { if (!dx.current.swarm) return { out: 'Error response from daemon: This node is not a swarm manager.', err: true, why: 'Secrets are a swarm feature.' }; if (r[0] === 'create' && r[1]) { dx.current.secrets.push(r[1]); return { out: rid() + rid(), why: `Stored ${r[1]} encrypted in the swarm. Services that list it get it as a file at /run/secrets/${r[1]}, never as an env var or in the image.` }; } return { out: 'ID                          NAME      CREATED\n' + dx.current.secrets.map((x) => `${rid()}   ${x}   1 minute ago`).join('\n'), why: 'You can list secrets but never read their value back.' }; }
      default: return { out: `docker: '${sub}' is not a docker command in this playground.`, err: true, why: 'Type docker help to see what is supported.' };
    }
  };

  const k8sExtra = (a: string[], ns: string, all: boolean): Res | null => {
    const K = kx.current; const [verb, ...r] = a; const P = pods.current; const kind = (r[0] || '').toLowerCase(); const shop = ns === 'shop';
    const settle = () => setTimeout(() => { pods.current.forEach((p) => (p.ready = true)); }, 2500);
    const shopPods = () => { const lab = r.includes('--show-labels'); const pend = K.reportCpu === '8'; return 'NAME                     READY   STATUS    RESTARTS   AGE' + (lab ? '   LABELS' : '') + '\n' + [['api-5c9d-7kq2m', '1/1', 'Running', 'app=api-v2'], ['api-5c9d-x8w4n', '1/1', 'Running', 'app=api-v2'], [K.reportPod, pend ? '0/1' : '1/1', pend ? 'Pending' : 'Running', 'app=report']].map(([n, rd, st, l]) => `${n.padEnd(24)} ${rd}     ${st.padEnd(9)} 0          ${st === 'Pending' ? '6m' : '2d'}${lab ? '    ' + l : ''}`).join('\n'); };
    if (verb === 'logs' && /^deploy(ment)?\//.test(r[0] || '')) return { out: '10:41:58 INFO  booting web\n10:42:01 INFO  listening on :80\n10:42:07 INFO  GET /health 200 2ms', why: 'logs deploy/web picks one of the Deployment\'s pods for you. For a specific pod use its name from kubectl get pods; add --previous after a crash.' };
    if (verb === 'config') { if (r[0] === 'get-contexts') return { out: 'CURRENT   NAME            CLUSTER         AUTHINFO        NAMESPACE\n' + ['minikube', 'dev.k8s.local'].map((c) => `${K.ctx === c ? '*' : ' '}         ${c.padEnd(15)} ${c.padEnd(15)} ${c.padEnd(15)} ${c === 'minikube' ? 'default' : 'shop'}`).join('\n'), why: 'A context = cluster + user + default namespace. * marks the one every kubectl command goes to right now. Check it before changing anything.' }; if (r[0] === 'current-context') return { out: K.ctx, why: 'The cluster kubectl talks to right now.' }; if (r[0] === 'use-context') { if (!['minikube', 'dev.k8s.local'].includes(r[1])) return { out: `error: no context exists with the name: "${r[1] ?? ''}"`, err: true, why: 'kubectl config get-contexts lists them.' }; K.ctx = r[1]; return { out: `Switched to context "${r[1]}".`, why: 'From now on every command goes to ' + r[1] + '.' }; } if (r[0] === 'set-context') return { out: `Context "${K.ctx}" modified.`, why: '--current --namespace=shop makes shop the default namespace, so you can drop -n shop.' }; return { out: 'usage: kubectl config get-contexts | current-context | use-context NAME', err: true, why: '' }; }
    if (verb === 'create' && (kind === 'namespace' || kind === 'ns')) { const n = r[1]; if (!n) return { out: 'error: exactly one NAME is required', err: true, why: '' }; if (K.ns.includes(n)) return { out: `Error from server (AlreadyExists): namespaces "${n}" already exists`, err: true, why: '' }; K.ns.push(n); return { out: `namespace/${n} created`, why: `Use it with -n ${n}. Namespaces separate teams or environments inside one cluster.` }; }
    if (verb === 'create' && kind === 'job') return { out: `job.batch/${r[r.length - 1]} created`, why: 'Runs a CronJob\'s job right now, handy to test it without waiting for the schedule.' };
    if (verb === 'create' && (kind === 'role' || kind === 'rolebinding' || kind === 'clusterrole' || kind === 'clusterrolebinding')) return { out: `${kind}.rbac.authorization.k8s.io/${r[1]} created`, why: kind.includes('binding') ? 'A binding gives the role to a user, group or ServiceAccount. Test with kubectl auth can-i … --as USER' : 'A Role lists allowed verbs on resources. On its own it grants nothing until bound.' };
    if (verb === 'auth' && r[0] === 'can-i') { const v2 = r[1], res = r[2] || ''; const as = r.includes('--as') ? r[r.indexOf('--as') + 1] : ''; const yes = !as || (as === 'asha' && ['get', 'list', 'watch'].includes(v2) && res.startsWith('pod') && shop); return { out: yes ? 'yes' : 'no', why: as ? `${as} ${yes ? 'may' : 'may NOT'} ${v2} ${res}${ns ? ' in ' + ns : ''}. asha only has pod-reader (get, list, watch pods) in shop.` : 'You are the admin of this pretend cluster. Add --as USER to test someone else.' }; }
    if (verb === 'label' && (kind === 'node' || kind === 'nodes')) { K.labels[r[1]] = r[2]; return { out: `node/${r[1]} labeled`, why: `nodeSelector: { ${(r[2] || '').replace('=', ': ')} } now sends pods to ${r[1]}.` }; }
    if (verb === 'taint') { const n = r[1], t = r[2] || ''; if (t.endsWith('-')) { delete K.taints[n]; return { out: `node/${n} untainted`, why: 'The trailing - removes the taint.' }; } K.taints[n] = t; return { out: `node/${n} tainted`, why: `${n} now refuses pods that do not tolerate ${t}. A toleration only ALLOWS a pod there; add affinity to force it.` }; }
    if (verb === 'expose') { return { out: K.svcWeb ? 'Error from server (AlreadyExists): services "web" already exists' : 'service/web exposed', err: K.svcWeb, why: K.svcWeb ? 'web already has a Service: kubectl get svc' : 'expose creates a Service that selects the Deployment\'s pod labels.' }; }
    if (verb === 'autoscale') { K.hpa = true; return { out: 'horizontalpodautoscaler.autoscaling/web autoscaled', why: 'The HPA now keeps CPU near the target by changing replicas between min and max. It needs metrics-server and CPU requests on the pods.' }; }
    if (verb === 'set' && r[0] === 'image') { const m = r.join(' ').match(/=(\S+)/); if (!m) return { out: 'usage: kubectl set image deploy/web web=nginx:1.28', err: true, why: '' }; if (/^nginx:1\.99/.test(m[1])) { K.rev.push(m[1]); P.forEach((p, i) => { if (i === 0) { p.name = pname(); p.ready = false; } }); return { out: 'deployment.apps/web image updated', why: 'Watch it: kubectl rollout status deploy/web. This version will not start (ErrImagePull), so the rollout stalls instead of replacing every pod.' }; } K.rev.push(m[1]); pods.current = P.map(() => ({ name: pname(), ready: false })); settle(); return { out: 'deployment.apps/web image updated', why: `A new ReplicaSet with ${m[1]} is scaled up while the old one scales down. kubectl rollout status deploy/web to watch it.` }; }
    if (verb === 'set' && r[0] === 'selector') { const sel = r.find((x) => /^\w+=/.test(x)); if (!sel) return { out: "usage: kubectl set selector svc api 'app=api-v2' -n shop", err: true, why: '' }; K.apiSel = sel; return { out: 'service/api selector updated', why: `The Service now selects ${sel}. Check: kubectl get endpoints api -n shop` }; }
    if (verb === 'set' && r[0] === 'resources') { const m = r.join(' ').match(/cpu=(\w+)/); if (!m) return { out: 'usage: kubectl set resources deploy report --requests=cpu=500m -n shop', err: true, why: '' }; K.reportCpu = m[1]; if (m[1] !== '8') K.reportPod = 'report-' + Math.random().toString(36).slice(2, 6) + '-' + Math.random().toString(36).slice(2, 7); return { out: 'deployment.apps/report resource requirements updated', why: `The request is now ${m[1]}: a new pod is created and fits on a node. kubectl get pods -n shop` }; }
    if (verb === 'rollout' && r[0] === 'history') return { out: 'deployment.apps/web\nREVISION  CHANGE-CAUSE\n' + K.rev.map((x, i) => `${i + 1}         image ${x}`).join('\n'), why: 'Each change to the pod template is a revision. rollout undo goes back one; --to-revision=N picks one.' };
    if (verb === 'rollout' && r[0] === 'undo') { if (K.rev.length < 2) return { out: 'error: no rollout history found for deployment "web"', err: true, why: 'There is only one revision. Change the image first.' }; const bad = K.rev.pop(); pods.current = P.map(() => ({ name: pname(), ready: false })); settle(); return { out: 'deployment.apps/web rolled back', why: `Back to ${K.rev[K.rev.length - 1]} (from ${bad}). Undo is itself a rolling update. Find out why the new version failed before trying again.` }; }
    if (verb === 'rollout' && r[0] === 'status' && /1\.99/.test(K.rev[K.rev.length - 1] || '')) return { out: 'Waiting for deployment "web" rollout to finish: 1 out of 3 new replicas have been updated...\nerror: deployment "web" exceeded its progress deadline', err: true, why: 'The new pod cannot pull its image, so the rollout is stuck. The old pods still serve traffic. Roll back: kubectl rollout undo deploy/web' };
    if (verb === 'describe' && (kind === 'svc' || kind === 'service') && (r[1] === 'api' || shop)) return { out: `Name:              api\nNamespace:         shop\nSelector:          ${K.apiSel}\nType:              ClusterIP\nIP:                10.96.88.20\nPort:              http  80/TCP\nTargetPort:        8080/TCP\nEndpoints:         ${K.apiSel === 'app=api-v2' ? '10.244.1.12:8080,10.244.2.9:8080' : '<none>'}`, why: K.apiSel === 'app=api-v2' ? 'Endpoints are filled: the Service finds both api pods.' : `Selector is ${K.apiSel}. Compare with the pod labels: kubectl get pods -n shop --show-labels` };
    if (verb === 'describe' && (kind === 'pod' || kind === 'po') && (r[1] || '').startsWith('report')) { const pend = K.reportCpu === '8'; return { out: `Name:         ${K.reportPod}\nNamespace:    shop\nStatus:       ${pend ? 'Pending' : 'Running'}\nContainers:\n  report:\n    Requests:\n      cpu:     ${K.reportCpu}\n      memory:  512Mi\nEvents:\n` + (pend ? '  Warning  FailedScheduling  6m  default-scheduler  0/3 nodes are available: 3 Insufficient cpu. preemption: 0/3 nodes are available: 3 No preemption victims found.' : '  Normal  Scheduled  20s  default-scheduler  Successfully assigned shop/' + K.reportPod + ' to node-3\n  Normal  Started    15s  kubelet            Started container report'), why: pend ? 'The pod asks for 8 CPUs but no node has 8 free (they have 2 each). It will stay Pending forever. Lower the request to what it really needs: kubectl set resources deploy report --requests=cpu=500m -n shop' : 'Scheduled and running now that the request fits.' }; }
    if (verb === 'get') {
      if (kind === 'pods' || kind === 'pod' || kind === 'po') { if (shop) return { out: shopPods(), why: K.reportCpu === '8' ? 'report is Pending: it was never placed on a node. kubectl describe pod ' + K.reportPod + ' -n shop shows why.' : 'All pods are running.' }; if (r.includes('--show-labels')) return { out: 'NAME              READY   STATUS    LABELS\n' + P.map((p) => `${p.name.padEnd(17)} ${p.ready ? '1/1' : '0/1'}     ${p.ready ? 'Running' : 'ContainerCreating'}   app=web,pod-template-hash=7d4f`).join('\n'), why: 'Labels are how Services, ReplicaSets and selectors find pods.' }; if (all) return { out: 'NAMESPACE     NAME                      READY   STATUS\n' + P.map((p) => `default       ${p.name.padEnd(25)} ${p.ready ? '1/1' : '0/1'}     ${p.ready ? 'Running' : 'ContainerCreating'}`).join('\n') + '\nkube-system   coredns-7db6d8ff4d-2xk9p  1/1     Running\nkube-system   kube-proxy-8j2kd          1/1     Running\nshop          api-5c9d-7kq2m            1/1     Running', why: '-A shows every namespace.' }; return null; }
      if (kind === 'ns' || kind === 'namespace' || kind === 'namespaces') return { out: 'NAME              STATUS   AGE\n' + K.ns.map((n) => `${n.padEnd(17)} Active   ${n === 'shop' ? '2d' : '30d'}`).join('\n'), why: 'kube-system holds the cluster\'s own parts; leave it alone. Pick a namespace with -n.' };
      if (kind === 'deploy' || kind === 'deployment' || kind === 'deployments') { if (shop) return { out: `NAME     READY   UP-TO-DATE   AVAILABLE\napi      2/2     2            2\nreport   ${K.reportCpu === '8' ? '0/1     1            0' : '1/1     1            1'}`, why: '' }; return null; }
      if (kind === 'rs' || kind === 'replicaset' || kind === 'replicasets') return { out: 'NAME          DESIRED   CURRENT   READY\n' + K.rev.map((x, i) => `web-${(7 + i).toString(16)}d4f${i}   ${i === K.rev.length - 1 ? P.length : 0}         ${i === K.rev.length - 1 ? P.length : 0}         ${i === K.rev.length - 1 ? P.filter((p) => p.ready).length : 0}`).join('\n'), why: 'Each Deployment revision has its own ReplicaSet. Old ones are kept at 0 replicas so rollout undo is instant.' };
      if (kind === 'endpoints' || kind === 'ep') { if (shop || r[1] === 'api') return { out: `NAME   ENDPOINTS   AGE\napi    ${K.apiSel === 'app=api-v2' ? '10.244.1.12:8080,10.244.2.9:8080' : '<none>     '}   2d`, why: K.apiSel === 'app=api-v2' ? 'Fixed: the Service now sends traffic to both api pods.' : '<none> means the Service selects no ready pods. Compare its selector (kubectl describe svc api -n shop) with the pod labels (kubectl get pods -n shop --show-labels).' }; return { out: 'NAME         ENDPOINTS                                   AGE\nkubernetes   10.0.11.10:6443                             30d\nweb          ' + P.filter((p) => p.ready).map((_, i) => `10.244.${i + 1}.7:80`).join(',') + '   12m', why: 'Endpoints are the pod IPs behind a Service. Empty = selector matches nothing or pods are not Ready.' }; }
      if (kind === 'hpa') return K.hpa ? { out: 'NAME   REFERENCE        TARGETS   MINPODS   MAXPODS   REPLICAS   AGE\nweb    Deployment/web   38%/70%   2         10        3          1m', why: 'TARGETS = current / target CPU (of the request). Shows <unknown> without metrics-server or CPU requests.' } : { out: 'No resources found in default namespace.', why: 'Create one: kubectl autoscale deploy/web --cpu-percent=70 --min=2 --max=10' };
      if (kind === 'pvc' || kind === 'persistentvolumeclaims') return { out: 'NAME        STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS\ndata-db-0   Bound    pvc-3f1c2a9e-77d1-4c1b-9b0e-5c2f8e1a6d40   10Gi       RWO            gp3', why: 'Bound = a real disk (an EBS volume here) was created and attached to the claim. Pending = no StorageClass could provide it.' };
      if (kind === 'pv') return { out: 'NAME                                       CAPACITY   RECLAIM POLICY   STATUS   CLAIM\npvc-3f1c2a9e-77d1-4c1b-9b0e-5c2f8e1a6d40   10Gi       Delete           Bound    default/data-db-0', why: 'Reclaim policy Delete removes the disk when the claim is deleted; Retain keeps it.' };
      if (kind === 'cronjobs' || kind === 'cronjob' || kind === 'cj') return { out: 'NAME             SCHEDULE    TIMEZONE   SUSPEND   ACTIVE   LAST SCHEDULE\nnightly-backup   0 2 * * *   <none>     False     0        8h', why: 'Runs at 02:00 every day (cluster time zone, usually UTC). Test it now: kubectl create job --from=cronjob/nightly-backup test-run' };
      if (kind === 'jobs' || kind === 'job') return { out: 'NAME                      STATUS     COMPLETIONS   DURATION   AGE\nnightly-backup-28911420   Complete   1/1           41s        8h', why: 'A Job runs until it succeeds. Its pod stays (Completed) so you can read the logs.' };
      if (kind === 'ds' || kind === 'daemonset' || kind === 'daemonsets') return { out: 'NAMESPACE     NAME            DESIRED   CURRENT   READY   NODE SELECTOR\nkube-system   kube-proxy      3         3         3       kubernetes.io/os=linux\nmonitoring    node-exporter   3         3         3       <none>', why: 'A DaemonSet runs one pod on every node: DESIRED equals the node count. New nodes get one automatically.' };
      if (kind === 'ingress' || kind === 'ing' || kind === 'ingresses') return { out: 'NAME   CLASS   HOSTS              ADDRESS                         PORTS     AGE\nshop   nginx   shop.example.com   a1b2c3.elb.ap-south-1.amazonaws.com   80, 443   3d', why: 'One Ingress (one load balancer) routes shop.example.com/api and / to different Services.' };
      if ((kind === 'svc' || kind === 'service' || kind === 'services') && shop) return { out: 'NAME   TYPE        CLUSTER-IP    PORT(S)\napi    ClusterIP   10.96.88.20   80/TCP', why: '' };
    }
    return null;
  };
  const k8s = (a: string[]): Res => {
    const nsi = a.indexOf('-n'); const ns = nsi >= 0 ? a[nsi + 1] : ''; if (nsi >= 0) a = a.filter((_, i) => i !== nsi && i !== nsi + 1);
    { const all = a.includes('-A') || a.includes('--all-namespaces'); a = a.filter((x) => x !== '-A' && x !== '--all-namespaces'); const ex = k8sExtra(a, ns, all); if (ex) return ex; }
    const [verb, ...r] = a; const P = pods.current;
    const podsTable = () => 'NAME              READY   STATUS              RESTARTS   AGE\n' + P.map((p) => `${p.name.padEnd(17)} ${p.ready ? '1/1' : '0/1'}     ${(p.ready ? 'Running' : 'ContainerCreating').padEnd(19)} 0          ${p.ready ? '12m' : '1s'}`).join('\n');
    const settle = () => setTimeout(() => { pods.current.forEach((p) => (p.ready = true)); }, 2500);
    switch (verb) {
      case undefined: case 'help': return { out: 'kubectl get pods|deploy|rs|svc|endpoints|nodes|ns|hpa|pvc|jobs|cronjobs|ds|ingress|all|events [-n NS] [-A] [--show-labels]\ndescribe pod|svc NAME | logs POD | top pods|nodes | config get-contexts|use-context\napply -f FILE | scale | delete pod | set image | rollout status|history|undo|restart deploy/web | expose | autoscale\ncreate namespace|role|rolebinding | label node | taint nodes | auth can-i VERB RES --as USER\nA broken namespace to fix: kubectl get pods -n shop', why: 'The core kubectl commands from the Kubernetes track.' };
      case 'get': {
        const what = (r[0] || '').replace(/s$/, '');
        if ((what === 'pod' || what === 'po') && ns === 'kube-system') return { out: 'NAME                             READY   STATUS    RESTARTS   AGE\ncoredns-7db6d8ff4d-2xk9p         1/1     Running   0          30d\netcd-node-1                      1/1     Running   0          30d\nkube-apiserver-node-1            1/1     Running   0          30d\nkube-proxy-8j2kd                 1/1     Running   0          30d\nkube-scheduler-node-1            1/1     Running   0          30d', why: '-n picks a namespace. kube-system holds the cluster\'s own components: DNS, API server, scheduler.' };
        if (what === 'all') return { out: podsTable().split('\n').map((l, i) => i ? 'pod/' + l : l).join('\n') + '\n\nNAME          TYPE        CLUSTER-IP   PORT(S)\nservice/web   ClusterIP   10.96.4.12   80/TCP\n\nNAME                  READY   UP-TO-DATE   AVAILABLE\ndeployment.apps/web   ' + P.filter((p) => p.ready).length + '/' + P.length + '     ' + P.length + '            ' + P.filter((p) => p.ready).length, why: 'get all shows pods, services, deployments and replicasets together (not ConfigMaps or Secrets).' };
        if (what === 'event' || what === 'ev') return { out: 'LAST SEEN   TYPE     REASON              OBJECT                 MESSAGE\n2m          Normal   ScalingReplicaSet   deployment/web         Scaled up replica set web-7d4f to ' + P.length + '\n2m          Normal   Scheduled           pod/' + P[0]?.name + '   Successfully assigned to node-2\n2m          Normal   Pulled              pod/' + P[0]?.name + '   Container image already present\n2m          Normal   Started             pod/' + P[0]?.name + '   Started container web', why: 'Events are the cluster\'s recent history: scheduling, pulls, restarts, failures. First stop when debugging.' };
        if (what === 'pod' || what === 'po') return { out: podsTable(), why: 'Each pod runs your container. The Deployment keeps the count at the desired number.' };
        if (what === 'deploy' || what === 'deployment') return { out: `NAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    ${P.filter((p) => p.ready).length}/${P.length}     ${P.length}            ${P.filter((p) => p.ready).length}           12m`, why: 'READY shows ready pods / desired pods. Change the desired number with kubectl scale.' };
        if (what === 'svc' || what === 'service') return { out: 'NAME         TYPE        CLUSTER-IP     PORT(S)   AGE\nkubernetes   ClusterIP   10.96.0.1      443/TCP   30d\nweb          ClusterIP   10.96.4.12     80/TCP    12m', why: 'The web Service gives the pods one stable address and spreads traffic across them.' };
        if (what === 'node' || what === 'no') return { out: 'NAME     STATUS   ROLES           AGE   VERSION\nnode-1   Ready    control-plane   30d   v1.31.2\nnode-2   Ready    <none>          30d   v1.31.2\nnode-3   Ready    <none>          30d   v1.31.2', why: 'Nodes are the machines in the cluster. The kubelet on each one runs your pods.' };
        return { out: `error: the server doesn't have a resource type "${r[0] ?? ''}"`, err: true, why: 'Try get pods, get deploy, get svc or get nodes.' };
      }
      case 'scale': {
        const m = r.join(' ').match(/--replicas[= ](\d+)/); if (!m) return { out: 'usage: kubectl scale deploy/web --replicas=N', err: true, why: 'Give the new number with --replicas=N.' };
        const n = Math.min(10, Math.max(0, +m[1])); while (P.length < n) P.push({ name: pname(), ready: false }); P.length = n; settle();
        return { out: 'deployment.apps/web scaled', why: `The desired count is now ${n}. New pods start as ContainerCreating, then become Running. Run get pods again in a few seconds.` };
      }
      case 'delete': {
        const name = r[1] || r[0]; const i = P.findIndex((p) => p.name === name || (r[0]?.startsWith('pod/') && p.name === r[0].slice(4)));
        if (i < 0) return { out: `Error from server (NotFound): pods "${name ?? ''}" not found`, err: true, why: 'Copy an exact name from kubectl get pods.' };
        P.splice(i, 1, { name: pname(), ready: false }); settle();
        return { out: `pod "${name}" deleted`, why: 'The ReplicaSet noticed only 2 of 3 pods and created a replacement straight away. That is self-healing. Run get pods to see the new one.' };
      }
      case 'describe': { const p = P.find((x) => x.name === r[1]) || P[0]; return { out: `Name:         ${p.name}\nNamespace:    default\nNode:         node-2/10.0.11.21\nStatus:       ${p.ready ? 'Running' : 'Pending'}\nContainers:\n  web:\n    Image:      ghcr.io/team/web:1.6\n    Ready:      ${p.ready}\nEvents:\n  Normal  Scheduled  12m  default-scheduler  Successfully assigned default/${p.name} to node-2\n  Normal  Pulled     12m  kubelet            Container image "ghcr.io/team/web:1.6" already present\n  Normal  Started    12m  kubelet            Started container web`, why: 'describe shows details and, most usefully, the Events at the bottom. Always read them when a pod misbehaves.' }; }
      case 'logs': { const p = P.find((x) => x.name === r[0]); if (!p) return { out: `error: pods "${r[0] ?? ''}" not found`, err: true, why: 'Copy a pod name from kubectl get pods.' }; return { out: '10:41:58 INFO  booting web 1.6\n10:42:01 INFO  listening on :8000\n10:42:07 INFO  GET /health 200 2ms', why: 'logs shows the container output. Add --previous to see the last crashed run.' }; }
      case 'apply': { if (!r.includes('-f')) return { out: 'usage: kubectl apply -f FILE', err: true, why: 'apply needs a manifest file with -f.' }; return { out: 'deployment.apps/web configured\nservice/web unchanged', why: 'apply sends the YAML to the API server and only changes what differs. It is declarative: describe the end state, Kubernetes gets there.' }; }
      case 'top': { if ((r[0] || '').startsWith('node')) return { out: 'NAME     CPU(cores)   CPU%   MEMORY(bytes)   MEMORY%\nnode-1   312m         15%    2104Mi          54%\nnode-2   488m         24%    2630Mi          68%\nnode-3   201m         10%    1540Mi          40%', why: 'top nodes shows live CPU and memory per machine (needs metrics-server).' }; return { out: 'NAME              CPU(cores)   MEMORY(bytes)\n' + P.map((p, i) => `${p.name.padEnd(17)} ${String(40 + i * 7) + 'm'}          ${110 + i * 9}Mi`).join('\n'), why: 'top pods shows live usage. Compare with requests and limits to size your pods.' }; }
      case 'rollout': {
        if (r[0] === 'undo') { pods.current = P.map(() => ({ name: pname(), ready: false })); settle(); return { out: 'deployment.apps/web rolled back', why: 'rollout undo returns to the previous revision with a rolling update. See history with kubectl rollout history.' }; }
        if (r[0] === 'status') return { out: P.every((p) => p.ready) ? 'deployment "web" successfully rolled out' : `Waiting for deployment "web" rollout to finish: ${P.filter((p) => p.ready).length} of ${P.length} updated replicas are available...`, why: 'rollout status waits for a deployment to finish. Handy in CI after kubectl apply.' };
        if (r[0] !== 'restart') return { out: 'usage: kubectl rollout restart deploy/web', err: true, why: 'Try rollout restart deploy/web.' };
        pods.current = P.map(() => ({ name: pname(), ready: false })); settle();
        return { out: 'deployment.apps/web restarted', why: 'A rolling restart replaces every pod one by one with no downtime. Useful after changing a ConfigMap.' };
      }
      default: return { out: `error: unknown command "${verb}" for "kubectl"`, err: true, why: 'Type kubectl help to see what is supported.' };
    }
  };

  const git = (a: string[]): Res => {
    const g = repo.current; const [sub, ...r] = a; const h = () => Math.random().toString(16).slice(2, 9);
    switch (sub) {
      case undefined: case 'help': return { out: 'git status | add FILE|. | commit -m MSG | log --oneline | diff | branch | switch [-c] NAME | merge NAME | push | pull', why: 'The everyday Git commands from the Git track.' };
      case 'status': return { out: `On branch ${g.branch}\n` + (g.staged.length ? 'Changes to be committed:\n' + g.staged.map((f) => `\tmodified:   ${f}`).join('\n') + '\n' : '') + (g.modified.length ? 'Changes not staged for commit:\n' + g.modified.map((f) => `\tmodified:   ${f}`).join('\n') : (g.staged.length ? '' : 'nothing to commit, working tree clean')), why: 'status shows staged changes (go into the next commit) and unstaged ones (still only in your files).' };
      case 'add': { const pick = r[0] === '.' ? [...g.modified] : g.modified.filter((f) => r.includes(f)); if (!pick.length) return { out: `fatal: pathspec '${r[0] ?? ''}' did not match any modified files`, err: true, why: 'Add a file listed under "not staged" in git status, or use git add . for all.' }; g.modified = g.modified.filter((f) => !pick.includes(f)); g.staged.push(...pick); return { out: '', why: `add moved ${pick.join(', ')} into the staging area. Run git status to see it.` }; }
      case 'commit': { const m = r.join(' ').match(/-m\s+["']?([^"']+)/); if (!m) return { out: 'error: use git commit -m "message"', err: true, why: 'Give a message with -m.' }; if (!g.staged.length) return { out: 'nothing to commit (use "git add")', err: true, why: 'Stage something with git add first.' }; const id = h(); (g.log[g.branch] ||= []).unshift(`${id} ${m[1]}`); const n = g.staged.length; g.staged = []; g.ahead++; return { out: `[${g.branch} ${id}] ${m[1]}\n ${n} file${n > 1 ? 's' : ''} changed`, why: 'commit saves the staged snapshot with a message and a hash. The branch pointer moves to it.' }; }
      case 'log': return { out: (g.log[g.branch] || []).join('\n'), why: 'log shows history, newest first. --oneline gives short hash + message.' };
      case 'diff': return { out: g.modified.length ? `diff --git a/${g.modified[0]} b/${g.modified[0]}\n@@ -3,1 +3,1 @@\n-timeout = 30\n+timeout = 45` : '(no unstaged changes)', why: 'diff shows unstaged line changes. git diff --staged shows what will be committed.' };
      case 'branch': return { out: g.branches.map((b) => (b === g.branch ? '* ' : '  ') + b).join('\n'), why: 'branch lists branches; * marks the current one. A branch is just a pointer to a commit.' };
      case 'switch': case 'checkout': { const create = r[0] === '-c' || r[0] === '-b'; const name = create ? r[1] : r[0]; if (!name) return { out: 'usage: git switch [-c] NAME', err: true, why: 'Give a branch name.' }; if (create) { if (g.branches.includes(name)) return { out: `fatal: a branch named '${name}' already exists`, err: true, why: 'Pick a new name or switch to the existing one.' }; g.branches.push(name); g.log[name] = [...(g.log[g.branch] || [])]; } else if (!g.branches.includes(name)) return { out: `fatal: invalid reference: ${name}`, err: true, why: 'That branch does not exist. Use -c to create it.' }; g.branch = name; return { out: `Switched to ${create ? 'a new ' : ''}branch '${name}'`, why: create ? 'switch -c creates a branch at the current commit and moves you onto it.' : 'switch moves HEAD to another branch and updates your files to match.' }; }
      case 'merge': { const b = r[0]; if (!b || !g.branches.includes(b)) return { out: `merge: ${b ?? ''} - not something we can merge`, err: true, why: 'Merge an existing branch name.' }; const theirs = (g.log[b] || []).filter((c) => !(g.log[g.branch] || []).includes(c)); if (!theirs.length) return { out: 'Already up to date.', why: 'Nothing new on that branch. Make a commit there first.' }; g.log[g.branch] = [...theirs, ...(g.log[g.branch] || [])]; return { out: `Updating ${h()}..${h()}\nFast-forward`, why: 'main had no new commits of its own, so Git just moved the pointer forward: a fast-forward merge.' }; }
      case 'push': { const n = g.ahead; g.ahead = 0; return { out: n ? `To github.com:team/shop.git\n   7b3d0a1..${h()}  ${g.branch} -> ${g.branch}` : 'Everything up-to-date', why: 'push uploads your new commits to the remote. In a team you push a branch and open a pull request.' }; }
      case 'pull': return { out: 'Already up to date.', why: 'pull = fetch + merge. Use git pull --rebase to keep history linear on your own branch.' };
      default: return { out: `git: '${sub}' is not a git command in this playground.`, err: true, why: 'Type git help to see what is supported.' };
    }
  };

  const terraform = (a: string[]): Res => {
    const t = tf.current; const [sub] = a;
    const planOut = '  # aws_vpc.main will be created\n  + resource "aws_vpc" "main" {\n      + cidr_block = "10.0.0.0/16"\n    }\n  # aws_s3_bucket.logs will be created\n  + resource "aws_s3_bucket" "logs" {\n      + bucket = "shop-logs-prod"\n    }\n\nPlan: 2 to add, 0 to change, 0 to destroy.';
    const need = { out: 'Error: Inconsistent dependency lock file\n  Run "terraform init" to install providers.', err: true, why: 'Run terraform init first: it downloads the AWS provider.' };
    switch (sub) {
      case undefined: case 'help': return { out: 'terraform init | fmt | validate | plan | apply | state list | output | destroy', why: 'The core Terraform workflow from the Terraform track.' };
      case 'init': t.init = true; return { out: 'Initializing the backend...\nInitializing provider plugins...\n- Installing hashicorp/aws v5.80.0...\n\nTerraform has been successfully initialized!', why: 'init downloads providers, writes the lock file and sets up the state backend. Run it once per checkout.' };
      case 'fmt': return { out: 'main.tf', why: 'fmt rewrites files to the standard style and lists the ones it changed. Run fmt -check in CI.' };
      case 'validate': return t.init ? { out: 'Success! The configuration is valid.', why: 'validate checks syntax and references without touching the cloud.' } : need;
      case 'plan': if (!t.init) return need; return t.applied ? { out: 'No changes. Your infrastructure matches the configuration.', why: 'Code, state and the real cloud all agree, so there is nothing to do.' } : { out: planOut, why: 'plan compares code, state and reality, then shows what it would do. + create, ~ update, - destroy. Nothing has changed yet.' };
      case 'apply': if (!t.init) return need; if (t.applied) return { out: 'No changes. Your infrastructure matches the configuration.\n\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.', why: 'Already applied, so nothing to do.' }; t.applied = true; return { out: planOut + '\n\naws_vpc.main: Creating...\naws_s3_bucket.logs: Creating...\naws_s3_bucket.logs: Creation complete after 2s [id=shop-logs-prod]\naws_vpc.main: Creation complete after 3s [id=vpc-0a1b2c3d]\n\nApply complete! Resources: 2 added, 0 changed, 0 destroyed.\n\nOutputs:\nvpc_id = "vpc-0a1b2c3d"', why: 'apply runs the plan against the cloud APIs and records every new resource ID in the state file. (On a real run it asks you to type yes first.)' };
      case 'state': return t.applied ? { out: 'aws_s3_bucket.logs\naws_vpc.main', why: 'state list shows every resource Terraform manages. state show NAME prints its details.' } : { out: '(no resources in state)', why: 'Nothing has been applied yet, so state is empty.' };
      case 'output': return t.applied ? { out: 'vpc_id = "vpc-0a1b2c3d"', why: 'output prints values the code exposes, for people or other Terraform code.' } : { out: 'Warning: No outputs found', why: 'Outputs appear after apply.' };
      case 'destroy': if (!t.applied) return { out: 'No changes. No objects need to be destroyed.', why: 'Nothing exists yet.' }; t.applied = false; return { out: '  - aws_s3_bucket.logs\n  - aws_vpc.main\nPlan: 0 to add, 0 to change, 2 to destroy.\n\nDestroy complete! Resources: 2 destroyed.', why: 'destroy deletes everything in state. Real Terraform asks for confirmation; never run it against production by accident.' };
      default: return { out: `Terraform has no command named "${sub}".`, err: true, why: 'Type terraform help to see what is supported.' };
    }
  };

  const run = (raw: string, silent = false) => {
    const cmd = raw.trim(); if (!cmd) return;
    if (!silent) { setHist((h) => [...h, cmd]); setHi(-1); }
    if (cmd === 'clear') { setLines((L) => ({ ...L, [mode]: [] })); setWhy('clear wipes the screen. Ctrl+L does the same in a real terminal.'); return; }
    let res: Res = { out: '', why: '' };
    const finish = (r: Res) => { if (silent) return; setLines((L) => ({ ...L, [mode]: [...L[mode], { t: 'in', s: cmd }, ...(r.out ? [{ t: r.err ? 'err' : 'out', s: r.out } as Line] : [])] })); setWhy(r.why); };
    if (mode === 'linux' && lx.sys.vi) { finish(lx.viInput(raw)); return; }
    const gitMode = mode === 'git';
    const tok0 = (c: string) => (c.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => x.replace(/^(["'])(.*)\1$/, '$2'));
    const tok = (c: string) => mode === 'linux' ? lx.expand(tok0(c)) : tok0(c);
    let line = mode === 'linux' ? cmd.replace(/'[^']*'|\$\{?\w+\}?/g, (m0) => (m0.startsWith("'") ? m0 : lx.expandVars(m0))) : cmd;
    if (mode === 'linux') { const al = line.match(/^(\w+)(.*)$/); if (al && lx.sys.aliases[al[1]]) line = lx.sys.aliases[al[1]] + al[2]; }
    let redir: { app: boolean; file: string } | null = null;
    if (mode === 'linux') { const rm = line.match(/^(.*?)\s*(>>?)\s*([^\s'"|]+)\s*$/); if (rm && !/^\s*$/.test(rm[1]) && ((rm[1].match(/'/g) || []).length % 2 === 0) && ((rm[1].match(/"/g) || []).length % 2 === 0)) { redir = { app: rm[2] === '>>', file: rm[3] }; line = rm[1]; } }
    const segs = line.split('|').map((x) => x.trim()).filter(Boolean);
    if (redir && (line.trim() === 'cat')) {
      const prev = lx.file(redir.file) ?? ''; lx.write(redir.file, redir.app ? prev : '');
      finish({ out: '', why: `On a real server, "cat ${redir.app ? '>>' : '>'} ${redir.file}" waits for you to type lines, then Ctrl+D saves them ${redir.app ? 'at the END of the file (>> appends)' : 'into the file, REPLACING anything that was there (> overwrites)'}. Here it ${redir.app ? 'left' : 'created/emptied'} ${redir.file}. Try: echo "hello" ${redir.app ? '>>' : '>'} ${redir.file}` }); return;
    }
    if (gitMode) {
      res = gitSim.current.exec(cmd);
    } else if (mode === 'ansible') {
      res = ansRef.current!.exec(cmd);
    } else if (segs.length > 1 && /^docker\s+login\b/.test(segs[segs.length - 1])) {
      res = docker(tok(segs[segs.length - 1]).slice(1));
    } else if (segs.length > 1) {
      let data: string | undefined; const whys: string[] = [];
      for (const sg of segs) { const [h2, ...r2] = tok(sg); res = linux(h2, r2, data); if (res.err) break; data = res.out; whys.push(h2); }
      if (!res.err) res = { out: res.out, why: `A pipe (|) sends the output of each command into the next: ${whys.join(' → ')}. Small tools, chained.` };
    } else {
      const [head, ...rest] = tok(line);
      if (mode === 'ci' && CI_CMDS.includes(head)) res = ci(world.current, head, rest);
      else if (head === 'aws') res = aws(world.current, rest);
      else if (NET_CMDS.includes(head) && mode !== 'linux') res = net(head, rest);
      else if (OBS_CMDS.includes(head)) res = obs(head, cmd.slice(head.length).trim());
      else if (head === 'docker') res = docker(rest);
      else if (head === 'kubectl' || head === 'k') res = k8s(rest);
      else if (head === 'git') res = git(rest);
      else if (head === 'terraform' || head === 'tf') res = terraform(rest);
      else if (head === 'help' && mode !== 'linux') res = ({ docker: () => docker(['help']), k8s: () => k8s(['help']), git: () => git(['help']), tf: () => terraform(['help']), net: () => NET_HELP, ci: () => CI_HELP, aws: () => AWS_HELP, obs: () => OBS_HELP } as Record<string, () => Res>)[mode]();
      else res = linux(head, rest);
    }
    if (redir && !res.err) {
      const target = abs(redir.file);
      if (/^\/(etc|usr|root)\//.test(target) && !lx.sys.root) res = { out: `bash: ${redir.file}: Permission denied`, err: true, why: 'The shell opens the file BEFORE the command runs, so sudo echo ... > /etc/file still fails. Become root first (sudo -i), or use: echo "text" | sudo tee -a /etc/file' };
      else { const prev = lx.file(redir.file) ?? ''; lx.write(redir.file, (redir.app ? prev : '') + (res.out ? res.out.replace(/\n?$/, '\n') : '')); res = { out: '', why: `${redir.app ? '>> APPENDED the output to the end of' : '> wrote the output into'} ${redir.file}${redir.app ? '' : ', REPLACING whatever was in it'}. Nothing printed on screen because the output went into the file instead. ${redir.app ? '' : 'Use >> to add to a file without wiping it.'}`.trim() }; }
    }
    finish(res);
    if (silent) return;
    if (lab && step < lab.steps.length && (!res.err || lab.steps[step].allowErr) && lab.steps[step].match.test(cmd)) {
      const n = step + 1; setStep(n); setShowHint(false);
      if (n >= lab.steps.length) { try { const d = JSON.parse(localStorage.getItem('opslab-labs') || '{}'); d[lab.id] = 1; localStorage.setItem('opslab-labs', JSON.stringify(d)); } catch {} }
    }
  };

  const m = MODES.find((x) => x.id === mode)!;
  runRef.current = run;
  const prompt = mode === 'git' ? gitSim.current.prompt() + ' $' : mode === 'linux' ? (lx.sys.vi ? (lx.sys.vi.mode === 'insert' ? '-- INSERT --' : 'vi:') : `${lx.sys.root ? 'root' : lx.sys.user}@${lx.sys.remote || lx.sys.host}:${cwd.current.replace(lx.sys.root ? '/root' : `/home/${lx.sys.user}`, '~')}${lx.sys.root ? '#' : '$'}`) : `${m.prompt}:~$`;
  const fill = (c: string) => {
    if (c.includes('<')) { const p = pods.current[0]?.name ?? ''; c = c.replace('<name>', p).replace('<pod>', p); }
    run(c); inRef.current?.focus();
  };

  return (
    <>
      <Header active={lab ? 'labs' : 'playground'} />
      <div className="pg">
        <div className="pg-head">
          <div>
            {lab && <button className="btn" style={{ marginBottom: 10 }} onClick={onExit}>← All labs</button>}
            <h1>{lab ? lab.title : 'Playground'}</h1>
            <p>{lab ? lab.story : 'Practise real commands in a safe, pretend terminal. Nothing you type touches a real machine.'}</p>
          </div>
          {!lab && <div className="tabs pg-tabs" role="tablist">
            {MODES.map((x) => <button key={x.id} role="tab" aria-selected={mode === x.id} className={mode === x.id ? 'on' : ''} onClick={() => setMode(x.id)}>{x.label}</button>)}
          </div>}
        </div>
        <div className="pg-grid">
          <section className="term" onClick={() => inRef.current?.focus()}>
            <div className="term-bar"><i /><i /><i /><span>{m.label.toLowerCase()} — pretend terminal</span></div>
            <div className="term-body">
              {lines[mode].map((l, i) => (
                <div key={i} className={`tl ${l.t}`}>{l.t === 'in' ? <><span className="pr">{prompt}</span> {l.s}</> : l.s}</div>
              ))}
              <form onSubmit={(e) => { e.preventDefault(); run(input); setInput(''); }} className="tl in">
                <span className="pr">{prompt}</span>
                <input ref={inRef} id="pg-input" aria-label="Command" value={input} autoComplete="off" autoCapitalize="off" spellCheck={false} autoFocus
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); const n = hi < 0 ? hist.length - 1 : Math.max(0, hi - 1); setHi(n); setInput(hist[n]); }
                    if (e.key === 'ArrowDown' && hi >= 0) { e.preventDefault(); const n = hi + 1; if (n >= hist.length) { setHi(-1); setInput(''); } else { setHi(n); setInput(hist[n]); } }
                    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); run('clear'); }
                  }} />
              </form>
              <div ref={endRef} />
            </div>
          </section>
          <aside className="panel pg-side">
            {lab && (
              <div className="lab-steps">
                <div className="prog"><i style={{ width: `${(Math.min(step, lab.steps.length) / lab.steps.length) * 100}%` }} /></div>
                {lab.steps.map((st, k) => (
                  <div key={k} className={`lstep ${k < step ? 'done' : k === step ? 'now' : ''}`}>
                    <i>{k < step ? '✓' : k + 1}</i>
                    <div><b>{st.task}</b>{k === step && (showHint ? <code>{st.hint}</code> : <button className="hintbtn" onClick={() => setShowHint(true)}>Show hint</button>)}</div>
                  </div>
                ))}
                {labDone && <div className="key" style={{ borderLeftColor: '#12a150' }}><b className="t" style={{ color: '#12a150' }}>LAB COMPLETE</b>Nice work. Every step passed. Pick another lab or keep experimenting here.</div>}
              </div>
            )}
            <div className="key"><b className="t">WHAT JUST HAPPENED</b>{why}</div>
            {!lab && <><b className="sg" style={{ fontSize: 13, color: 'var(--mute)' }}>Try these</b>
            <div className="tries">
              {m.tries.map(([c, d]) => <button key={c} onClick={() => fill(c)}><code>{c}</code><small>{d}</small></button>)}
            </div></>}
            <button className="btn" style={{ marginTop: 12, width: '100%' }} onClick={() => { fs.current = initFS(); cwd.current = '/home/ops'; ctrs.current = []; pods.current = [0, 1, 2].map(() => ({ name: pname(), ready: true })); repo.current = { branch: 'main', branches: ['main'], staged: [], modified: ['app.py', 'README.md'], log: { main: ['7b3d0a1 Add cart', 'c1e2f90 Initial commit'] }, ahead: 0 }; tf.current = { init: false, applied: false }; world.current = newWorld(); lxRef.current = mkLx(); gitSim.current = makeGit(); setLines(EMPTY()); setStep(0); setShowHint(false); setWhy('Everything was reset to the starting state.'); }}>{lab ? 'Restart lab' : 'Reset playground'}</button>
          </aside>
        </div>
      </div>
    </>
  );
}
