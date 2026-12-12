'use client';
import { useEffect, useRef, useState } from 'react';
import Header from './Header';

type Mode = 'linux' | 'docker' | 'k8s';
type Line = { t: 'in' | 'out' | 'err' | 'note'; s: string };
type Res = { out: string; err?: boolean; why: string };

// ---------- a tiny pretend world ----------
type FS = Record<string, string | null>; // path -> file content, null = directory
const initFS = (): FS => ({
  '/': null, '/home': null, '/home/ops': null, '/home/ops/app': null, '/etc': null, '/var': null, '/var/log': null,
  '/home/ops/notes.txt': 'Remember: set -euo pipefail\n',
  '/home/ops/app/app.py': 'print("hello from the ops lab")\n',
  '/home/ops/app/Dockerfile': 'FROM python:3.12-slim\nCOPY app.py .\nCMD ["python","app.py"]\n',
  '/etc/hostname': 'opslab\n',
  '/var/log/app.log': '10:41 INFO started\n10:42 ERROR db timeout\n10:42 INFO retry ok\n',
});
type Ctr = { id: string; name: string; image: string; status: 'Up' | 'Exited'; ports: string };
type Pod = { name: string; ready: boolean };
const rid = () => Math.random().toString(16).slice(2, 14);
const pname = () => 'web-7d4f-' + Math.random().toString(36).slice(2, 7);

const MODES: { id: Mode; label: string; prompt: string; hint: string; tries: [string, string][] }[] = [
  { id: 'linux', label: 'Linux', prompt: 'ops@opslab', hint: 'A Linux shell with a small pretend filesystem.', tries: [
    ['pwd', 'where am I?'], ['ls -l', 'list files with details'], ['cat notes.txt', 'print a file'], ['cd app', 'move into a folder'],
    ['cat /var/log/app.log', 'read a log'], ['grep ERROR /var/log/app.log', 'search a file'], ['mkdir scripts', 'make a folder'], ['ps', 'running processes'], ['df -h', 'disk space'], ['free -h', 'memory'] ] },
  { id: 'docker', label: 'Docker', prompt: 'ops@opslab', hint: 'Run and manage pretend containers.', tries: [
    ['docker images', 'images on this machine'], ['docker run -d --name web -p 8080:80 nginx', 'start a container'], ['docker ps', 'running containers'],
    ['docker logs web', 'see its output'], ['docker stop web', 'stop it'], ['docker ps -a', 'include stopped ones'], ['docker rm web', 'remove it'] ] },
  { id: 'k8s', label: 'kubectl', prompt: 'ops@opslab', hint: 'A pretend Kubernetes cluster running a 3-replica Deployment.', tries: [
    ['kubectl get nodes', 'cluster machines'], ['kubectl get pods', 'running pods'], ['kubectl get deploy', 'deployments'], ['kubectl scale deploy/web --replicas=5', 'add pods'],
    ['kubectl delete pod <name>', 'watch it self-heal'], ['kubectl get svc', 'services'], ['kubectl logs <pod>', 'pod output'], ['kubectl rollout restart deploy/web', 'replace every pod'] ] },
];

