// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const status = (x, y, t, s, del, col) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="320" height="60" rx="12" fill="var(--card)" stroke="${col}" stroke-width="2.5"/><circle cx="${x + 24}" cy="${y + 30}" r="9" fill="${col}"/><text class="h" x="${x + 44}" y="${y + 26}">${t}</text><text class="s" x="${x + 44}" y="${y + 45}">${s}</text></g>`;

export const k8sDebug: Lesson = {
  id: 'k8s-debug', t: 'Debugging Pods', min: 11, lvl: 'Intermediate',
  will: ['Follow a repeatable debugging order', 'Fix Pending pods', 'Fix ImagePullBackOff', 'Fix CrashLoopBackOff', 'Spot OOMKilled', 'Debug Services that send no traffic'],
  scenes: [
    {
      tag: 'SETUP', n: 'The method', t: 'Four commands solve most problems',
      stats: [['1', 'get'], ['2', 'describe'], ['3', 'logs'], ['4', 'exec / events']],
      say: 'Almost every Pod problem is solved with the same four steps. kubectl get pods shows the status. kubectl describe pod shows the details and, most importantly, the events at the bottom. kubectl logs shows what the app printed, and dash dash previous shows the last crash. kubectl exec lets you look around inside. Always read the events before guessing.',
      key: '<b>get → describe (read Events!) → logs (--previous) → exec</b>. The answer is usually in Events.',
      cmd: '$ kubectl get pods\n$ kubectl describe pod web-7d4-x2\n$ kubectl logs web-7d4-x2 --previous\n$ kubectl exec -it web-7d4-x2 -- sh',
      svg: () =>
        [['1', 'kubectl get pods', 'what state is it in?'], ['2', 'kubectl describe pod', 'Events at the bottom'], ['3', 'kubectl logs --previous', 'why did it crash?'], ['4', 'kubectl exec -it … sh', 'look around inside']].map(([n, c, s], i) =>
          `<g class="pop" ${d(0.2 + i * 0.4)}><circle cx="60" cy="${80 + i * 78}" r="22" fill="var(--c)"/><text x="60" y="${86 + i * 78}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:16px">${n}</text><text class="m" x="100" y="${78 + i * 78}" style="font-weight:600">${c}</text><text class="s" x="100" y="${98 + i * 78}">${s}</text></g>`).join('') +
        term(430, 60, 270, ['Events:', 'Warning  BackOff', '  Back-off restarting', '  failed container'], 1.8),
    },
    {
      tag: 'PENDING', n: 'Pending', t: 'Pending: the scheduler cannot place it',
      stats: [['Status', 'Pending'], ['Reason', 'Insufficient cpu'], ['Requested', '4 cores'], ['Biggest node', '2 cores free']],
      say: 'A Pod stuck in Pending has not been placed on any node. Describe it and look for FailedScheduling in the events. The usual causes are asking for more CPU or memory than any node has free, a node selector or affinity rule that no node matches, a taint the Pod does not tolerate, or a volume that cannot be attached. Lower the requests, fix the rule, or add nodes.',
      key: '<b>Pending</b> = not scheduled. Read <code>FailedScheduling</code>: too-big requests, selectors, taints or volumes.',
      cmd: '$ kubectl describe pod web-7d4-x2 | tail -3\nWarning  FailedScheduling  0/3 nodes are available:\n  3 Insufficient cpu.',
      svg: () =>
        status(30, 40, 'web-7d4-x2', 'Pending · requests 4 CPU', 0.2, '#e0a100') +
        [0, 1, 2].map((i) => zone(30 + i * 230, 150, 200, 120, `node-${i + 1}`, 0.5 + i * 0.15) + meter(50 + i * 230, 195, 160, 'free CPU', ['0.5', '2.0', '1.2'][i] + ' cores', [0.12, 0.5, 0.3][i], 0.7 + i * 0.15)).join('') +
        txt(360, 310, 'no node has 4 cores free → lower requests or add a node', 's', 1.6),
    },
    {
      tag: 'IMAGE', n: 'ImagePullBackOff', t: 'ImagePullBackOff: the image cannot be pulled',
      stats: [['Status', 'ImagePullBackOff'], ['Cause', 'tag typo / no auth'], ['Check', 'describe events'], ['Fix', 'tag or imagePullSecret']],
      say: 'ImagePullBackOff means the node tried to download the image and failed, and is now waiting before trying again. The events tell you why. Most often the tag does not exist, a typo like one point five instead of one point five point zero. Or the registry is private and the Pod has no image pull secret. Or the node cannot reach the registry at all.',
      key: 'Check the <b>exact image name and tag</b>, then registry <b>credentials</b> (<code>imagePullSecrets</code>), then network.',
      cmd: '$ kubectl describe pod web-7d4-x2\nFailed to pull image "ghcr.io/team/web:1.5.O": not found\n$ kubectl create secret docker-registry ghcr --docker-server=ghcr.io …',
      svg: () =>
        node(30, 140, 150, 70, 'node', 'kubelet', 0.1) + wire('M180 175 L300 175', 0.4) + cross(240, 175, 1) +
        node(300, 140, 160, 70, 'ghcr.io', 'registry', 0.6, 'var(--cz)') +
        [['web:1.5.O', 'tag typo (letter O)'], ['private repo', 'no imagePullSecret'], ['no network', 'egress blocked']].map(([t, s], i) => node(500, 50 + i * 100, 200, 60, t, s, 1.2 + i * 0.3, 'var(--card)', '#e5383b')).join(''),
    },
    {
      tag: 'CRASH', n: 'CrashLoopBackOff', t: 'CrashLoopBackOff: it starts, then dies, again and again',
      stats: [['Status', 'CrashLoopBackOff'], ['Restarts', '7'], ['Back-off', '10 s → 5 min'], ['Look at', 'logs --previous']],
      say: 'CrashLoopBackOff means the container starts and then exits, so Kubernetes restarts it, waiting longer each time. The app itself is failing. Read logs with dash dash previous to see the output of the last crashed run. Common causes are a missing environment variable or secret, a wrong command, a database it cannot reach, or a liveness probe that is too strict.',
      key: 'The app is failing. <code>kubectl logs --previous</code> shows <b>why the last run died</b>.',
      cmd: '$ kubectl logs web-7d4-x2 --previous\nKeyError: \'DATABASE_URL\'\n$ kubectl get pod web-7d4-x2\nweb-7d4-x2  0/1  CrashLoopBackOff  7  9m',
      svg: () =>
        `<g class="pop"><circle cx="220" cy="190" r="110" fill="none" stroke="var(--line)" stroke-width="4" stroke-dasharray="8 8"/></g>` +
        [['start', 0], ['crash', 1], ['wait 10s…5m', 2], ['restart', 3]].map(([t, i]) => { const a = (i / 4) * Math.PI * 2 - Math.PI / 2; return node(220 + 110 * Math.cos(a) - 60, 190 + 110 * Math.sin(a) - 22, 120, 44, t, '', 0.3 + i * 0.3, i === 1 ? 'var(--card)' : 'var(--cz)', i === 1 ? '#e5383b' : 'var(--c)'); }).join('') +
        `<circle r="8" fill="var(--c)"><animateMotion path="M220 80 A110 110 0 1 1 219.9 80" dur="4s" repeatCount="indefinite"/></circle>` +
        term(400, 120, 300, ['$ kubectl logs --previous', "KeyError: 'DATABASE_URL'"], 1.6) + txt(550, 240, 'fix the config, not the restart', 's', 2),
    },
    {
      tag: 'MEMORY', n: 'OOMKilled', t: 'OOMKilled: the container used too much memory',
      stats: [['Last state', 'OOMKilled'], ['Exit code', '137'], ['Limit', '256 Mi'], ['Peak use', '300 Mi']],
      say: 'If a container goes over its memory limit, the kernel kills it instantly. Describe shows the last state as OOMKilled with exit code one three seven. Either the limit is too low for normal use, so raise it, or the app has a memory leak, so fix the code. Watch real usage with kubectl top pods to choose sensible requests and limits.',
      key: '<b>Exit 137 + OOMKilled</b> = hit the memory limit. Measure with <code>kubectl top</code>, then fix the limit or the leak.',
      cmd: '$ kubectl describe pod web-7d4-x2 | grep -A2 "Last State"\n    Last State:  Terminated\n      Reason:    OOMKilled   Exit Code: 137\n$ kubectl top pod web-7d4-x2',
      svg: () =>
        `<g class="pop"><line x1="60" y1="320" x2="680" y2="320" stroke="var(--line)" stroke-width="2"/><line x1="60" y1="120" x2="680" y2="120" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="8 6"/><text class="s" x="680" y="110" text-anchor="end" style="fill:#e5383b;font-weight:600">limit 256 Mi</text></g>` +
        `<path class="pop" ${d(0.3)} d="M60 300 L160 270 L260 240 L360 200 L460 160 L540 118" fill="none" stroke="var(--c)" stroke-width="4" stroke-linecap="round"/>` +
        cross(550, 112, 1.2) + txt(550, 80, 'OOMKilled · 137', 'h', 1.3) +
        `<path class="pop" ${d(1.6)} d="M560 300 L620 280 L680 265" fill="none" stroke="var(--c)" stroke-width="4" stroke-dasharray="6 6"/>` + txt(620, 255, 'restarted', 's', 1.8),
    },
    {
      tag: 'SERVICE', n: 'No traffic', t: 'Pods are fine, but the Service sends nothing',
      stats: [['Endpoints', '<none>'], ['Selector', 'app=web'], ['Pod label', 'app=web-v2'], ['Fix', 'match labels']],
      say: 'If Pods are Running but the Service returns errors or times out, check its endpoints. Empty endpoints mean the Service selector does not match any ready Pod\'s labels, often a typo or a renamed label. Also check that the Service target port matches the port the container actually listens on, and that the Pods are passing their readiness probes.',
      key: '<code>kubectl get endpoints</code> empty? <b>Selector ≠ labels</b>, wrong <b>targetPort</b>, or pods <b>not ready</b>.',
      cmd: '$ kubectl get endpoints web\nweb   <none>\n$ kubectl get pods --show-labels\nweb-7d4-x2  Running  app=web-v2',
      svg: () =>
        node(30, 150, 180, 80, 'Service: web', 'selector app=web', 0.2, 'var(--cz)') +
        [0, 1].map((i) => node(480, 80 + i * 140, 210, 70, 'pod · Running', 'label app=web-v2', 0.5 + i * 0.2)).join('') +
        `<path class="pop" ${d(0.9)} d="M210 175 L480 115" stroke="var(--line)" stroke-width="2.2" stroke-dasharray="5 6"/><path class="pop" ${d(0.9)} d="M210 205 L480 255" stroke="var(--line)" stroke-width="2.2" stroke-dasharray="5 6"/>` +
        cross(345, 145, 1.2) + cross(345, 230, 1.3) + txt(345, 330, 'endpoints: &lt;none&gt;  →  make selector and labels match', 's', 1.6),
    },
  ],
};

