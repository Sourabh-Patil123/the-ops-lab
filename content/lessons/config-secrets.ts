// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const podBox = (x, y, del, label = 'pod: web') =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="220" height="150" rx="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="${x + 110}" y="${y + 28}" text-anchor="middle">${label}</text></g>`;
const kv = (x, y, w, rows, del, dark = true) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${20 + rows.length * 24}" rx="10" fill="${dark ? '#0d1222' : 'var(--cz)'}" stroke="${dark ? 'none' : 'var(--c)'}" stroke-width="2"/>${rows.map((r, i) => `<text class="m" x="${x + 14}" y="${y + 30 + i * 24}" style="font-size:12.5px;fill:${dark ? '#d6e2ff' : 'var(--ink)'}">${r}</text>`).join('')}</g>`;

export const configSecrets: Lesson = {
  id: 'config-secrets', t: 'ConfigMaps and Secrets', min: 8, lvl: 'Intermediate',
  will: ['Keep config out of the image', 'Create a ConfigMap', 'Inject config as env vars or files', 'Store passwords in Secrets', 'Know that base64 is not encryption', 'Use an external secret manager'],
  scenes: [
    {
      tag: 'SETUP', n: 'Why', t: 'Same image, different config per environment',
      stats: [['Image', 'web:1.5 (one)'], ['Envs', 'dev · staging · prod'], ['Config', 'outside image'], ['Rebuilds', 'none']],
      say: 'You want to build one image and run it everywhere. What changes between dev, staging and production is configuration: database URLs, feature flags, log levels, passwords. Baking those into the image means rebuilding for each environment and leaking secrets into registries. Kubernetes keeps config outside the image in ConfigMaps and Secrets.',
      key: '<b>Build once, configure per environment.</b> Config lives in ConfigMaps and Secrets, not in the image.',
      cmd: '$ kubectl get configmap,secret -n prod\nconfigmap/web-config   3\nsecret/web-db          2',
      svg: () =>
        node(260, 30, 200, 60, 'web:1.5', 'one image', 0.1, 'var(--cz)') +
        [['dev', 'LOG_LEVEL=debug'], ['staging', 'LOG_LEVEL=info'], ['prod', 'LOG_LEVEL=warn']].map(([e, c], i) => wire(`M360 90 L${130 + i * 230} 160`, 0.4) + zone(40 + i * 230, 160, 190, 170, e.toUpperCase(), 0.6 + i * 0.2) + kv(55 + i * 230, 200, 160, [c, 'DB=' + e + '-db'], 0.8 + i * 0.2, false)).join(''),
    },
    {
      tag: 'CONFIGMAP', n: 'ConfigMap', t: 'A ConfigMap holds plain settings',
      stats: [['Kind', 'ConfigMap'], ['Keys', '3'], ['Max size', '1 MiB'], ['Secret?', 'no']],
      say: 'A ConfigMap is a set of keys and values, or whole files, for non secret settings. You can write it as YAML or create it from a file or literal values. It lives in a namespace, and any Pod in that namespace can use it. Keep it small, it is not a database.',
      key: 'ConfigMap = <b>non-secret</b> key/value pairs or files. Create from YAML, <code>--from-literal</code> or <code>--from-file</code>.',
      cmd: '$ kubectl create configmap web-config \\\n    --from-literal=LOG_LEVEL=warn \\\n    --from-file=nginx.conf',
      svg: () =>
        term(30, 40, 360, ['apiVersion: v1', 'kind: ConfigMap', 'metadata: { name: web-config }', 'data:', '  LOG_LEVEL: warn', '  FEATURE_SEARCH: "true"', '  nginx.conf: |', '    server { listen 80; … }'], 0.1) +
        node(450, 70, 240, 56, 'LOG_LEVEL', 'warn', 0.8, 'var(--cz)') + node(450, 145, 240, 56, 'FEATURE_SEARCH', '"true"', 1, 'var(--cz)') + node(450, 220, 240, 56, 'nginx.conf', 'a whole file', 1.2, 'var(--cz)'),
    },
    {
      tag: 'INJECT', n: 'Use it', t: 'Inject as environment variables or files',
      stats: [['envFrom', 'all keys → env'], ['volume', 'keys → files'], ['Env update', 'needs restart'], ['File update', '~1 min, live']],
      say: 'A Pod can use a ConfigMap in two ways. As environment variables, either one key at a time or all keys with env from. Or as a volume, where each key becomes a file in a folder. Environment variables are fixed when the container starts, so you must restart Pods to pick up changes. Mounted files update automatically after a short delay.',
      key: '<b>env</b> = simple, needs a restart to update. <b>Volume</b> files = update live (if the app re-reads them).',
      cmd: 'envFrom:\n- configMapRef: { name: web-config }\nvolumeMounts:\n- { name: cfg, mountPath: /etc/nginx/conf.d }\n$ kubectl rollout restart deploy/web',
      svg: () =>
        node(20, 150, 170, 70, 'web-config', 'ConfigMap', 0.1, 'var(--cz)') +
        wire('M190 170 L300 110', 0.5) + wire('M190 200 L300 270', 0.9) + txt(245, 120, 'envFrom', 'm', 0.5) + txt(245, 270, 'volume', 'm', 0.9) +
        podBox(300, 40, 0.3, 'container env') + kv(320, 80, 180, ['LOG_LEVEL=warn', 'FEATURE_SEARCH=true'], 0.7) +
        podBox(300, 210, 0.6, '/etc/nginx/conf.d/') + kv(320, 250, 180, ['nginx.conf'], 1.1) +
        txt(620, 115, 'restart to update', 's', 1.4) + txt(620, 285, 'updates live', 's', 1.6),
    },
    {
      tag: 'SECRETS', n: 'Secrets', t: 'Secrets hold passwords, keys and tokens',
      stats: [['Kind', 'Secret'], ['Type', 'Opaque'], ['Stored as', 'base64'], ['RBAC', 'restrict get']],
      say: 'A Secret works like a ConfigMap but is meant for sensitive data: database passwords, API keys, TLS certificates. Kubernetes keeps them separate so you can lock them down with access rules, avoid printing them in logs, and keep them in memory rather than on disk on the node. Pods use them the same two ways, as env vars or mounted files.',
      key: 'Secrets are for <b>sensitive</b> values. Lock them down with <b>RBAC</b>, and prefer mounting as files.',
      cmd: '$ kubectl create secret generic web-db \\\n    --from-literal=DB_PASSWORD=\'s3cr3t!\'\nenv:\n- name: DB_PASSWORD\n  valueFrom: { secretKeyRef: { name: web-db, key: DB_PASSWORD } }',
      svg: () =>
        `<g class="pop"><rect x="40" y="110" width="200" height="150" rx="14" fill="var(--cz)" stroke="var(--c)" stroke-width="3"/><rect x="100" y="70" width="80" height="60" rx="30" fill="none" stroke="var(--c)" stroke-width="8"/><text class="h" x="140" y="200" text-anchor="middle">web-db</text><text class="s" x="140" y="222" text-anchor="middle">Secret</text></g>` +
        wire('M240 185 L330 185', 0.6) + podBox(330, 110, 0.8) + kv(350, 150, 180, ['DB_PASSWORD=••••••'], 1.1) +
        node(590, 60, 110, 56, 'RBAC', 'who can read', 1.4, 'var(--card)', 'var(--line)') + node(590, 260, 110, 56, 'tmpfs', 'not on disk', 1.6, 'var(--card)', 'var(--line)'),
    },
    {
      tag: 'WARNING', n: 'base64 ≠ encrypted', t: 'base64 is not encryption',
      stats: [['Encoding', 'base64'], ['Decode', '1 command'], ['etcd at rest', 'enable encryption'], ['In git', 'never plain']],
      say: 'Look inside a Secret and the values are base64 encoded. That is just encoding, not encryption, and anyone can decode it in one command. So never commit Secret YAML to git as is. Turn on encryption at rest for etcd, restrict who can read Secrets, and use a tool like Sealed Secrets or SOPS if they must live in git.',
      key: '<b>base64 is not security.</b> Anyone with read access can decode it. Encrypt at rest and keep Secrets out of git.',
      cmd: '$ kubectl get secret web-db -o jsonpath="{.data.DB_PASSWORD}"\nczNjcjN0IQ==\n$ echo czNjcjN0IQ== | base64 -d\ns3cr3t!',
      svg: () =>
        node(40, 120, 200, 70, 'czNjcjN0IQ==', 'stored in the Secret', 0.2, 'var(--card)', 'var(--line)') + wire('M240 155 L330 155', 0.6) + txt(285, 142, 'base64 -d', 'm', 0.6) +
        node(330, 120, 200, 70, 's3cr3t!', 'plain password', 1, 'var(--card)', '#e5383b') +
        `<g class="pop" ${d(1.6)}><rect x="40" y="250" width="640" height="70" rx="14" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="360" y="280" text-anchor="middle">Encrypt etcd at rest · RBAC · Sealed Secrets or SOPS for git</text><text class="s" x="360" y="302" text-anchor="middle">base64 only makes binary data safe to store as text</text></g>`,
    },
    {
      tag: 'EXTERNAL', n: 'Secret managers', t: 'Keep the real secrets in a secret manager',
      stats: [['Source', 'AWS Secrets Manager'], ['Sync', 'External Secrets Operator'], ['Refresh', '1 h'], ['In git', 'only a reference']],
      say: 'Many teams keep the real values in a dedicated secret manager like AWS Secrets Manager, HashiCorp Vault or Google Secret Manager. The External Secrets Operator reads them and creates normal Kubernetes Secrets, refreshing them on a schedule. Git only contains a reference saying which secret to fetch, so passwords never touch the repository and rotation happens in one place.',
      key: 'Store secrets in a <b>secret manager</b>; sync them into the cluster. Git holds <b>references, not values</b>.',
      cmd: 'kind: ExternalSecret\nspec:\n  secretStoreRef: { name: aws, kind: ClusterSecretStore }\n  data:\n  - secretKey: DB_PASSWORD\n    remoteRef: { key: prod/web/db, property: password }',
      svg: () =>
        node(20, 150, 170, 70, 'AWS Secrets Manager', 'prod/web/db', 0.1, 'var(--cz)') + wire('M190 185 L270 185', 0.5) +
        node(270, 150, 180, 70, 'External Secrets', 'operator · every 1 h', 0.7) + wire('M450 185 L520 185', 1.1) +
        node(520, 150, 170, 70, 'Secret: web-db', 'created for you', 1.3, 'var(--cz)') +
        node(270, 290, 180, 56, 'git: ExternalSecret', 'reference only', 1.7, 'var(--card)', 'var(--line)') + wire('M360 290 L360 220', 1.9) +
        dot('M190 185 L270 185 L450 185 L520 185', 2, 'var(--c)', 2, 6),
    },
  ],
};