export default function Playground() {
  const [mode, setMode] = useState<Mode>('linux');
  const [lines, setLines] = useState<Record<Mode, Line[]>>({ linux: [], docker: [], k8s: [] });
  const [why, setWhy] = useState('Type a command, or click one on the right. Try "help".');
  const [input, setInput] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const fs = useRef<FS>(initFS());
  const cwd = useRef('/home/ops');
  const images = useRef(['nginx:latest', 'python:3.12-slim', 'redis:7']);
  const ctrs = useRef<Ctr[]>([]);
  const pods = useRef<Pod[]>([0, 1, 2].map(() => ({ name: pname(), ready: true })));
  const endRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLInputElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [lines, mode]);
  useEffect(() => {
    const m = MODES.find((x) => x.id === mode)!;
    if (!lines[mode].length) setLines((L) => ({ ...L, [mode]: [{ t: 'note', s: `${m.hint} Type "help" for commands.` }] }));
  }, [mode, lines]);

  const abs = (p: string) => {
    if (!p || p === '~') return '/home/ops';
    const base = p.startsWith('/') ? [] : cwd.current.split('/').filter(Boolean);
    for (const part of p.replace(/^~\//, '/home/ops/').split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') base.pop(); else base.push(part);
    }
    return '/' + base.join('/');
  };
  const kids = (dir: string) => Object.keys(fs.current).filter((k) => k !== dir && k.startsWith(dir === '/' ? '/' : dir + '/') && !k.slice(dir === '/' ? 1 : dir.length + 1).includes('/'));

  const linux = (cmd: string, a: string[]): Res => {
    const f = fs.current;
    switch (cmd) {
      case 'help': return { out: 'pwd  ls [-l]  cd DIR  cat FILE  echo TEXT  grep WORD FILE  mkdir DIR  touch FILE  rm FILE\nwhoami  id  hostname  uname -a  ps  df -h  free -h  uptime  history  clear', why: 'These are the everyday commands from the Linux track.' };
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
        if (!a[0]) return { out: 'cat: missing file', err: true, why: 'cat needs a file name.' };
        const t = abs(a[0]); const c = f[t];
        if (c === undefined) return { out: `cat: ${a[0]}: No such file`, err: true, why: 'That file does not exist here. Check the name with ls.' };
        if (c === null) return { out: `cat: ${a[0]}: Is a directory`, err: true, why: 'cat prints files, not folders. Use ls for folders.' };
        return { out: c.trimEnd(), why: 'cat prints a whole file. For long files use less, or tail -f to follow a log.' };
      }
      case 'grep': {
        const [w, file] = a; const c = file ? f[abs(file)] : undefined;
        if (!w || typeof c !== 'string') return { out: 'usage: grep WORD FILE', err: true, why: 'grep needs a word and a file that exists.' };
        const hit = c.split('\n').filter((l) => l.includes(w));
        return { out: hit.join('\n') || '(no matches)', why: 'grep prints only the lines containing the word. Combine with pipes: cat log | grep ERROR | wc -l.' };
      }
      case 'echo': return { out: a.join(' ').replace(/^["']|["']$/g, ''), why: 'echo prints text. In scripts it is used for messages and to write files with > redirect.' };
      case 'mkdir': case 'touch': {
        if (!a[0]) return { out: `${cmd}: missing name`, err: true, why: `${cmd} needs a name.` };
        const t = abs(a[0]); if (t in f) return { out: `${cmd}: ${a[0]}: already exists`, err: true, why: 'Something with that name is already there.' };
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

  const docker = (a: string[]): Res => {
    const [sub, ...r] = a; const C = ctrs.current;
    const find = (n?: string) => C.find((c) => c.name === n || c.id.startsWith(n || '#'));
    switch (sub) {
      case undefined: case 'help': return { out: 'docker images | pull IMG | run [-d] [--name N] [-p H:C] IMG | ps [-a] | logs N | stop N | start N | rm N', why: 'The core Docker commands from the Docker track.' };
      case 'images': return { out: 'REPOSITORY   TAG         IMAGE ID       SIZE\n' + images.current.map((i) => { const [r1, t] = i.split(':'); return `${r1.padEnd(12)} ${t.padEnd(11)} ${rid().slice(0, 12)}   ${r1 === 'nginx' ? '188MB' : r1 === 'redis' ? '117MB' : '130MB'}`; }).join('\n'), why: 'Images are read-only templates stored locally. Containers are started from them.' };
      case 'pull': { const img = r[0]?.includes(':') ? r[0] : `${r[0]}:latest`; if (!r[0]) return { out: 'usage: docker pull IMAGE', err: true, why: 'Name an image, like redis:7.' }; if (!images.current.includes(img)) images.current.push(img); return { out: `${img.split(':')[1]}: Pulling from library/${img.split(':')[0]}\nStatus: Downloaded newer image for ${img}`, why: 'pull downloads an image\'s layers from a registry (Docker Hub by default).' }; }
      case 'run': {
        let name = '', ports = '', img = ''; for (let i = 0; i < r.length; i++) { if (r[i] === '--name') name = r[++i]; else if (r[i] === '-p') ports = r[++i]; else if (!r[i].startsWith('-')) { img = r[i]; break; } }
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
      default: return { out: `docker: '${sub}' is not a docker command in this playground.`, err: true, why: 'Type docker help to see what is supported.' };
    }
  };

  const k8s = (a: string[]): Res => {
    const [verb, ...r] = a; const P = pods.current;
    const podsTable = () => 'NAME              READY   STATUS              RESTARTS   AGE\n' + P.map((p) => `${p.name.padEnd(17)} ${p.ready ? '1/1' : '0/1'}     ${(p.ready ? 'Running' : 'ContainerCreating').padEnd(19)} 0          ${p.ready ? '12m' : '1s'}`).join('\n');
    const settle = () => setTimeout(() => { pods.current.forEach((p) => (p.ready = true)); }, 2500);
    switch (verb) {
      case undefined: case 'help': return { out: 'kubectl get pods|deploy|svc|nodes | describe pod NAME | logs POD | scale deploy/web --replicas=N | delete pod NAME | rollout restart deploy/web', why: 'The core kubectl commands from the Kubernetes track.' };
      case 'get': {
        const what = (r[0] || '').replace(/s$/, '');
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
      case 'rollout': {
        if (r[0] !== 'restart') return { out: 'usage: kubectl rollout restart deploy/web', err: true, why: 'Try rollout restart deploy/web.' };
        pods.current = P.map(() => ({ name: pname(), ready: false })); settle();
        return { out: 'deployment.apps/web restarted', why: 'A rolling restart replaces every pod one by one with no downtime. Useful after changing a ConfigMap.' };
      }
      default: return { out: `error: unknown command "${verb}" for "kubectl"`, err: true, why: 'Type kubectl help to see what is supported.' };
    }
  };

  const run = (raw: string) => {
    const cmd = raw.trim(); if (!cmd) return;
    setHist((h) => [...h, cmd]); setHi(-1);
    if (cmd === 'clear') { setLines((L) => ({ ...L, [mode]: [] })); setWhy('clear wipes the screen. Ctrl+L does the same in a real terminal.'); return; }
    const parts = cmd.match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const [head, ...rest] = parts;
    let res: Res;
    if (head === 'docker') res = docker(rest);
    else if (head === 'kubectl' || head === 'k') res = k8s(rest);
    else if (head === 'help' && mode !== 'linux') res = mode === 'docker' ? docker(['help']) : k8s(['help']);
    else res = linux(head, rest);
    setLines((L) => ({ ...L, [mode]: [...L[mode], { t: 'in', s: cmd }, ...(res.out ? [{ t: res.err ? 'err' : 'out', s: res.out } as Line] : [])] }));
    setWhy(res.why);
  };

  const m = MODES.find((x) => x.id === mode)!;
  const prompt = `${m.prompt}:${mode === 'linux' ? cwd.current.replace('/home/ops', '~') : '~'}$`;
  const fill = (c: string) => {
    if (c.includes('<')) { const p = pods.current[0]?.name ?? ''; c = c.replace('<name>', p).replace('<pod>', p); }
    run(c); inRef.current?.focus();
  };

  return (
    <>
      <Header active="playground" />
      <div className="pg">
        <div className="pg-head">
          <div>
            <h1>Playground</h1>
            <p>Practise real commands in a safe, pretend terminal. Nothing you type touches a real machine.</p>
          </div>
          <div className="tabs pg-tabs" role="tablist">
            {MODES.map((x) => <button key={x.id} role="tab" aria-selected={mode === x.id} className={mode === x.id ? 'on' : ''} onClick={() => setMode(x.id)}>{x.label}</button>)}
          </div>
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
            <div className="key"><b className="t">WHAT JUST HAPPENED</b>{why}</div>
            <b className="sg" style={{ fontSize: 13, color: 'var(--mute)' }}>Try these</b>
            <div className="tries">
              {m.tries.map(([c, d]) => <button key={c} onClick={() => fill(c)}><code>{c}</code><small>{d}</small></button>)}
            </div>
            <button className="btn" style={{ marginTop: 12, width: '100%' }} onClick={() => { fs.current = initFS(); cwd.current = '/home/ops'; ctrs.current = []; pods.current = [0, 1, 2].map(() => ({ name: pname(), ready: true })); setLines({ linux: [], docker: [], k8s: [] }); setWhy('Everything was reset to the starting state.'); }}>Reset playground</button>
          </aside>
        </div>
      </div>
    </>
  );
}
