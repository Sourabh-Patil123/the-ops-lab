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
  networking: [
    { q: 'What does DNS do?', opts: ['Encrypts traffic', 'Turns a host name into an IP address', 'Balances load', 'Assigns MAC addresses'], a: 1, why: 'The resolver walks root → TLD → authoritative servers and caches the answer for the TTL.' },
    { q: 'What is the TCP three-way handshake?', opts: ['GET, POST, PUT', 'SYN, SYN-ACK, ACK', 'HELLO, CERT, DONE', 'PING, PONG, ACK'], a: 1, why: 'One round trip sets up sequence numbers before any data is sent.' },
    { q: 'How many addresses are in a /24 block?', opts: ['24', '128', '256', '65,536'], a: 2, why: '2^(32−24) = 2^8 = 256.' },
    { q: 'Which of these is a private IP range?', opts: ['8.8.8.0/24', '10.0.0.0/8', '1.1.1.0/24', '100.0.0.0/8'], a: 1, why: 'Private ranges: 10/8, 172.16/12 and 192.168/16. They are never routed on the internet.' },
    { q: 'A router has routes 0.0.0.0/0, 10.0.0.0/16 and 10.0.11.0/24. Which wins for 10.0.11.40?', opts: ['0.0.0.0/0', '10.0.0.0/16', '10.0.11.0/24', 'The first one listed'], a: 2, why: 'Longest prefix match: the most specific route wins.' },
    { q: 'What can a layer 7 load balancer do that layer 4 cannot?', opts: ['Use TCP', 'Route by URL path or host', 'Forward packets faster', 'Use IP addresses'], a: 1, why: 'L7 understands HTTP, so it can send /api to one service and / to another.' },
    { q: 'What does a TLS certificate prove?', opts: ['The server is fast', 'The server really owns the domain name', 'The data is compressed', 'The client is logged in'], a: 1, why: 'A chain to a trusted root CA plus a matching name proves identity.' },
    { q: 'When should you use UDP rather than TCP?', opts: ['Bank transfers', 'Database queries', 'Live video or DNS, where speed beats resending', 'File downloads'], a: 2, why: 'UDP has no handshake or resends; late packets are useless for live media anyway.' },
    { q: 'Which port does HTTPS use by default?', opts: ['22', '80', '443', '8080'], a: 2, why: '22 SSH, 53 DNS, 80 HTTP, 443 HTTPS.' },
    { q: 'You cannot reach a service. What is a good first step?', opts: ['Reboot the server', 'Check the name resolves with dig', 'Reinstall the app', 'Open every port'], a: 1, why: 'Go bottom up: DNS → route → port (nc) → HTTP/TLS (curl -v) → logs.' },
  ],
  git: [
    { q: 'What does git add do?', opts: ['Saves a commit', 'Moves changes into the staging area', 'Uploads to GitHub', 'Creates a branch'], a: 1, why: 'add chooses what goes into the next commit; commit saves it.' },
    { q: 'What is a branch in Git?', opts: ['A full copy of the repo', 'A movable pointer to a commit', 'A folder', 'A remote server'], a: 1, why: 'Creating a branch just writes a tiny pointer file, which is why branches are cheap.' },
    { q: 'What is the difference between git fetch and git pull?', opts: ['None', 'pull = fetch + merge', 'fetch also merges', 'pull only works on main'], a: 1, why: 'fetch only downloads; pull also merges (or rebases) into your branch.' },
    { q: 'A commit is already pushed to a shared branch. How do you undo it?', opts: ['git reset --hard', 'git revert', 'Delete the branch', 'git commit --amend'], a: 1, why: 'revert adds a new undo commit without rewriting shared history.' },
    { q: 'What is the golden rule of rebasing?', opts: ['Always rebase main', 'Never rebase commits others have pulled', 'Rebase only on Fridays', 'Rebase instead of committing'], a: 1, why: 'Rebasing rewrites hashes; doing it to shared commits breaks teammates.' },
    { q: 'When does a merge conflict happen?', opts: ['When two branches change the same lines', 'Whenever you merge', 'When files are renamed', 'When you push'], a: 0, why: 'Git cannot guess which change is right, so it asks you.' },
    { q: 'You deleted a branch by mistake. How can you recover it?', opts: ['It is gone forever', 'Find the commit in git reflog and recreate the branch', 'git restore --branch', 'Ask GitHub support'], a: 1, why: 'Deleting a branch removes only the pointer; reflog still knows the commit.' },
    { q: 'You committed an API key. What is the most important first step?', opts: ['Delete it in a new commit', 'Rotate the key immediately', 'Make the repo private', 'Rename the file'], a: 1, why: 'Assume it is stolen. Rotate first, then clean history, then prevent it.' },
    { q: 'What does squash merge do?', opts: ['Deletes the branch history', 'Combines a PR into one commit on main', 'Merges without review', 'Rebases main'], a: 1, why: 'One tidy commit per pull request, easy to read and revert.' },
    { q: 'Why keep pull requests small?', opts: ['GitHub limits size', 'They get reviewed faster and more carefully', 'They run faster', 'Small PRs skip CI'], a: 1, why: 'Reviewers give real feedback on 100 lines and a quick "LGTM" on 3,000.' },
  ],
  cicd: [
    { q: 'What is continuous integration?', opts: ['Deploying every night', 'Merging small changes often, each built and tested automatically', 'Writing tests later', 'Using one big branch'], a: 1, why: 'CI catches problems while changes are small and fresh.' },
    { q: 'Continuous delivery vs continuous deployment?', opts: ['Same thing', 'Deployment removes the manual approval to production', 'Delivery is faster', 'Deployment skips tests'], a: 1, why: 'Delivery: always releasable with one click. Deployment: every green change goes live.' },
    { q: 'Why build the image once and reuse it?', opts: ['To save disk', 'So what you tested is exactly what you ship', 'Registries require it', 'It is faster to type'], a: 1, why: 'Tag it with the commit hash and promote the same artifact everywhere.' },
    { q: 'In GitHub Actions, what does needs: [lint, test] do?', opts: ['Runs them in parallel with the job', 'Makes the job wait for lint and test to pass', 'Skips lint and test', 'Installs them'], a: 1, why: 'Jobs run in parallel by default; needs creates order.' },
    { q: 'What is the safest way for CI to access AWS?', opts: ['Access keys in the repo', 'Access keys in a secret', 'OIDC with a short-lived role', 'Root credentials'], a: 2, why: 'OIDC gives temporary credentials scoped to the repo and branch; nothing long-lived is stored.' },
    { q: 'What is a canary deployment?', opts: ['Deploying at night', 'Sending a small share of traffic to the new version first', 'Two full environments', 'Deploying to one region'], a: 1, why: 'Watch metrics on 5% before going to 100%, and abort if errors rise.' },
    { q: 'Blue-green deployment gives you:', opts: ['Lower cost', 'An instant switch and instant rollback', 'No need for testing', 'Gradual traffic'], a: 1, why: 'Flip the load balancer between two full environments; the cost is double capacity during release.' },
    { q: 'In GitOps, how does a change reach the cluster?', opts: ['CI runs kubectl apply', 'An agent in the cluster pulls it from git', 'Someone SSHs in', 'Email approval'], a: 1, why: 'Argo CD or Flux sync the cluster to what the config repo says.' },
    { q: 'How should you handle a flaky test?', opts: ['Re-run until green', 'Delete it', 'Reproduce, quarantine with a ticket, fix the cause', 'Add sleep(10)'], a: 2, why: 'Flaky tests destroy trust in the pipeline.' },
    { q: 'Which is a DORA metric?', opts: ['Lines of code', 'Number of servers', 'Change failure rate', 'Test count'], a: 2, why: 'DORA: deploy frequency, lead time, change failure rate, time to restore.' },
  ],
  aws: [
    { q: 'Why run an app in at least two Availability Zones?', opts: ['It is cheaper', 'So one data center failing does not take you down', 'AWS requires it', 'For lower latency'], a: 1, why: 'AZs are separate buildings with their own power and network.' },
    { q: 'What makes a subnet public?', opts: ['Its name', 'A route to an internet gateway', 'A large CIDR', 'Having EC2 in it'], a: 1, why: 'The route table sends 0.0.0.0/0 to an internet gateway.' },
    { q: 'How do servers in a private subnet download updates?', opts: ['They cannot', 'Through a NAT gateway', 'Through the internet gateway directly', 'Through S3'], a: 1, why: 'NAT allows outbound connections but no inbound ones.' },
    { q: 'Security groups are:', opts: ['Stateless, subnet-level', 'Stateful, instance-level, allow-only', 'Only for S3', 'DNS rules'], a: 1, why: 'Replies are allowed automatically; NACLs are the stateless subnet-level layer.' },
    { q: 'What should an EC2 app use to access S3?', opts: ['Access keys in a .env file', 'An IAM role (instance profile)', 'The root account', 'A public bucket'], a: 1, why: 'Roles give temporary, auto-rotated credentials with no keys on disk.' },
    { q: 'Which S3 setting most prevents data leaks?', opts: ['Versioning', 'Block Public Access', 'Lifecycle rules', 'Transfer acceleration'], a: 1, why: 'Many leaks come from public buckets; keep Block Public Access on.' },
    { q: 'ECS Fargate means:', opts: ['You manage EC2 hosts', 'AWS runs the compute; you pay per task', 'Kubernetes on AWS', 'A container registry'], a: 1, why: 'No servers to patch; pay per vCPU and memory per second.' },
    { q: 'Spot instances are best for:', opts: ['Primary databases', 'Interruptible work like CI and batch jobs', 'Long-running stateful apps', 'Domain controllers'], a: 1, why: 'Up to ~90% off, but AWS can reclaim them with 2 minutes notice.' },
    { q: 'RDS Multi-AZ is mainly for:', opts: ['Scaling reads', 'Automatic failover and high availability', 'Cheaper storage', 'Backups only'], a: 1, why: 'A synchronous standby takes over if the primary fails; read replicas scale reads.' },
    { q: 'Which often hides surprise costs?', opts: ['Inbound data', 'NAT gateway and cross-AZ data transfer', 'IAM users', 'Security groups'], a: 1, why: 'Use VPC endpoints for S3/ECR and watch egress.' },
  ],
  terraform: [
    { q: 'Terraform is:', opts: ['Imperative: you list the steps', 'Declarative: you describe the end state', 'A configuration tool for servers', 'A container runtime'], a: 1, why: 'You describe what should exist; Terraform works out the API calls.' },
    { q: 'What does terraform init do?', opts: ['Creates resources', 'Downloads providers and sets up the backend', 'Deletes state', 'Formats code'], a: 1, why: 'Run it once per checkout or after changing providers and modules.' },
    { q: 'In a plan, what does ~ mean?', opts: ['Create', 'Update in place', 'Destroy', 'Ignore'], a: 1, why: '+ create, ~ update, - destroy, -/+ replace.' },
    { q: 'What is the state file for?', opts: ['Logging', 'Mapping code addresses to real resource IDs', 'Storing secrets on purpose', 'Caching providers'], a: 1, why: 'Without state Terraform would not know which real resources are yours.' },
    { q: 'Where should team state live?', opts: ['On a laptop', 'In git', 'In a remote backend like S3 with locking and versioning', 'In an email'], a: 2, why: 'Shared, encrypted, versioned and locked so applies never collide.' },
    { q: 'What does state locking prevent?', opts: ['Reading state', 'Two applies changing state at the same time', 'Plans', 'Provider downloads'], a: 1, why: 'Concurrent applies could overwrite each other and corrupt state.' },
    { q: 'Someone changed a resource in the console. That is called:', opts: ['Drift', 'Import', 'Taint', 'Refresh'], a: 0, why: 'terraform plan reveals drift; apply to restore or update the code to match.' },
    { q: 'count vs for_each: which avoids recreating items when one is removed?', opts: ['count', 'for_each', 'Both equally', 'Neither'], a: 1, why: 'for_each uses stable keys; count re-indexes and shifts items.' },
    { q: 'You renamed a resource in code. How do you avoid destroy + create?', opts: ['A moved block', 'terraform destroy', 'Delete the state', 'Rename it in the console'], a: 0, why: 'moved { from = …, to = … } tells Terraform it is the same object.' },
    { q: 'Does sensitive = true keep a secret out of state?', opts: ['Yes', 'No, it only hides it from output', 'Only on S3 backends', 'Only for variables'], a: 1, why: 'State still holds it, so encrypt and restrict state, or use managed secrets.' },
  ],
  observability: [
    { q: 'Which metric type only goes up?', opts: ['Gauge', 'Counter', 'Histogram', 'Summary'], a: 1, why: 'Counters grow and reset on restart; use rate() on them.' },
    { q: 'How does Prometheus collect metrics?', opts: ['Apps push to it', 'It scrapes /metrics on a schedule', 'It reads log files', 'Through SNMP only'], a: 1, why: 'Pull model; a failed scrape sets up == 0.' },
    { q: 'What does rate(http_requests_total[5m]) give?', opts: ['Total requests ever', 'Per-second request rate over 5 minutes', 'Errors only', 'Latency'], a: 1, why: 'rate turns a counter into a per-second speed.' },
    { q: 'What is an exporter?', opts: ['A Grafana plugin', 'A program that exposes another system as Prometheus metrics', 'A log shipper', 'A backup tool'], a: 1, why: 'node_exporter, postgres_exporter, kube-state-metrics, blackbox.' },
    { q: 'The RED method tracks:', opts: ['Rate, Errors, Duration', 'RAM, Ephemeral, Disk', 'Requests, Events, Deploys', 'Reads, Edits, Deletes'], a: 0, why: 'RED for services; USE (utilisation, saturation, errors) for resources.' },
    { q: 'Why prefer p95/p99 latency over the average?', opts: ['Averages are hard to compute', 'Averages hide the slow tail users feel', 'Percentiles are cheaper', 'Grafana requires it'], a: 1, why: 'A fine average can hide a terrible experience for some users.' },
    { q: 'What should page an on-call engineer?', opts: ['CPU at 90% on one node', 'User-facing symptoms like high error rate', 'Any log warning', 'A pod restart'], a: 1, why: 'Page on symptoms; causes go to dashboards or tickets.' },
    { q: 'An SLO of 99.9% over 30 days gives an error budget of about:', opts: ['4 minutes', '43 minutes', '7 hours', '3 days'], a: 1, why: '0.1% of 30 days ≈ 43 minutes.' },
    { q: 'What does a distributed trace show?', opts: ['CPU usage', 'One request\'s path and timing across services', 'Disk space', 'All logs'], a: 1, why: 'Spans on a timeline show where the time went.' },
    { q: 'What links metrics, logs and traces together?', opts: ['The hostname', 'A trace ID', 'The timestamp only', 'The pod IP'], a: 1, why: 'Put trace_id in logs and exemplars to jump metric → trace → logs.' },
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
