// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

export const gitops: Lesson = {
  id: 'gitops', t: 'GitOps with Argo CD', min: 10, lvl: 'Intermediate',
  will: ['Explain push vs pull deployments', 'Keep desired state in a config repo', 'Install and use Argo CD', 'See drift detection and self-healing', 'Promote between environments with PRs', 'Roll back with git revert'],
  scenes: [
    {
      tag: 'SETUP', n: 'Push vs pull', t: 'CI pushing to the cluster vs the cluster pulling from git',
      stats: [['Push model', 'CI has cluster creds'], ['Pull model', 'agent in cluster'], ['Source of truth', 'git'], ['Tool', 'Argo CD · Flux']],
      say: 'In a classic pipeline, CI runs kubectl apply and pushes changes into the cluster, so your CI system needs powerful cluster credentials. GitOps flips it. An agent running inside the cluster watches a git repository and pulls changes in, making the cluster match what git says. Git becomes the single source of truth for what is deployed.',
      key: '<b>GitOps</b>: the cluster <b>pulls</b> its desired state from git. CI never needs cluster admin credentials.',
      cmd: '# push model\n$ kubectl apply -f k8s/   # from CI, with a cluster token\n# GitOps: CI only commits to git; Argo CD applies',
      svg: () =>
        zone(20, 40, 330, 300, 'PUSH', 0.1) + node(50, 80, 120, 56, 'CI', 'kubectl apply', 0.3) + wire('M170 108 L230 230', 0.6) + node(200, 230, 130, 70, 'cluster', '', 0.7, 'var(--card)', 'var(--line)') + txt(200, 320, 'CI holds admin token', 's', 0.9) +
        zone(370, 40, 330, 300, 'PULL (GitOps)', 1.2) + node(400, 80, 120, 56, 'git repo', 'desired state', 1.4, 'var(--cz)') +
        `<g class="pop" ${d(1.6)}><rect x="530" y="200" width="150" height="110" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="605" y="226" text-anchor="middle">cluster</text></g>` + node(545, 240, 120, 50, 'Argo CD', 'watches git', 1.8, 'var(--cz)') +
        `<path class="pop flow" ${d(2)} d="M600 240 Q600 108 520 108" fill="none" stroke="var(--c)" stroke-width="2.2"/>` + txt(625, 160, 'pull', 'm', 2),
    },
    {
      tag: 'REPOS', n: 'Two repos', t: 'App code repo and config repo',
      stats: [['App repo', 'source + Dockerfile'], ['Config repo', 'manifests / Helm values'], ['CI writes', 'image tag'], ['Argo reads', 'config repo']],
      say: 'Most teams split it into two repositories. The app repo has source code; its CI builds and pushes an image. The config repo holds the Kubernetes manifests or Helm values for each environment. The last CI step opens a commit or pull request in the config repo that bumps the image tag. Argo CD watches only the config repo.',
      key: 'CI ends by <b>committing the new image tag</b> to the config repo. That commit <b>is</b> the deployment.',
      cmd: '# last CI step\n$ yq -i \'.image.tag = "1.6"\' envs/prod/values.yaml\n$ git commit -am "web: deploy 1.6" && git push',
      svg: () =>
        node(20, 60, 170, 64, 'app repo', 'source code', 0.1) + wire('M190 92 L260 92', 0.4) + node(260, 60, 150, 64, 'CI', 'build + test', 0.6) + wire('M410 92 L480 92', 0.9) + node(480, 60, 220, 64, 'registry', 'web:1.6', 1.1, 'var(--cz)') +
        wire('M335 124 L335 220', 1.4) + txt(420, 175, 'commit: image.tag 1.6', 'm', 1.4) +
        node(240, 220, 190, 70, 'config repo', 'envs/prod/values.yaml', 1.6, 'var(--cz)') + wire('M430 255 L520 255', 2) + node(520, 220, 180, 70, 'Argo CD', 'syncs cluster', 2.2),
    },
    {
      tag: 'SYNC', n: 'Sync', t: 'Argo CD keeps the cluster in sync',
      stats: [['Status', 'Synced · Healthy'], ['Poll', '3 min (or webhook)'], ['App', 'web-prod'], ['Diff', 'shown in UI']],
      say: 'You tell Argo CD about an application: which repo, which folder, which cluster and namespace. It compares what git says with what is actually running. If they differ, the app shows OutOfSync, and with auto sync on, Argo CD applies the change. Its web UI shows every resource, its health and the exact diff.',
      key: 'Argo CD continuously compares <b>git (desired)</b> with <b>cluster (live)</b> and applies the difference.',
      cmd: 'kind: Application\nspec:\n  source: { repoURL: https://github.com/team/config, path: envs/prod }\n  destination: { server: https://kubernetes.default.svc, namespace: web }\n  syncPolicy: { automated: { prune: true, selfHeal: true } }',
      svg: () =>
        node(30, 150, 170, 80, 'git', 'image: web:1.6', 0.1, 'var(--cz)') + node(520, 150, 170, 80, 'cluster', 'running web:1.5', 0.3) +
        node(270, 140, 180, 100, 'Argo CD', 'compare', 0.5, 'var(--card)') + wire('M200 190 L270 190', 0.7) + wire('M450 190 L520 190', 0.7) +
        `<g class="pop" ${d(1.1)}><rect x="280" y="270" width="160" height="36" rx="18" fill="#e0a100"/><text x="360" y="293" text-anchor="middle" style="fill:#fff;font-weight:600">OutOfSync</text></g>` +
        `<g class="pop" ${d(2.2)}><rect x="280" y="270" width="160" height="36" rx="18" fill="#12a150"/><text x="360" y="293" text-anchor="middle" style="fill:#fff;font-weight:600">Synced · Healthy</text></g>` +
        dot('M450 190 L520 190', 1, 'var(--c)', 1.5, 6) + txt(605, 260, '→ web:1.6', 'm', 2.2),
    },
    {
      tag: 'DRIFT', n: 'Self-heal', t: 'Manual changes get reverted',
      stats: [['Someone ran', 'kubectl scale --replicas=1'], ['Detected', 'seconds'], ['selfHeal', 'restores 3'], ['Audit', 'git log']],
      say: 'Someone fixes something by hand with kubectl, say scaling the app down to one replica. The cluster now differs from git, which is called drift. With self heal on, Argo CD notices and puts it back to what git says. Every real change must go through git, which gives you review, history and an audit trail for free.',
      key: '<b>selfHeal</b> undoes manual drift. If it is not in git, it does not stay in the cluster.',
      cmd: '$ kubectl scale deploy/web --replicas=1   # manual change\n# seconds later Argo CD: "web is OutOfSync" → synced back to 3',
      svg: () =>
        node(30, 60, 200, 60, 'git: replicas 3', '', 0.1, 'var(--cz)') +
        `<g class="pop" ${d(0.4)}><rect x="300" y="40" width="400" height="140" rx="14" fill="var(--card)" stroke="var(--line)"/><text class="h" x="320" y="66">cluster</text></g>` +
        [0, 1, 2].map((i) => `<g class="pop" ${d(0.5)}><rect x="${330 + i * 120}" y="90" width="90" height="60" rx="10" fill="var(--c)"/><text x="${375 + i * 120}" y="125" text-anchor="middle" style="fill:#fff;font-weight:600">pod</text></g>`).join('') +
        term(30, 220, 320, ['$ kubectl scale … --replicas=1'], 1) +
        `<g class="pop" ${d(1.4)}><rect x="450" y="90" width="210" height="60" rx="10" fill="var(--card)" stroke="#e5383b" stroke-width="2" stroke-dasharray="6 4"/><text x="555" y="125" text-anchor="middle" style="fill:#e5383b;font-weight:600">2 pods removed</text></g>` +
        `<g class="pop" ${d(2.4)}><rect x="445" y="85" width="220" height="70" rx="12" fill="var(--c)"/><text x="555" y="125" text-anchor="middle" style="fill:#fff;font-weight:600">restored by Argo CD</text></g>` + txt(500, 240, 'drift → self-heal', 'h', 2.4),
    },
    {
      tag: 'PROMOTE', n: 'Promotion', t: 'Promote between environments with pull requests',
      stats: [['dev', 'auto'], ['staging', 'auto'], ['prod', 'PR + approval'], ['History', 'every deploy is a commit']],
      say: 'Each environment is just a folder or branch in the config repo. New versions can flow to dev and staging automatically. Promoting to production is a pull request that changes the tag in the prod folder. It gets reviewed and approved like code, and merging it is the deployment. Your deploy history is simply the git log.',
      key: 'Production deploys are <b>reviewed pull requests</b>. The git log is your <b>deployment history</b>.',
      cmd: '$ git log --oneline envs/prod\n7c1e2aa web: deploy 1.6 (#212)\n3b9d0f1 web: deploy 1.5 (#198)',
      svg: () =>
        [['dev', 'auto · 1.6'], ['staging', 'auto · 1.6'], ['prod', 'PR #212 · 1.6']].map(([e, s], i) => node(40 + i * 230, 120, 180, 80, 'envs/' + e, s, 0.3 + i * 0.5, i === 2 ? 'var(--cz)' : 'var(--card)') + (i ? wire(`M${40 + i * 230 - 50} 160 L${40 + i * 230} 160`, 0.2 + i * 0.5) : '')).join('') +
        `<g class="pop" ${d(1.8)}><rect x="500" y="230" width="180" height="40" rx="10" fill="#12a150"/><text x="590" y="256" text-anchor="middle" style="fill:#fff;font-weight:600">approved · merged</text></g>`,
    },
    {
      tag: 'ROLLBACK', n: 'Rollback', t: 'Roll back with git revert',
      stats: [['Bad release', '1.6'], ['Command', 'git revert'], ['Time', '~1 min'], ['Recorded', 'yes']],
      say: 'Rolling back is the same as any other change: revert the commit in the config repo. Argo CD sees git now says version one point five again and syncs the cluster back. It is fast, it is reviewed if you want it to be, and it leaves a record of what happened and why. No one needs special access to the cluster at two in the morning.',
      key: 'Rollback = <code>git revert</code> in the config repo. Same path as every change, fully recorded.',
      cmd: '$ git revert 7c1e2aa\n$ git push\n# Argo CD syncs web back to 1.5',
      svg: () =>
        [['1.5', 'deployed'], ['1.6', 'errors ✕'], ['revert', 'back to 1.5']].map(([t, s], i) => `<g class="pop" ${d(0.3 + i * 0.6)}><circle cx="${140 + i * 220}" cy="160" r="34" fill="${i === 1 ? '#e5383b' : i === 2 ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3"/><text x="${140 + i * 220}" y="166" text-anchor="middle" style="font-weight:700;fill:${i ? '#fff' : 'var(--ink)'}">${t}</text><text class="s" x="${140 + i * 220}" y="224" text-anchor="middle">${s}</text></g>` + (i ? `<line class="pop" ${d(0.2 + i * 0.6)} x1="${140 + i * 220 - 186}" y1="160" x2="${140 + i * 220 - 34}" y2="160" stroke="var(--c)" stroke-width="3"/>` : '')).join('') +
        txt(360, 300, 'Argo CD syncs the cluster to match git', 'h', 2),
    },
  ],
};
