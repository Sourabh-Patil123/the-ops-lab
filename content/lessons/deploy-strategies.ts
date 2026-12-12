// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const srv = (x, y, v, del, extra = '') => {
  const col = v === 'v2' ? 'var(--c)' : v === 'bad' ? '#e5383b' : 'var(--mute)';
  return `<g class="pop" ${d(del)}${extra}><rect x="${x}" y="${y}" width="64" height="46" rx="9" fill="${col}"/><text x="${x + 32}" y="${y + 28}" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">${v === 'bad' ? 'v2 ✕' : v}</text></g>`;
};
const users = () => node(20, 160, 120, 60, 'Users', '', 0.1, 'var(--card)', 'var(--line)') + wire('M140 190 L200 190', 0.3);

export const deployStrategies: Lesson = {
  id: 'deploy-strategies', t: 'Blue-Green and Canary Deploys', min: 9, lvl: 'Intermediate',
  will: ['Know why "stop, copy, start" is risky', 'Compare recreate and rolling', 'Switch instantly with blue-green', 'Test on a few users with a canary', 'Decouple deploy from release with flags', 'Pick a strategy for your app'],
  scenes: [
    {
      tag: 'SETUP', n: 'The risk', t: 'Every deploy is a moment of risk',
      stats: [['Recreate', 'downtime'], ['Rolling', 'gradual'], ['Blue-green', 'instant switch'], ['Canary', 'small % first']],
      say: 'The simplest deploy stops the old version and starts the new one. That is called recreate, and users see downtime, and if the new version is broken, everyone is hit at once. Better strategies keep the old version serving while the new one proves itself, and make it fast to go back. Let us compare them.',
      key: 'Good strategies keep <b>old serving while new proves itself</b>, and make <b>rollback fast</b>.',
      cmd: 'strategy:\n  type: Recreate      # downtime\n  # type: RollingUpdate (Kubernetes default)',
      svg: () =>
        [['Recreate', 'all down, all up', '#e5383b'], ['Rolling', 'one by one', 'var(--c)'], ['Blue-green', 'switch all at once', 'var(--c)'], ['Canary', '5% → 25% → 100%', 'var(--c)']].map(([t, s, c], i) =>
          `<g class="pop" ${d(0.2 + i * 0.3)}><rect x="${30 + i * 170}" y="100" width="150" height="160" rx="14" fill="var(--card)" stroke="${c}" stroke-width="2.5"/><text class="h" x="${105 + i * 170}" y="140" text-anchor="middle">${t}</text><text class="s" x="${105 + i * 170}" y="164" text-anchor="middle">${s}</text><text x="${105 + i * 170}" y="222" text-anchor="middle" style="font:700 22px 'Space Grotesk',Inter,sans-serif;fill:${c}">${['risky', 'safe', 'instant', 'safest'][i]}</text></g>`).join(''),
    },
    {
      tag: 'ROLLING', n: 'Rolling', t: 'Rolling: replace servers a few at a time',
      stats: [['Batch', '1 server'], ['Capacity', 'kept'], ['Two versions', 'live at once'], ['Rollback', 'roll forward/back']],
      say: 'A rolling deploy replaces servers in small batches. Capacity stays up and there is no downtime, which is why it is the Kubernetes default. The catch is that for a while, both versions serve users at the same time, so the new version must be compatible with the old one, for example with database changes.',
      key: 'Rolling = no downtime, but <b>v1 and v2 run together</b> for a while, so changes must be backward compatible.',
      cmd: '$ kubectl rollout status deploy/web\nWaiting for rollout to finish: 2 of 4 updated replicas are available…',
      svg: () => users() + node(200, 160, 120, 60, 'LB', '', 0.2, 'var(--cz)') +
        ['v1 v1 v1 v1', 'v2 v1 v1 v1', 'v2 v2 v1 v1', 'v2 v2 v2 v2'].map((row, r) => row.split(' ').map((v, i) => srv(380 + i * 76, 50 + r * 76, v, 0.4 + r * 0.6 + i * 0.03)).join('')).join('') +
        wire('M320 190 L380 190', 0.3),
    },
    {
      tag: 'BLUE-GREEN', n: 'Blue-green', t: 'Blue-green: build the new world, then flip',
      stats: [['Blue', 'v1 live'], ['Green', 'v2 tested'], ['Switch', 'seconds'], ['Rollback', 'flip back']],
      say: 'Blue green runs two full environments. Blue serves users on version one. You deploy version two to green, which gets no user traffic, and test it properly. When happy, you switch the load balancer or DNS to green in one step. If anything goes wrong, flip back to blue instantly. The cost is running double capacity during the switch.',
      key: 'Blue-green = <b>instant switch and instant rollback</b>, at the cost of <b>double capacity</b> during release.',
      cmd: '$ aws elbv2 modify-listener --listener-arn $L \\\n    --default-actions Type=forward,TargetGroupArn=$GREEN',
      svg: () => users() + node(200, 150, 140, 80, 'Load balancer', 'points to…', 0.2, 'var(--cz)') +
        zone(400, 30, 300, 140, 'BLUE · v1', 0.4) + [0, 1, 2].map((i) => srv(430 + i * 86, 80, 'v1', 0.5)).join('') +
        zone(400, 210, 300, 140, 'GREEN · v2', 0.7) + [0, 1, 2].map((i) => srv(430 + i * 86, 260, 'v2', 0.8 + i * 0.1)).join('') +
        `<path class="pop" ${d(0.3)} d="M340 180 L400 100" stroke="var(--c)" stroke-width="3"><animate attributeName="d" values="M340 180 L400 100;M340 180 L400 100;M340 200 L400 280" keyTimes="0;.6;1" dur="2.5s" begin="1.2s" fill="freeze"/></path>` + txt(370, 375, 'one switch: blue → green', 'h', 2.8),
    },
    {
      tag: 'CANARY', n: 'Canary', t: 'Canary: let a few users try it first',
      stats: [['Step 1', '5%'], ['Step 2', '25%'], ['Step 3', '100%'], ['Auto-abort', 'error rate > 1%']],
      say: 'A canary sends a small share of real traffic, say five percent, to the new version while everyone else stays on the old one. You watch error rates and latency. If the canary is healthy, increase to twenty five percent, then all. If errors rise, route everything back. Tools like Argo Rollouts or Flagger automate the steps and the abort.',
      key: 'Canary = <b>real traffic, small blast radius</b>. Promote on good metrics, abort automatically on bad ones.',
      cmd: 'steps:\n- setWeight: 5\n- pause: { duration: 10m }\n- setWeight: 25\n- pause: { duration: 10m }\n- setWeight: 100',
      svg: () => users() + node(200, 150, 140, 80, 'Load balancer', 'weights', 0.2, 'var(--cz)') +
        [5, 25, 100].map((p, i) => `<g class="pop" ${d(0.6 + i * 0.8)}><text class="h" x="400" y="${80 + i * 100}">${p}%</text><rect x="460" y="${60 + i * 100}" width="240" height="28" rx="6" fill="var(--mute)"/><rect class="grow" style="animation-delay:${0.7 + i * 0.8}s" x="460" y="${60 + i * 100}" width="${2.4 * p}" height="28" rx="6" fill="var(--c)"/><text class="s" x="460" y="${110 + i * 100}">${['watch errors 10 min', 'still healthy, widen', 'fully released'][i]}</text></g>`).join('') +
        wire('M340 190 L390 190', 0.4),
    },
    {
      tag: 'FLAGS', n: 'Feature flags', t: 'Feature flags: deploy is not release',
      stats: [['Deployed', 'Monday'], ['Released', 'Thursday'], ['Who sees it', 'staff → 10% → all'], ['Turn off', '1 click']],
      say: 'Feature flags wrap new code in an if statement controlled from outside the app. You can deploy the code on Monday with the flag off, turn it on for staff, then ten percent of users, then everyone, without deploying again. If it misbehaves, flip it off in seconds. This separates the technical act of deploying from the business decision to release.',
      key: '<b>Deploy</b> ships code; <b>release</b> turns it on. Flags let you release gradually and switch off instantly.',
      cmd: 'if (flags.isEnabled("new-checkout", user)) {\n  return newCheckout(cart);\n}\nreturn oldCheckout(cart);',
      svg: () =>
        node(30, 150, 160, 70, 'app v2', 'code deployed', 0.1, 'var(--cz)') + wire('M190 185 L270 185', 0.4) +
        `<g class="pop" ${d(0.6)}><rect x="270" y="140" width="160" height="90" rx="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="350" y="172" text-anchor="middle">new-checkout</text><rect x="320" y="188" width="60" height="28" rx="14" fill="var(--c)"/><circle cx="366" cy="202" r="10" fill="#fff"/></g>` +
        [['staff', 'on'], ['10% of users', 'on'], ['everyone else', 'off']].map(([t, s], i) => wire(`M430 185 L500 ${90 + i * 95}`, 1 + i * 0.2) + node(500, 62 + i * 95, 200, 56, t, 'flag ' + s, 1.2 + i * 0.2, s === 'on' ? 'var(--cz)' : 'var(--card)', s === 'on' ? 'var(--c)' : 'var(--line)')).join(''),
    },
    {
      tag: 'CHOOSE', n: 'Choosing', t: 'Which strategy should you use?',
      stats: [['Most apps', 'rolling'], ['Big risky change', 'canary'], ['Instant rollback', 'blue-green'], ['Always', 'flags + monitoring']],
      say: 'Start with rolling deploys, they are free in Kubernetes and good enough for most services. Add canaries for high traffic or risky changes, where a small blast radius matters. Use blue green when you need an instant, all or nothing switch, like a big migration. Whatever you pick, pair it with feature flags and good monitoring, because you cannot roll back what you cannot see.',
      key: 'Default <b>rolling</b>, add <b>canary</b> for risk, <b>blue-green</b> for instant switch. Always <b>monitor</b>.',
      cmd: '# Kubernetes tools\nArgo Rollouts · Flagger  →  canary + blue-green with automatic analysis',
      svg: () =>
        node(250, 30, 220, 60, 'How risky is the change?', '', 0.2, 'var(--cz)') +
        [['Low', 'rolling update'], ['High, need data', 'canary'], ['Need instant flip', 'blue-green']].map(([q, a], i) => wire(`M360 90 L${130 + i * 230} 160`, 0.5 + i * 0.2) + txt(130 + i * 230, 150, q, 's', 0.6 + i * 0.2) + node(40 + i * 230, 170, 180, 60, a, '', 0.8 + i * 0.2)).join('') +
        `<g class="pop" ${d(1.8)}><rect x="40" y="280" width="640" height="46" rx="23" fill="var(--c)"/><text x="360" y="309" text-anchor="middle" style="fill:#fff;font-weight:600">always: feature flags + dashboards + alerts</text></g>`,
    },
  ],
};
