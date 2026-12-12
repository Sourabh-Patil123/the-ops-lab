'use client';
import { useEffect, useState } from 'react';
import Header from './Header';
import { TRACKS } from '@/content/curriculum';

type Q = { q: string; opts: string[]; a: number; why: string };
// Question banks per track. Only Linux is written so far; add more tracks the same way.
const BANK: Record<string, Q[]> = {
  linux: [
    { q: 'What is the only way a normal program can ask the kernel to read a file?', opts: ['Writing to the CPU directly', 'A system call', 'Editing /proc', 'Asking systemd'], a: 1, why: 'Programs in user space use system calls like open() and read(); they never touch hardware directly.' },
    { q: 'Which process is always PID 1 on a modern Linux server?', opts: ['bash', 'sshd', 'systemd', 'init.d'], a: 2, why: 'The kernel starts systemd first, and it starts every other service.' },
    { q: 'What does chmod 750 deploy.sh give the group?', opts: ['Read, write, execute', 'Read and execute', 'Read only', 'No access'], a: 1, why: '7 = rwx for the owner, 5 = r-x for the group, 0 = nothing for others.' },
    { q: 'You want a service to start now AND at every boot. Which command?', opts: ['systemctl start app', 'systemctl enable app', 'systemctl enable --now app', 'systemctl restart app'], a: 2, why: 'start = now, enable = at boot, enable --now does both.' },
    { q: 'What does fork() followed by exec() do?', opts: ['Copies a process, then the copy becomes a new program', 'Kills a process and restarts it', 'Moves a process to another CPU', 'Creates a thread'], a: 0, why: 'fork copies the parent; exec replaces the copy with the new program. That is how every command starts.' },
    { q: 'Which line should be near the top of every Bash script?', opts: ['set -x', 'set -euo pipefail', 'exit 0', 'trap EXIT'], a: 1, why: 'It stops on errors, on unset variables and on failures inside pipes.' },
    { q: 'A 4-core server shows load average 4.0. What does it mean?', opts: ['Badly overloaded', 'Every core busy, nothing waiting', 'The server is idle', 'Only one core works'], a: 1, why: 'Divide load by cores: 4.0 / 4 = 1.0 per core, full but not queuing.' },
    { q: 'df says the disk is 100% full but du finds no big files. Most likely cause?', opts: ['A broken disk', 'A deleted file still held open by a process', 'Too many folders', 'Swap is full'], a: 1, why: 'Space is freed only when the last open handle closes. Find it with lsof +L1.' },
    { q: 'What is the safest way to log in to servers?', opts: ['Root with a password', 'A shared password in a wiki', 'SSH keys, with password login disabled', 'Telnet'], a: 2, why: 'Keys cannot be guessed; disabling passwords stops brute-force bots.' },
    { q: 'An app should run as which user?', opts: ['root, so nothing fails', 'Your own login user', 'Its own limited service user', 'nobody, always'], a: 2, why: 'Least privilege: a hacked app should only reach its own files.' },
  ],
  docker: [
    { q: 'What is the main difference between a container and a virtual machine?', opts: ['Containers have their own kernel', 'Containers share the host kernel', 'VMs start faster', 'There is no difference'], a: 1, why: 'A container is an isolated process on the host kernel; a VM runs a whole guest OS.' },
    { q: 'Which Linux features isolate and limit a container?', opts: ['cron and systemd', 'namespaces and cgroups', 'iptables and sudo', 'swap and tmpfs'], a: 1, why: 'Namespaces control what it can see; cgroups control how much it can use.' },
    { q: 'Why copy requirements.txt before the rest of the code in a Dockerfile?', opts: ['It is required syntax', 'So the dependency layer stays cached when code changes', 'To make the image smaller', 'To run tests'], a: 1, why: 'Layers after a change are rebuilt; put what changes least first.' },
    { q: 'docker run -p 8080:80 nginx means:', opts: ['Container 8080 → host 80', 'Host 8080 → container 80', 'Both ports are 8080', 'Only port 80 is used'], a: 1, why: 'The format is HOST:CONTAINER.' },
    { q: 'Where should a database container keep its data?', opts: ['Inside the container layer', 'In a named volume', 'In /tmp', 'In the image'], a: 1, why: 'Named volumes outlive containers; the container layer is deleted with it.' },
    { q: 'In Compose, how does the web service reach the database?', opts: ['By its IP address', 'By the service name, e.g. db:5432', 'Only through localhost', 'Through the host network'], a: 1, why: 'Compose networks have built-in DNS by service name.' },
    { q: 'What does a multi-stage build achieve?', opts: ['Faster networking', 'A final image without compilers and source', 'Running two apps at once', 'Automatic scaling'], a: 1, why: 'Build in one stage, copy only the result into a tiny final stage.' },
    { q: 'Why add a USER line to a Dockerfile?', opts: ['To speed up builds', 'So the app does not run as root', 'To set the hostname', 'It is required by Docker Hub'], a: 1, why: 'Running as a non-root user limits the damage if the app is hacked.' },
    { q: 'A container exits immediately. What do you check first?', opts: ['docker logs', 'docker network ls', 'docker images', 'docker volume ls'], a: 0, why: 'docker ps -a for the exit code and docker logs for what it printed.' },
    { q: 'Why does docker stop sometimes take 10 seconds?', opts: ['The image is large', 'The app never receives SIGTERM, so it is killed after the timeout', 'The network is slow', 'Volumes are being saved'], a: 1, why: 'Shell-form CMD makes sh PID 1, which does not forward signals. Use exec form or --init.' },
  ],
  kubernetes: [
    { q: 'Which component stores the cluster\'s desired state?', opts: ['kubelet', 'etcd', 'kube-proxy', 'the scheduler'], a: 1, why: 'The API server saves every object in etcd.' },
    { q: 'What keeps exactly N copies of a pod running?', opts: ['A Service', 'A ReplicaSet (managed by a Deployment)', 'A ConfigMap', 'An Ingress'], a: 1, why: 'You edit the Deployment; it manages ReplicaSets, which keep the pod count.' },
    { q: 'A pod is Pending. What is the most common reason?', opts: ['The image is wrong', 'No node has enough requested CPU or memory', 'The app crashed', 'The Service is missing'], a: 1, why: 'Pending means not scheduled; read FailedScheduling in describe.' },
    { q: 'CrashLoopBackOff means:', opts: ['The image cannot be pulled', 'The container starts and keeps exiting', 'The node is down', 'The pod is waiting for a volume'], a: 1, why: 'The app itself is failing; check kubectl logs --previous.' },
    { q: 'What does a readiness probe control?', opts: ['Whether the pod is restarted', 'Whether the pod receives traffic', 'How much CPU it gets', 'Which node it runs on'], a: 1, why: 'Readiness gates traffic; liveness triggers restarts.' },
    { q: 'A Service has no endpoints. The likely cause?', opts: ['Too many replicas', 'Its selector does not match the pod labels', 'The cluster is full', 'TLS is missing'], a: 1, why: 'Endpoints come from pods whose labels match the selector and are ready.' },
    { q: 'Going over a memory limit causes:', opts: ['Throttling', 'OOMKilled (exit 137)', 'A warning only', 'The pod moves node'], a: 1, why: 'CPU over limit is throttled; memory over limit is killed.' },
    { q: 'Is a Secret encrypted by default?', opts: ['Yes, always', 'No, values are only base64-encoded', 'Only in production', 'Only on AWS'], a: 1, why: 'base64 is encoding, not encryption. Enable encryption at rest and RBAC.' },
    { q: 'How do you return to the previous version after a bad release?', opts: ['kubectl delete deploy', 'kubectl rollout undo deploy/web', 'kubectl scale --replicas=0', 'Reboot the nodes'], a: 1, why: 'rollout undo scales the previous ReplicaSet back up with a rolling update.' },
    { q: 'Which workload runs one pod on every node?', opts: ['Deployment', 'StatefulSet', 'DaemonSet', 'Job'], a: 2, why: 'DaemonSets suit log collectors and monitoring agents.' },
  ],
};
const PASS = 0.7;

