// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A pod chip coloured by version.
const pod = (x, y, v, del, st = '') => {
  const col = v === 'v2' ? 'var(--c)' : st === 'bad' ? '#e5383b' : 'var(--mute)';
  return `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="70" height="52" rx="10" fill="${col}"${st === 'ghost' ? ' opacity=".3"' : ''}/><text x="${x + 35}" y="${y + 24}" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">pod</text><text x="${x + 35}" y="${y + 41}" text-anchor="middle" style="fill:#fff;font-size:11.5px">${v}</text></g>`;
};

export const deployments: Lesson = {
  id: 'deployments', t: 'Deployments and Rolling Updates', min: 10, lvl: 'Intermediate',
  will: ['See how a Deployment owns ReplicaSets and Pods', 'Write a Deployment manifest', 'Watch a rolling update happen', 'Gate traffic with readiness probes', 'Roll back a bad release', 'Scale by hand and automatically'],
  scenes: [
    {
      tag: 'SETUP', n: 'The hierarchy', t: 'Deployment → ReplicaSet → Pods',
      stats: [['Deployment', 'web'], ['ReplicaSet', 'web-7d4f'], ['Pods', '3'], ['You edit', 'the Deployment']],
      say: 'You rarely create Pods directly. A Deployment describes the app you want: which image, how many copies. It creates a ReplicaSet, whose only job is to keep exactly that many identical Pods running. When you change the Deployment, it creates a new ReplicaSet and moves Pods across. You only ever edit the Deployment.',
      key: 'You manage the <b>Deployment</b>. It manages <b>ReplicaSets</b>, which keep the right number of <b>Pods</b> alive.',
      cmd: '$ kubectl get deploy,rs,pods -l app=web\ndeployment.apps/web         3/3\nreplicaset.apps/web-7d4f    3\npod/web-7d4f-abc12          Running',
      svg: () =>
        node(250, 30, 220, 60, 'Deployment: web', 'image web:1.4 · replicas 3', 0.1, 'var(--cz)') + wire('M360 90 L360 140', 0.4) +
        node(250, 140, 220, 60, 'ReplicaSet: web-7d4f', 'keeps 3 running', 0.6) +
        [0, 1, 2].map((i) => wire(`M360 200 L${255 + i * 105} 260`, 0.9) + pod(220 + i * 105, 260, 'v1', 1.1 + i * 0.15)).join('') +
        txt(600, 60, 'you edit this', 's', 1.6) + `<path class="pop" ${d(1.6)} d="M560 60 L475 60" stroke="var(--c)" stroke-width="2"/>`,
    },
    {
      tag: 'MANIFEST', n: 'Manifest', t: 'The Deployment YAML',
      stats: [['apiVersion', 'apps/v1'], ['replicas', '3'], ['selector', 'app=web'], ['image', 'web:1.4']],
      say: 'A Deployment manifest has the usual header, then a spec. Replicas says how many Pods. The selector says which Pods belong to this Deployment, matched by labels. The template is the blueprint for each Pod: its labels, which must match the selector, and its containers with image, ports and resource requests.',
      key: '<code>selector.matchLabels</code> must match <code>template.metadata.labels</code>, or the Deployment is rejected.',
      cmd: '$ kubectl apply -f web.yaml\ndeployment.apps/web created\n$ kubectl rollout status deploy/web',
      svg: () =>
        term(20, 20, 420, ['apiVersion: apps/v1', 'kind: Deployment', 'metadata: { name: web }', 'spec:', '  replicas: 3', '  selector: { matchLabels: { app: web } }', '  template:', '    metadata: { labels: { app: web } }', '    spec:', '      containers:', '      - name: web', '        image: ghcr.io/team/web:1.4'], 0.1) +
        node(480, 60, 220, 56, 'how many', 'replicas: 3', 0.8, 'var(--cz)') + node(480, 150, 220, 56, 'which pods are mine', 'selector ↔ labels', 1.2, 'var(--cz)') + node(480, 240, 220, 56, 'pod blueprint', 'template', 1.6, 'var(--cz)'),
    },
    {
      tag: 'ROLLOUT', n: 'Rolling update', t: 'A rolling update swaps pods one by one',
      stats: [['From', 'web:1.4'], ['To', 'web:1.5'], ['maxSurge', '1'], ['maxUnavailable', '0']],
      say: 'Change the image to one point five and apply. The Deployment creates a new ReplicaSet and starts one new Pod. Once that Pod is ready, one old Pod is removed. Then the next. With max surge one and max unavailable zero, you always have at least three Pods serving traffic, so users see no downtime.',
      key: 'Rolling update = <b>add one new, remove one old</b>, repeat. <code>maxUnavailable: 0</code> means zero downtime.',
      cmd: '$ kubectl set image deploy/web web=ghcr.io/team/web:1.5\n$ kubectl rollout status deploy/web\nWaiting… 2 of 3 updated replicas are available…',
      svg: () =>
        ['v1 v1 v1', 'v1 v1 v1 v2', 'v1 v1 v2', 'v1 v2 v2', 'v2 v2 v2'].map((row, r) => txt(60, 75 + r * 66, ['start', '+ new', '− old', 'repeat', 'done'][r], 's', 0.2 + r * 0.6, 'start') + row.split(' ').map((v, i) => pod(150 + i * 82, 48 + r * 66, v, 0.3 + r * 0.6 + i * 0.05)).join('')).join('') +
        node(520, 140, 180, 70, 'always ≥ 3 ready', 'no downtime', 3.2, 'var(--cz)'),
    },
    {
      tag: 'PROBES', n: 'Readiness', t: 'Readiness probes protect your users',
      stats: [['readiness', 'GET /ready'], ['liveness', 'GET /health'], ['Not ready', 'no traffic'], ['Rollout', 'pauses']],
      say: 'Kubernetes needs to know when a new Pod can really take traffic. A readiness probe calls an endpoint, and until it passes, the Pod gets no traffic and the rollout waits. A liveness probe checks that the app is still alive, and restarts it if it hangs. Without readiness probes, a rolling update can send users to Pods that are still starting.',
      key: '<b>Readiness</b> = may I get traffic? <b>Liveness</b> = should I be restarted? Always set readiness.',
      cmd: 'readinessProbe:\n  httpGet: { path: /ready, port: 8000 }\n  periodSeconds: 5\nlivenessProbe:\n  httpGet: { path: /health, port: 8000 }',
      svg: () =>
        node(20, 160, 130, 60, 'Service', 'traffic', 0.1, 'var(--cz)') +
        pod(260, 70, 'v1', 0.3) + pod(260, 165, 'v1', 0.35) + `<g class="pop" ${d(0.6)}><rect x="260" y="260" width="70" height="52" rx="10" fill="var(--c)" opacity=".4"/><text x="295" y="291" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">v2…</text></g>` +
        wire('M150 180 L260 96', 0.8) + wire('M150 190 L260 191', 0.8) + `<path class="pop" ${d(0.9)} d="M150 200 L260 286" stroke="var(--line)" stroke-width="2.2" stroke-dasharray="4 6"/>` + cross(205, 245, 1.1) +
        node(380, 250, 300, 70, 'readiness: /ready → 503', 'still warming caches, no traffic yet', 1.3, 'var(--card)', '#e0a100') + wire('M330 286 L380 286', 1.4) +
        `<g class="pop" ${d(2.4)}><rect x="380" y="90" width="300" height="60" rx="10" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="530" y="118" text-anchor="middle">/ready → 200 after 8 s</text><text class="s" x="530" y="138" text-anchor="middle">then the Service sends traffic</text></g>`,
    },
    {
      tag: 'ROLLBACK', n: 'Rollback', t: 'Bad release? Roll back in seconds',
      stats: [['Revision', '5 → 4'], ['Command', 'rollout undo'], ['Time', '~20 s'], ['History kept', '10 revisions']],
      say: 'Every change to the Deployment is saved as a revision, and old ReplicaSets are kept around, scaled to zero. If version one point five starts failing, kubectl rollout undo scales the previous ReplicaSet back up and the bad one down, with the same rolling process. You can see the history and pick any earlier revision.',
      key: '<code>kubectl rollout undo deploy/web</code> brings the last good version back with a rolling update.',
      cmd: '$ kubectl rollout history deploy/web\nREVISION  CHANGE-CAUSE\n4         web:1.4\n5         web:1.5\n$ kubectl rollout undo deploy/web',
      svg: () =>
        zone(20, 40, 320, 300, 'ReplicaSet v1.4  (rev 4)', 0.1) + zone(380, 40, 320, 300, 'ReplicaSet v1.5  (rev 5)', 0.2) +
        `<g class="fade">${[0, 1, 2].map((i) => pod(400 + i * 95, 90, 'v2', 0.4)).join('').replace(/fill="var\(--c\)"/g, 'fill="#e5383b"')}${txt(540, 175, 'errors 31%', 'h', 0.8)}</g>` +
        term(140, 210, 440, ['$ kubectl rollout undo deploy/web'], 1.2) +
        [0, 1, 2].map((i) => pod(40 + i * 95, 90, 'v1', 1.8 + i * 0.3)).join('') + 
        txt(180, 315, 'scaled back to 3', 's', 2.8) + txt(540, 315, 'scaled to 0, kept for history', 's', 2.9),
    },
    {
      tag: 'SCALE', n: 'Scaling', t: 'Scale by hand, or let the HPA do it',
      stats: [['Manual', 'kubectl scale'], ['HPA target', 'CPU 70%'], ['Min / max', '3 / 10'], ['Now', '6 pods']],
      say: 'You can change the replica count any time with kubectl scale. Better, add a Horizontal Pod Autoscaler. It watches CPU or other metrics across the Pods and adjusts the Deployment\'s replicas to keep usage near the target, within a minimum and maximum you set. This needs resource requests on your containers so percentages make sense.',
      key: 'An <b>HPA</b> changes <code>replicas</code> for you to hold a metric near target. Set <b>resource requests</b> first.',
      cmd: '$ kubectl scale deploy/web --replicas=5\n$ kubectl autoscale deploy/web --cpu-percent=70 --min=3 --max=10\n$ kubectl get hpa',
      svg: () =>
        node(30, 40, 200, 60, 'HPA', 'target CPU 70%', 0.1, 'var(--cz)') + wire('M230 70 L320 70', 0.4) + node(320, 40, 200, 60, 'Deployment', 'replicas 3 → 6', 0.6) +
        meter(560, 52, 140, 'CPU', '92%', 0.92, 0.8, '#e5383b') +
        [0, 1, 2, 3, 4, 5].map((i) => pod(40 + i * 110, 200, 'v1', i < 3 ? 1 : 1.6 + (i - 3) * 0.3)).join('') +
        txt(360, 300, 'load rises → more pods → CPU back near 70%', 's', 2.6),
    },
  ],
};

