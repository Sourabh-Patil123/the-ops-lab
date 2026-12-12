// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const file = (x, y, t, s, del, hot) =>
  `<g class="pop" ${d(del)}><path d="M${x} ${y} L${x + 130} ${y} L${x + 150} ${y + 20} L${x + 150} ${y + 64} L${x} ${y + 64} Z" fill="${hot ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2"/><text class="h" x="${x + 75}" y="${y + 32}" text-anchor="middle">${t}</text><text class="s" x="${x + 75}" y="${y + 51}" text-anchor="middle">${s}</text></g>`;

export const helm: Lesson = {
  id: 'helm', t: 'Packaging with Helm', min: 9, lvl: 'Intermediate',
  will: ['See why raw YAML gets repetitive', 'Read a chart\'s structure', 'Template values into manifests', 'Install, upgrade and roll back releases', 'Override values per environment', 'Use public charts from repositories'],
  scenes: [
    {
      tag: 'SETUP', n: 'Why Helm', t: 'Copy-pasted YAML does not scale',
      stats: [['Files per app', '6'], ['Environments', '3'], ['Copies', '18'], ['With Helm', '1 chart + 3 values']],
      say: 'A real app needs a Deployment, Service, Ingress, ConfigMap, HPA and more. Multiply by dev, staging and production and you have dozens of nearly identical files, where a change must be made everywhere. Helm is the package manager for Kubernetes. You write the files once as templates, and supply the differences as values.',
      key: 'Helm = <b>templates + values</b>. One chart, many environments, no copy-paste.',
      cmd: '$ helm version\nversion.BuildInfo{Version:"v3.16.2"}',
      svg: () =>
        zone(20, 40, 330, 300, 'WITHOUT HELM', 0.1) + [0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5].map((c) => `<rect class="pop" ${d(0.2 + r * 0.15 + c * 0.04)} x="${45 + c * 48}" y="${80 + r * 80}" width="40" height="52" rx="5" fill="var(--card)" stroke="var(--line)"/>`).join('') + txt(185, 150 + r * 80, ['dev', 'staging', 'prod'][r], 's', 0.6 + r * 0.15)).join('') +
        zone(370, 40, 330, 300, 'WITH HELM', 1.2) + file(460, 80, 'chart', '6 templates', 1.4, true) + ['dev', 'staging', 'prod'].map((e, i) => node(388 + i * 102, 220, 92, 60, e, 'values', 1.8 + i * 0.15)).join(''),
    },
    {
      tag: 'CHART', n: 'Chart layout', t: 'What is inside a chart',
      stats: [['Chart.yaml', 'name, version'], ['values.yaml', 'defaults'], ['templates/', 'manifests'], ['Create', 'helm create']],
      say: 'A chart is just a folder. Chart dot yaml has the name and version. values dot yaml holds the default settings. The templates folder contains the Kubernetes manifests with placeholders. helm create makes a starter chart with all of this, which you then trim down to what your app needs.',
      key: '<b>Chart.yaml</b> (metadata) + <b>values.yaml</b> (defaults) + <b>templates/</b> (manifests with placeholders).',
      cmd: '$ helm create web\n$ tree web\nweb/\n├── Chart.yaml\n├── values.yaml\n└── templates/\n    ├── deployment.yaml\n    └── service.yaml',
      svg: () =>
        `<g class="pop"><rect x="40" y="40" width="250" height="300" rx="14" fill="var(--zone)" stroke="var(--line)"/><text class="h" x="60" y="70">web/</text></g>` +
        file(70, 90, 'Chart.yaml', 'name · version', 0.4) + file(70, 170, 'values.yaml', 'defaults', 0.7, true) + file(70, 250, 'templates/', 'deployment, service…', 1) +
        term(330, 60, 360, ['# Chart.yaml', 'name: web', 'version: 0.3.0      # chart', 'appVersion: "1.5"   # your app'], 1.4) +
        term(330, 210, 360, ['# values.yaml', 'replicaCount: 2', 'image: { tag: "1.5" }'], 1.8),
    },
    {
      tag: 'TEMPLATE', n: 'Templating', t: 'Values fill the templates',
      stats: [['Syntax', '{{ .Values.x }}'], ['Engine', 'Go templates'], ['Preview', 'helm template'], ['Output', 'plain YAML']],
      say: 'Templates are Kubernetes YAML with placeholders in double curly braces. dot Values dot replica count is replaced by the value from values dot yaml, or from your override. Helm renders the templates into plain YAML and sends it to the cluster. helm template shows the rendered output without installing anything, which is great for checking your work.',
      key: '<code>{{ .Values.replicaCount }}</code> becomes <code>2</code>. Run <code>helm template</code> to preview the final YAML.',
      cmd: '$ helm template web ./web --set replicaCount=3 | grep replicas\n  replicas: 3',
      svg: () =>
        term(20, 40, 360, ['# templates/deployment.yaml', 'replicas: {{ .Values.replicaCount }}', 'image: "web:{{ .Values.image.tag }}"'], 0.1) +
        node(20, 200, 300, 60, 'values.yaml', 'replicaCount: 2 · tag: "1.5"', 0.6, 'var(--cz)') +
        wire('M380 100 L420 150', 1) + wire('M320 230 L420 185', 1) + node(410, 140, 120, 60, 'helm', 'render', 1.2, 'var(--cz)') + wire('M530 170 L560 170', 1.5) +
        term(560, 120, 150, ['replicas: 2', 'image: "web:1.5"'], 1.7),
    },
    {
      tag: 'RELEASES', n: 'Releases', t: 'Install, upgrade, roll back',
      stats: [['Release', 'web-prod'], ['Revision', '3'], ['Upgrade', 'helm upgrade'], ['Undo', 'helm rollback']],
      say: 'Installing a chart creates a release, a named instance of it in the cluster. helm upgrade applies a new chart version or new values and records a new revision. If something breaks, helm rollback returns to any earlier revision. Many teams use helm upgrade dash dash install in CI, which installs the first time and upgrades after that.',
      key: 'A <b>release</b> = chart + values installed in a cluster. Every upgrade is a revision you can <b>roll back</b> to.',
      cmd: '$ helm upgrade --install web-prod ./web -f values-prod.yaml\n$ helm history web-prod\n$ helm rollback web-prod 2',
      svg: () =>
        [['rev 1', 'install · 1.4'], ['rev 2', 'upgrade · 1.5'], ['rev 3', 'upgrade · 1.6 ✕']].map(([r, s], i) => node(40 + i * 230, 100, 190, 70, r, s, 0.3 + i * 0.5, i === 2 ? 'var(--card)' : 'var(--cz)', i === 2 ? '#e5383b' : 'var(--c)') + (i ? wire(`M${40 + i * 230 - 40} 135 L${40 + i * 230} 135`, 0.2 + i * 0.5) : '')).join('') +
        `<path class="pop flow" ${d(1.8)} d="M595 170 Q460 280 365 170" fill="none" stroke="var(--c)" stroke-width="2.5"/>` + txt(480, 270, 'helm rollback web-prod 2', 'm', 2) +
        node(270, 300, 190, 50, 'rev 4 = copy of rev 2', '', 2.4, 'var(--cz)'),
    },
    {
      tag: 'ENVIRONMENTS', n: 'Overrides', t: 'One chart, values per environment',
      stats: [['Base', 'values.yaml'], ['Prod file', 'values-prod.yaml'], ['--set', 'one-off'], ['Order', 'last wins']],
      say: 'Keep defaults in values dot yaml and put only the differences in a small file per environment. Production might have five replicas, bigger resources and a real domain. Pass it with dash f. Later files and dash dash set flags override earlier ones. This keeps each environment\'s config short and easy to review.',
      key: 'Defaults in <code>values.yaml</code>, differences in <code>values-prod.yaml</code>. <b>Last value wins.</b>',
      cmd: '$ helm upgrade --install web ./web \\\n    -f values-prod.yaml \\\n    --set image.tag=1.5.2',
      svg: () =>
        file(40, 60, 'values.yaml', 'replicas: 2', 0.2) + txt(205, 100, '+', 'h', 0.5) + file(230, 60, 'values-prod', 'replicas: 5', 0.6, true) + txt(395, 100, '+', 'h', 0.9) + file(420, 60, '--set', 'tag=1.5.2', 1) +
        wire('M360 124 L360 200', 1.4) + node(240, 200, 240, 80, 'final values', 'replicas: 5 · tag: 1.5.2', 1.6, 'var(--cz)') + txt(360, 320, 'later sources override earlier ones', 's', 2),
    },
    {
      tag: 'REPOS', n: 'Public charts', t: 'Install common software in one line',
      stats: [['Hub', 'Artifact Hub'], ['Example', 'ingress-nginx'], ['Also', 'cert-manager, prometheus'], ['Pin', '--version']],
      say: 'You do not have to write charts for common tools. Projects like ingress nginx, cert manager and the Prometheus stack publish official charts. Add the repository, look at the default values, override what you need, and install. Always pin the chart version, so an upstream change does not surprise you on the next deploy.',
      key: 'Use official charts for common tools, and <b>pin <code>--version</code></b> so installs are repeatable.',
      cmd: '$ helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx\n$ helm show values ingress-nginx/ingress-nginx > defaults.yaml\n$ helm install ingress ingress-nginx/ingress-nginx --version 4.11.3 -n ingress --create-namespace',
      svg: () =>
        node(20, 150, 170, 70, 'Artifact Hub', 'chart repos', 0.1, 'var(--cz)') +
        [['ingress-nginx', 'traffic in'], ['cert-manager', 'TLS certs'], ['kube-prometheus-stack', 'monitoring'], ['external-secrets', 'secret sync']].map(([t, s], i) => wire(`M190 185 L300 ${70 + i * 80}`, 0.4 + i * 0.15) + node(300, 45 + i * 80, 240, 52, t, s, 0.6 + i * 0.2)).join('') +
        node(580, 150, 120, 70, 'your cluster', '', 1.6, 'var(--card)', 'var(--line)') + wire('M540 185 L580 185', 1.8),
    },
  ],
};