export default function Certification() {
  const [track, setTrack] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [view, setView] = useState(false);
  const [earned, setEarned] = useState<Record<string, { name: string; score: number; date: string }>>({});
  useEffect(() => { try { setEarned(JSON.parse(localStorage.getItem('opslab-certs') || '{}')); } catch {} }, []);

  const qs = track ? BANK[track] : [];
  const done = track && picks.length === qs.length;
  const score = picks.filter((p, k) => p === qs[k]?.a).length;
  const cert0 = track ? earned[track] : undefined;
  const result = done || (view && !!cert0);
  const passed = done ? score / qs.length >= PASS : !!cert0;
  const t = TRACKS.find((x) => x.id === track);
  const save = () => {
    if (!track || !name.trim()) return;
    const n = { ...earned, [track]: { name: name.trim(), score: Math.round((score / qs.length) * 100), date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) } };
    setEarned(n); try { localStorage.setItem('opslab-certs', JSON.stringify(n)); } catch {}
  };
  const start = (id: string) => { setTrack(id); setI(0); setPicks([]); setView(false); };
  const cert = track ? earned[track] : undefined;

  return (
    <>
      <Header active="certification" />
      <div className="pg">
        {!track ? (
          <>
            <div className="pg-head"><div><h1>Certification</h1><p>Pass a 10-question exam at {PASS * 100}% or more to earn a certificate for a track. Your certificates are saved in this browser.</p></div></div>
            <div className="cert-grid">
              {TRACKS.map((x, k) => {
                const ready = !!BANK[x.id]; const got = earned[x.id];
                return (
                  <div key={x.id} className="tcard" style={{ ['--tc' as string]: x.color }}>
                    <small style={{ color: x.color, fontWeight: 600 }}>Track {k + 1}</small>
                    <h3>{x.name}</h3>
                    <p>{ready ? (got ? `Certified · ${got.score}%` : '10 questions · about 5 minutes') : 'Exam coming soon'}</p>
                    <button className={ready ? 'btn pri' : 'btn'} disabled={!ready} onClick={() => { start(x.id); if (got) setView(true); }}>{got ? 'View certificate' : ready ? 'Start exam' : 'Soon'}</button>
                  </div>
                );
              })}
            </div>
          </>
        ) : !result ? (
          <div className="quiz panel">
            <div className="crumbs"><button className="btn" onClick={() => setTrack(null)}>← All exams</button><span className="sp" /><span className="chip">{t?.name} exam</span><span className="chip g">Question {i + 1} of {qs.length}</span></div>
            <div className="prog" style={{ marginTop: 14 }}><i style={{ width: `${(i / qs.length) * 100}%` }} /></div>
            <h2>{qs[i].q}</h2>
            <div className="opts">
              {qs[i].opts.map((o, k) => {
                const chosen = picks[i] !== undefined; const cls = !chosen ? '' : k === qs[i].a ? 'right' : k === picks[i] ? 'wrong' : '';
                return <button key={k} className={`opt ${cls}`} disabled={chosen} onClick={() => setPicks((p) => { const n = [...p]; n[i] = k; return n; })}><b>{'ABCD'[k]}</b>{o}</button>;
              })}
            </div>
            {picks[i] !== undefined && (
              <div className="key"><b className="t">{picks[i] === qs[i].a ? 'CORRECT' : 'NOT QUITE'}</b>{qs[i].why}</div>
            )}
            {picks[i] !== undefined && i < qs.length - 1 && <button className="btn pri" onClick={() => setI(i + 1)}>Next question →</button>}
          </div>
        ) : (
          <div className="quiz panel">
            <div className="crumbs"><button className="btn" onClick={() => setTrack(null)}>← All exams</button></div>
            <h2>{passed ? 'You passed!' : 'Not this time'}</h2>
            {done && <p className="big">{score} / {qs.length} correct · {Math.round((score / qs.length) * 100)}%</p>}
            {!passed && <><p>You need {PASS * 100}% to pass. Review the {t?.name} lessons and try again.</p><button className="btn pri" onClick={() => start(track!)}>Retake exam</button></>}
            {passed && done && !cert && (
              <form className="namebox" onSubmit={(e) => { e.preventDefault(); save(); }}>
                <label htmlFor="cert-name">Name to print on your certificate</label>
                <div><input id="cert-name" className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" maxLength={60} required /><button className="btn pri">Create certificate</button></div>
              </form>
            )}
            {passed && cert && (
              <>
                <div className="certificate" id="certificate">
                  <div className="c-brand">The Ops Lab</div>
                  <div className="c-sub">Certificate of completion</div>
                  <div className="c-name">{cert.name}</div>
                  <div className="c-for">has passed the <b>{t?.name}</b> exam with a score of <b>{cert.score}%</b></div>
                  <div className="c-foot"><span>{cert.date}</span><span>theopslab · {track}-{cert.date.replace(/\s/g, '').toLowerCase()}</span></div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                  <button className="btn pri" onClick={() => window.print()}>Print or save as PDF</button>
                  <button className="btn" onClick={() => start(track!)}>Retake exam</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
