// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

export const alerting: Lesson = {
  id: 'alerting', t: 'Alerts that Matter', min: 8, lvl: 'Intermediate',
  will: ['Alert on symptoms, not causes', 'Write a Prometheus alert rule', 'Route, group and silence with Alertmanager', 'Define SLIs and SLOs', 'Alert on error budget burn rate', 'Write a runbook for every page'],
  scenes: [
    {
      tag: 'SETUP', n: 'Symptoms', t: 'Page on what users feel, not on every cause',
      stats: [['Page for', 'errors, latency, down'], ['Ticket for', 'disk 80%, cert in 14 d'], ['Ignore', 'CPU 90% alone'], ['Goal', 'every page is actionable']],
      say: 'Too many alerts and people stop reading them, which is called alert fatigue. Page a human only for symptoms users feel: the site is down, errors are high, pages are slow. Causes, like high CPU on one node, may or may not matter, so put them on dashboards or send them as low priority tickets. Every page should be urgent, actionable and real.',
      key: '<b>Page on symptoms</b> (errors, latency, availability). Causes go to <b>dashboards or tickets</b>.',
      cmd: 'severity: page    → wakes someone up\nseverity: ticket  → fix during working hours\nseverity: info    → dashboard only',
      svg: () =>
        zone(20, 40, 220, 300, 'PAGE NOW', 0.1) + ['error rate > 2%', 'p95 > 1 s for 10 min', 'site down'].map((t, i) => node(35, 80 + i * 80, 190, 56, t, 'users feel it', 0.3 + i * 0.15, 'var(--cz)')).join('') +
        zone(250, 40, 220, 300, 'TICKET', 0.8) + ['disk 80% in 3 days', 'cert expires in 14 d', 'backup took 2× longer'].map((t, i) => node(265, 80 + i * 80, 190, 56, t, 'fix this week', 1 + i * 0.15)).join('') +
        zone(480, 40, 220, 300, 'DASHBOARD ONLY', 1.5) + ['CPU 90% one node', 'GC pauses', 'pod restarted once'].map((t, i) => node(495, 80 + i * 80, 190, 56, t, 'context', 1.7 + i * 0.15, 'var(--card)', 'var(--line)')).join(''),
    },
    {
      tag: 'RULES', n: 'Alert rules', t: 'A Prometheus alert rule',
      stats: [['expr', 'error ratio > 2%'], ['for', '10m'], ['labels', 'severity: page'], ['States', 'pending → firing']],
      say: 'An alert rule is a PromQL expression plus a duration. Prometheus evaluates it every so often. When the expression becomes true the alert is pending, and only if it stays true for the whole for duration, here ten minutes, does it start firing. That stops short blips from waking people. Labels set severity, and annotations carry a summary and a runbook link.',
      key: '<code>expr</code> + <code>for:</code> avoids flapping. Always add a <b>summary</b> and a <b>runbook_url</b>.',
      cmd: '- alert: HighErrorRate\n  expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.02\n  for: 10m\n  labels: { severity: page }\n  annotations:\n    summary: "web 5xx above 2%"\n    runbook_url: https://runbooks.example.com/web-5xx',
      svg: () =>
        `<g class="pop"><line x1="60" y1="300" x2="680" y2="300" stroke="var(--line)" stroke-width="2"/><line x1="60" y1="160" x2="680" y2="160" stroke="#e5383b" stroke-width="2" stroke-dasharray="6 5"/><text class="s" x="680" y="150" text-anchor="end" style="fill:#e5383b;font-weight:600">threshold 2%</text></g>` +
        `<polyline class="pop" ${d(0.3)} points="60,270 120,260 170,140 200,250 260,255 320,240 360,130 420,120 480,110 540,115 600,105 680,110" fill="none" stroke="var(--c)" stroke-width="3"/>` +
        txt(170, 120, 'blip: ignored', 's', 0.8) + `<g class="pop" ${d(1.2)}><rect x="360" y="320" width="100" height="26" rx="13" fill="#e0a100"/><text x="410" y="338" text-anchor="middle" style="fill:#fff;font-size:12px;font-weight:600">pending</text></g>` +
        `<g class="pop" ${d(1.8)}><rect x="540" y="320" width="140" height="26" rx="13" fill="#e5383b"/><text x="610" y="338" text-anchor="middle" style="fill:#fff;font-size:12px;font-weight:600">firing after 10m</text></g>`,
    },
    {
      tag: 'ROUTING', n: 'Alertmanager', t: 'Alertmanager groups, routes and silences',
      stats: [['Grouped', '40 alerts → 1 message'], ['Route', 'team label'], ['Receivers', 'PagerDuty · Slack'], ['Silence', 'during maintenance']],
      say: 'Prometheus sends firing alerts to Alertmanager, which decides who hears about them. It groups related alerts, so forty pods failing becomes one notification. It routes by labels, for example severity page to PagerDuty and team payments to the payments Slack channel. It suppresses lower alerts when a bigger one is already firing, and silences let you mute alerts during planned work.',
      key: 'Alertmanager: <b>group</b> (fewer messages), <b>route</b> (right team), <b>inhibit</b> and <b>silence</b> (less noise).',
      cmd: 'route:\n  group_by: [alertname, service]\n  receiver: slack-default\n  routes:\n  - matchers: [severity="page"]\n    receiver: pagerduty-oncall',
      svg: () =>
        [0, 1, 2, 3, 4].map((i) => node(20, 30 + i * 62, 150, 48, 'PodDown', `web-${i + 1}`, 0.1 + i * 0.08, 'var(--card)', '#e5383b') + wire(`M170 ${54 + i * 62} L260 180`, 0.6)).join('') +
        node(260, 140, 170, 80, 'Alertmanager', 'group · route', 0.9, 'var(--cz)') +
        wire('M430 160 L520 100', 1.3) + wire('M430 200 L520 260', 1.5) + node(520, 70, 180, 60, 'PagerDuty', '1 page: 5 pods down', 1.6, 'var(--cz)') + node(520, 230, 180, 60, '#team-web Slack', 'same, grouped', 1.8),
    },
    {
      tag: 'SLO', n: 'SLOs', t: 'SLIs, SLOs and the error budget',
      stats: [['SLI', 'good / total requests'], ['SLO', '99.9% over 30 days'], ['Error budget', '43 min / month'], ['Used', '18 min']],
      say: 'An SLI, service level indicator, measures what users care about, such as the share of requests that succeed quickly. An SLO, service level objective, is your target for it, like ninety nine point nine percent over thirty days. The remaining point one percent is your error budget, about forty three minutes a month. While budget remains, ship features; when it runs out, focus on reliability.',
      key: '<b>SLI</b> = measurement, <b>SLO</b> = target, <b>error budget</b> = 100% − SLO. It balances speed and reliability.',
      cmd: 'SLI  = sum(rate(requests{status!~"5..", le="0.5"}[30d])) / sum(rate(requests[30d]))\nSLO  = 99.9%\nBudget = 0.1% × 30 days ≈ 43 minutes',
      svg: () =>
        `<g class="pop" ${d(0.2)}><text class="h" x="40" y="70">Error budget this month: 43 min</text><rect x="40" y="90" width="640" height="40" rx="10" fill="var(--zone)"/><rect class="grow" style="animation-delay:.4s" x="40" y="90" width="268" height="40" rx="10" fill="var(--c)"/><text x="174" y="116" text-anchor="middle" style="fill:#fff;font-weight:600">18 min used</text><text class="s" x="680" y="150" text-anchor="end">25 min left</text></g>` +
        node(40, 200, 200, 70, 'SLI', 'fast, successful requests', 0.9) + node(260, 200, 200, 70, 'SLO', '99.9% over 30 days', 1.1, 'var(--cz)') + node(480, 200, 200, 70, 'Budget left', 'keep shipping', 1.3) +
        txt(360, 320, 'budget gone → pause risky releases, fix reliability', 's', 1.7),
    },
    {
      tag: 'BURN', n: 'Burn rate', t: 'Alert on how fast the budget is burning',
      stats: [['Fast burn', '14× for 1 h → page'], ['Slow burn', '3× for 6 h → ticket'], ['Fewer pages', 'yes'], ['Catches', 'big and slow problems']],
      say: 'Rather than alerting on a fixed error rate, modern teams alert on burn rate: how fast you are using the error budget. A burn rate of one uses the budget exactly over thirty days. Fourteen times sustained for an hour would empty it in about two days, so page someone. Three times for six hours is slower, so open a ticket. This catches both sudden outages and slow leaks with few false alarms.',
      key: '<b>Burn-rate alerts</b>: fast burn → page, slow burn → ticket. Tied to the SLO, so every alert matters.',
      cmd: '- alert: ErrorBudgetFastBurn\n  expr: (error_ratio_1h > 14 * 0.001) and (error_ratio_5m > 14 * 0.001)\n  labels: { severity: page }',
      svg: () =>
        `<g class="pop"><line x1="60" y1="300" x2="680" y2="300" stroke="var(--line)" stroke-width="2"/><line x1="60" y1="60" x2="60" y2="300" stroke="var(--line)" stroke-width="2"/><text class="s" x="60" y="50">budget left</text><text class="s" x="680" y="320" text-anchor="end">30 days</text></g>` +
        `<line class="pop" ${d(0.3)} x1="60" y1="70" x2="680" y2="300" stroke="var(--mute)" stroke-width="2.5" stroke-dasharray="6 5"/>` + txt(560, 240, 'burn 1× (on track)', 's', 0.4) +
        `<line class="pop" ${d(0.8)} x1="60" y1="70" x2="300" y2="300" stroke="#e0a100" stroke-width="3"/>` + txt(330, 200, '3× → ticket', 's', 1) +
        `<line class="pop" ${d(1.3)} x1="60" y1="70" x2="110" y2="300" stroke="#e5383b" stroke-width="3.5"/>` + txt(122, 160, '14× → page', 'h', 1.5, 'start'),
    },
    {
      tag: 'RUNBOOK', n: 'Runbooks', t: 'Every page links to a runbook',
      stats: [['Runbook per alert', 'yes'], ['Contains', 'meaning, checks, fixes'], ['Linked from', 'annotation'], ['Updated after', 'every incident']],
      say: 'When an alert wakes someone at three in the morning, they should not have to guess. Every paging alert links to a short runbook: what the alert means, what users see, which dashboard to open, the first commands to run, common fixes and who to escalate to. After each incident, update the runbook, and delete alerts that turned out to be noise.',
      key: 'Every page needs a <b>runbook</b>: meaning, impact, first checks, fixes, escalation. <b>Delete noisy alerts.</b>',
      cmd: '# Runbook: HighErrorRate (web)\nImpact: users see 500 errors at checkout\n1. Open dashboard "web RED"\n2. kubectl -n web get pods; check recent deploys\n3. If deploy < 30 min ago: kubectl rollout undo deploy/web\nEscalate: #team-web, then @payments-oncall',
      svg: () =>
        `<g class="pop" ${d(0.1)}><rect x="40" y="30" width="420" height="320" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="60" y="62">Runbook · HighErrorRate</text></g>` +
        [['What it means', 'web 5xx > 2% for 10 min'], ['User impact', 'checkout failures'], ['First checks', 'dashboard · pods · recent deploy'], ['Common fix', 'rollout undo'], ['Escalate', '#team-web → payments on-call']].map(([t, s], i) => `<g class="pop" ${d(0.4 + i * 0.25)}><text class="s" x="60" y="${102 + i * 52}" style="font-weight:600;fill:var(--c)">${t}</text><text class="s" x="60" y="${122 + i * 52}" style="fill:var(--ink)">${s}</text></g>`).join('') +
        node(500, 140, 200, 80, 'PagerDuty alert', 'runbook link ↗', 1.8, 'var(--cz)') + wire('M500 180 L460 180', 2),
    },
  ],
};
