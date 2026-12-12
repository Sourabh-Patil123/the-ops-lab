// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');

export const k8sInterview: Lesson = {
  id: 'k8s-interview', t: 'Kubernetes Interview Questions', min: 12, lvl: 'Interview prep',
  will: ['Explain what happens on kubectl apply', 'Compare the Service types', 'Compare Deployment, StatefulSet and DaemonSet', 'Explain requests vs limits', 'Explain how Ingress works', 'Describe how to secure a cluster'],
  scenes: [
    {
      tag: 'Q1', n: 'kubectl apply', t: 'What happens when you run kubectl apply on a Deployment?',
      stats: [['API server', 'auth + validate'], ['etcd', 'stores it'], ['Controllers', 'create RS + pods'], ['Scheduler', 'picks nodes']],
      say: 'Walk the chain. kubectl sends the YAML to the API server, which authenticates you, checks permissions and validates the object, then saves it in etcd. The Deployment controller notices and creates a ReplicaSet, and the ReplicaSet controller creates Pods. The scheduler assigns each Pod to a node. The kubelet on that node tells the container runtime to pull the image and start the containers, then reports status back.',
      key: '<b>kubectl → API server → etcd → controllers → scheduler → kubelet → runtime</b>. Everything talks through the API server.',
      cmd: '$ kubectl apply -f web.yaml -v=6   # shows the API calls\n$ kubectl get events --sort-by=.lastTimestamp',
      svg: () => q(1, 'What happens when you run kubectl apply on a Deployment?') +
        ['kubectl', 'API server', 'etcd', 'controllers', 'scheduler', 'kubelet'].map((t, i) => node(20 + (i % 3) * 235, 90 + Math.floor(i / 3) * 140, 210, 64, t, ['sends YAML', 'auth · RBAC · validate', 'stores desired state', 'RS → pods', 'pod → node', 'runtime starts containers'][i], 0.3 + i * 0.35, i === 1 ? 'var(--cz)' : 'var(--card)')).join('') +
        wire('M230 122 L255 122', 0.5) + wire('M465 122 L490 122', 0.9) + wire('M595 154 Q595 200 125 230', 1.2) + wire('M230 262 L255 262', 1.6) + wire('M465 262 L490 262', 2),
    },
    {
      tag: 'Q2', n: 'Service types', t: 'ClusterIP vs NodePort vs LoadBalancer?',
      stats: [['ClusterIP', 'inside only'], ['NodePort', 'node:30000+'], ['LoadBalancer', 'cloud LB'], ['Ingress', 'L7 in front']],
      say: 'ClusterIP, the default, gives the Service a virtual IP reachable only inside the cluster. NodePort also opens a port, between thirty thousand and thirty two seven six seven, on every node. LoadBalancer goes one step further and asks the cloud provider for a real external load balancer that points to those node ports. In practice you expose one LoadBalancer for an Ingress controller and route everything through it.',
      key: 'Each type <b>builds on the last</b>: ClusterIP ⊂ NodePort ⊂ LoadBalancer. Use Ingress to share one LB.',
      cmd: '$ kubectl get svc\nweb       ClusterIP      10.96.4.12    <none>         80/TCP\ningress   LoadBalancer   10.96.9.3     13.235.10.4    443:31443/TCP',
      svg: () => q(2, 'ClusterIP vs NodePort vs LoadBalancer?') +
        `<g class="pop" ${d(0.2)}><rect x="40" y="90" width="640" height="260" rx="16" fill="var(--zone)" stroke="var(--line)"/><text class="s" x="56" y="112" style="font-weight:600">LoadBalancer · cloud LB → node ports</text></g>` +
        `<g class="pop" ${d(0.6)}><rect x="80" y="130" width="560" height="200" rx="14" fill="var(--card)" stroke="var(--line)"/><text class="s" x="96" y="152" style="font-weight:600">NodePort · every node :31443</text></g>` +
        `<g class="pop" ${d(1)}><rect x="130" y="170" width="460" height="140" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="360" y="230" text-anchor="middle">ClusterIP 10.96.4.12</text><text class="s" x="360" y="252" text-anchor="middle">inside the cluster only</text></g>`,
    },
    {
      tag: 'Q3', n: 'Workload types', t: 'Deployment vs StatefulSet vs DaemonSet?',
      stats: [['Deployment', 'stateless, any order'], ['StatefulSet', 'stable names + disks'], ['DaemonSet', 'one per node'], ['Job / CronJob', 'run to completion']],
      say: 'A Deployment runs interchangeable stateless Pods with random names, perfect for web apps and APIs. A StatefulSet gives each Pod a stable name like db zero, db one, and its own persistent volume that follows it, and starts them in order, which databases and Kafka need. A DaemonSet runs exactly one Pod on every node, for things like log collectors and monitoring agents.',
      key: '<b>Deployment</b> stateless · <b>StatefulSet</b> stable identity + storage · <b>DaemonSet</b> one per node · <b>Job</b> run once.',
      cmd: '$ kubectl get pods\nweb-7d4f-x2k9   db-0   db-1   fluent-bit-8j2kd (on every node)',
      svg: () => q(3, 'Deployment vs StatefulSet vs DaemonSet?') +
        [['Deployment', ['web-x2k9', 'web-a81c', 'web-9fq0'], 'random names, any order'], ['StatefulSet', ['db-0 + disk', 'db-1 + disk', 'db-2 + disk'], 'stable names, own disks'], ['DaemonSet', ['node-1: agent', 'node-2: agent', 'node-3: agent'], 'one per node']].map(([t, ps, s], i) =>
          zone(20 + i * 230, 80, 220, 270, t.toUpperCase(), 0.2 + i * 0.4) + ps.map((p, j) => node(35 + i * 230, 115 + j * 62, 190, 48, p, '', 0.4 + i * 0.4 + j * 0.1, j === 0 ? 'var(--cz)' : 'var(--card)')).join('') + txt(130 + i * 230, 320, s, 's', 0.8 + i * 0.4)).join(''),
    },
    {
      tag: 'Q4', n: 'Requests vs limits', t: 'What are resource requests and limits?',
      stats: [['request', 'reserved, for scheduling'], ['limit', 'hard ceiling'], ['CPU over limit', 'throttled'], ['Memory over limit', 'OOMKilled']],
      say: 'A request is what the container is guaranteed; the scheduler only places a Pod on a node with that much free. A limit is the maximum it may use. Going over the CPU limit just slows the container down, it gets throttled. Going over the memory limit gets it killed. Set requests close to normal usage, and memory limits a bit above peak.',
      key: '<b>Requests</b> drive scheduling. <b>Limits</b> cap usage: CPU is <b>throttled</b>, memory is <b>killed</b>.',
      cmd: 'resources:\n  requests: { cpu: 250m, memory: 256Mi }\n  limits:   { memory: 512Mi }',
      svg: () => q(4, 'What are resource requests and limits?') +
        `<g class="pop" ${d(0.2)}><rect x="60" y="110" width="600" height="60" rx="10" fill="var(--zone)"/><rect class="grow" style="animation-delay:.4s" x="60" y="110" width="200" height="60" rx="10" fill="var(--c)"/><text x="160" y="146" text-anchor="middle" style="fill:#fff;font-weight:600">request 256Mi</text><line x1="460" y1="96" x2="460" y2="184" stroke="#e5383b" stroke-width="3" stroke-dasharray="6 4"/><text class="s" x="460" y="206" text-anchor="middle" style="fill:#e5383b;font-weight:600">limit 512Mi</text></g>` +
        node(60, 250, 280, 70, 'CPU over limit', 'throttled · slower', 1.2, 'var(--card)', '#e0a100') + node(380, 250, 280, 70, 'Memory over limit', 'OOMKilled · exit 137', 1.5, 'var(--card)', '#e5383b'),
    },
    {
      tag: 'Q5', n: 'Ingress', t: 'How does an Ingress work?',
      stats: [['Ingress', 'routing rules'], ['Controller', 'ingress-nginx'], ['Exposed by', '1 LoadBalancer'], ['TLS', 'cert-manager']],
      say: 'An Ingress is just a set of HTTP routing rules: this host and path go to that Service. On its own it does nothing. An Ingress controller, such as ingress nginx, watches those rules and configures itself to follow them. The controller is exposed through one cloud load balancer, so many apps share a single entry point, with TLS handled in one place.',
      key: 'An <b>Ingress</b> is rules; an <b>Ingress controller</b> enforces them. One LB, many hosts and paths.',
      cmd: 'kind: Ingress\nspec:\n  tls: [{ hosts: [shop.example.com], secretName: shop-tls }]\n  rules:\n  - host: shop.example.com\n    http: { paths: [{ path: /api, backend: { service: { name: api, port: { number: 80 } } } }] }',
      svg: () => q(5, 'How does an Ingress work?') +
        node(20, 180, 110, 56, 'Users', '', 0.2, 'var(--card)', 'var(--line)') + wire('M130 208 L180 208', 0.4) + node(180, 180, 110, 56, 'Cloud LB', '', 0.5) + wire('M290 208 L330 208', 0.7) +
        node(330, 170, 150, 76, 'ingress-nginx', 'controller', 0.8, 'var(--cz)') + node(330, 80, 150, 56, 'Ingress rules', 'host + path', 1, 'var(--card)', 'var(--line)') + wire('M405 136 L405 170', 1.1) +
        [['shop.example.com/', 'web'], ['shop.example.com/api', 'api'], ['admin.example.com', 'admin']].map(([h, s], i) => wire(`M480 208 L520 ${108 + i * 100}`, 1.3 + i * 0.15) + node(520, 80 + i * 100, 180, 56, s, h, 1.5 + i * 0.15)).join(''),
    },
    {
      tag: 'Q6', n: 'Security', t: 'How would you secure a Kubernetes cluster?',
      stats: [['Access', 'RBAC least privilege'], ['Network', 'NetworkPolicies'], ['Pods', 'non-root, read-only'], ['Supply chain', 'scan + sign images']],
      say: 'Answer in layers. Access: use RBAC with least privilege, no shared admin credentials, and short lived tokens. Network: deny by default with network policies and only allow the traffic you need. Workloads: run as non root with read only filesystems, enforced by Pod Security Standards. Secrets: encrypt etcd and use a secret manager. Supply chain: scan and sign images and only allow trusted registries. And keep the cluster version patched.',
      key: 'Layers: <b>RBAC · NetworkPolicy · Pod Security · Secrets · image scanning · patching</b>.',
      cmd: '$ kubectl auth can-i delete pods --as=dev@example.com\nno\n$ kubectl label ns prod pod-security.kubernetes.io/enforce=restricted',
      svg: () => q(6, 'How would you secure a Kubernetes cluster?') +
        [['Access', 'RBAC · least privilege · SSO'], ['Network', 'default-deny NetworkPolicies'], ['Workloads', 'non-root · read-only · restricted PSS'], ['Secrets', 'etcd encryption · secret manager'], ['Supply chain', 'scan · sign · trusted registries'], ['Patching', 'upgrade k8s and nodes regularly']].map(([t, s], i) =>
          `<g class="pop" ${d(0.3 + i * 0.25)}><rect x="${60 + i * 12}" y="${80 + i * 46}" width="${600 - i * 24}" height="40" rx="10" fill="${i % 2 ? 'var(--card)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="1.5"/><text class="h" x="${80 + i * 12}" y="${106 + i * 46}">${t}</text><text class="s" x="${640 - i * 12}" y="${106 + i * 46}" text-anchor="end">${s}</text></g>`).join(''),
    },
  ],
};
