// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');
const steps = (items, del = 0.3) => items.map(([t, s], i) =>
  `<g class="pop" ${d(del + i * 0.3)}><circle cx="60" cy="${102 + i * 48}" r="16" fill="var(--c)"/><text x="60" y="${107 + i * 48}" text-anchor="middle" style="fill:#fff;font-weight:700">${i + 1}</text><text class="h" x="92" y="${107 + i * 48}">${t}</text><text class="s" x="330" y="${107 + i * 48}">${s}</text></g>`).join('');

export const obsInterview: Lesson = {
  id: 'obs-interview', t: 'Observability Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Explain monitoring vs observability', 'Use RED and USE methods', 'Define SLI, SLO and SLA', 'Explain why averages lie', 'Explain pull vs push metrics', 'Walk through an incident response'],
  scenes: [
    {
      tag: 'Q1', n: 'Monitoring vs obs.', t: 'Monitoring vs observability: what is the difference?',
      stats: [['Monitoring', 'known failures'], ['Observability', 'unknown failures'], ['Monitoring asks', 'is X broken?'], ['Observability asks', 'why is it weird?']],
      say: 'Monitoring watches for problems you already know about, with predefined checks and dashboards: is the site up, is the disk full. Observability is the ability to understand problems you did not predict, by asking new questions of rich data, high cardinality metrics, structured logs and traces, without shipping new code. Monitoring tells you that something is wrong; observability helps you find out why.',
      key: '<b>Monitoring</b>: known questions, dashboards and alerts. <b>Observability</b>: answer <b>new</b> questions from rich telemetry.',
      cmd: 'Monitoring:    alert if error_rate > 2%\nObservability: "which customers on app v3.2 in Mumbai saw slow checkouts after 10:40?"',
      svg: () => q(1, 'Monitoring vs observability: what is the difference?') + two('MONITORING', ['known failure modes', 'predefined dashboards', 'threshold alerts', '"is it broken?"'], 'OBSERVABILITY', ['unknown failure modes', 'explore high-cardinality data', 'logs + traces + metrics linked', '"why is it broken?"']),
    },
    {
      tag: 'Q2', n: 'RED vs USE', t: 'What are the RED and USE methods?',
      stats: [['RED', 'for services'], ['USE', 'for resources'], ['RED', 'Rate · Errors · Duration'], ['USE', 'Utilisation · Saturation · Errors']],
      say: 'RED is for request driven services: Rate of requests, Errors, and Duration. It tells you how the service looks to its users. USE is for resources like CPU, memory, disks and network: Utilisation, how busy it is; Saturation, how much work is queued; and Errors. Use RED to spot that users are affected, and USE to find which resource is the bottleneck.',
      key: '<b>RED</b> (Rate, Errors, Duration) for services. <b>USE</b> (Utilisation, Saturation, Errors) for resources.',
      cmd: 'RED  web:  rate=412/s  errors=0.2%  p95=180ms\nUSE  disk: util=97%    saturation=avgqu-sz 12  errors=0',
      svg: () => q(2, 'What are the RED and USE methods?') +
        zone(20, 80, 330, 270, 'RED · services', 0.2) + ['Rate', 'Errors', 'Duration'].map((t, i) => node(40, 115 + i * 72, 290, 56, t, ['requests per second', 'failed requests %', 'latency percentiles'][i], 0.4 + i * 0.2, 'var(--cz)')).join('') +
        zone(370, 80, 330, 270, 'USE · resources', 1) + ['Utilisation', 'Saturation', 'Errors'].map((t, i) => node(390, 115 + i * 72, 290, 56, t, ['% busy', 'queued work', 'device errors'][i], 1.2 + i * 0.2)).join(''),
    },
    {
      tag: 'Q3', n: 'SLI SLO SLA', t: 'SLI vs SLO vs SLA?',
      stats: [['SLI', 'the measurement'], ['SLO', 'internal target'], ['SLA', 'contract + penalty'], ['Order', 'SLO stricter than SLA']],
      say: 'An SLI is a measurement of service quality, like the percentage of requests served successfully in under three hundred milliseconds. An SLO is the internal target for that measurement, say ninety nine point nine percent over thirty days. An SLA is a contract with customers, often with refunds if you miss it, such as ninety nine point five percent. Set your SLO tighter than the SLA so you notice problems before you owe anyone money.',
      key: '<b>SLI</b> = what you measure, <b>SLO</b> = your target, <b>SLA</b> = the promise with penalties. SLO stricter than SLA.',
      cmd: 'SLI: good requests / all requests (2xx/3xx under 300 ms)\nSLO: 99.9% over 30 days\nSLA: 99.5% monthly, 10% credit if missed',
      svg: () => q(3, 'SLI vs SLO vs SLA?') +
        [['SLI', 'measurement', '99.94% this month'], ['SLO', 'internal target', '99.9%'], ['SLA', 'customer contract', '99.5% · credits']].map(([t, s, v], i) => `<g class="pop" ${d(0.3 + i * 0.4)}><rect x="${30 + i * 230}" y="110" width="200" height="200" rx="16" fill="${i === 1 ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2.5"/><text x="${130 + i * 230}" y="165" text-anchor="middle" style="font:700 32px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">${t}</text><text class="h" x="${130 + i * 230}" y="205" text-anchor="middle">${s}</text><text class="s" x="${130 + i * 230}" y="235" text-anchor="middle">${v}</text></g>`).join(''),
    },
    {
      tag: 'Q4', n: 'Percentiles', t: 'Why use percentiles instead of averages for latency?',
      stats: [['Average', '120 ms'], ['p50', '80 ms'], ['p99', '2.4 s'], ['Users hit by p99', '1 in 100 requests']],
      say: 'Averages hide the pain. If ninety nine requests take eighty milliseconds and one takes ten seconds, the average looks fine, but that one user had a terrible time, and busy users make many requests, so most of them hit the slow tail eventually. Percentiles show the distribution: p50 is the typical request, p95 and p99 show the slow tail. Alert and set SLOs on high percentiles.',
      key: '<b>Averages lie.</b> Use <b>p50</b> for typical and <b>p95/p99</b> for the tail users actually complain about.',
      cmd: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))',
      svg: () => q(4, 'Why use percentiles instead of averages for latency?') +
        Array.from({ length: 40 }, (_, i) => { const v = i < 30 ? 20 + ((i * 37) % 30) : i < 38 ? 60 + ((i * 13) % 50) : 190 + i; return `<rect class="grow" style="animation-delay:${0.2 + i * 0.02}s;transform-origin:bottom;transform-box:fill-box" x="${60 + i * 15}" y="${320 - v}" width="11" height="${v}" rx="2" fill="${i >= 38 ? '#e5383b' : 'var(--c)'}" opacity="${i >= 38 ? 1 : 0.75}"/>`; }).join('') +
        `<line class="pop" ${d(1.2)} x1="60" y1="270" x2="660" y2="270" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>` + txt(140, 262, 'average looks fine', 's', 1.3) + txt(590, 90, 'p99: 2.4 s', 'h', 1.5),
    },
    {
      tag: 'Q5', n: 'Pull vs push', t: 'Pull vs push metrics collection?',
      stats: [['Pull', 'Prometheus scrapes'], ['Push', 'app sends (StatsD, OTLP)'], ['Pull wins', 'knows if target is down'], ['Push wins', 'short jobs, behind NAT']],
      say: 'In the pull model, used by Prometheus, the server scrapes each target on a schedule. It controls the load, and if a target stops answering, it knows immediately because up drops to zero. In the push model, apps send metrics to a collector, which suits short lived batch jobs, serverless functions and devices behind firewalls. Prometheus covers that case with the Pushgateway, and OpenTelemetry commonly pushes over OTLP.',
      key: '<b>Pull</b>: central control, built-in liveness (<code>up</code>). <b>Push</b>: short-lived jobs, firewalled sources.',
      cmd: '# short batch job pushes its result\necho "backup_last_success_timestamp $(date +%s)" | \\\n  curl --data-binary @- http://pushgateway:9091/metrics/job/backup',
      svg: () => q(5, 'Pull vs push metrics collection?') + two('PULL (Prometheus)', ['server scrapes targets', 'controls load and timing', 'up == 0 when target dies', 'needs service discovery'], 'PUSH (StatsD, OTLP)', ['app sends to collector', 'good for short-lived jobs', 'works behind NAT/firewall', 'silence ≠ obviously down']),
    },
    {
      tag: 'Q6', n: 'Incident', t: 'Walk me through how you handle an incident.',
      stats: [['First', 'mitigate, not debug'], ['Roles', 'commander · comms · ops'], ['Updates', 'every 30 min'], ['After', 'blameless postmortem']],
      say: 'Show a calm process. Acknowledge the page and assess impact from the SLO dashboards. Declare an incident and assign an incident commander and someone on communication. Mitigate first, by rolling back, failing over or scaling up, before hunting for the root cause. Keep stakeholders updated on a fixed schedule. Once stable, write a blameless postmortem with a timeline, root cause and action items, and follow them up.',
      key: '<b>Acknowledge → assess impact → assign roles → mitigate first → communicate → blameless postmortem.</b>',
      cmd: '10:42 page: web 5xx 8%\n10:45 incident declared, IC: Asha, comms: Ravi\n10:51 deploy 1.6 rolled back → errors 0.2%\n11:30 resolved · postmortem due Monday',
      svg: () => q(6, 'Walk me through how you handle an incident.') + steps([['Acknowledge', 'stop the page from escalating'], ['Assess impact', 'SLO and RED dashboards'], ['Assign roles', 'incident commander · comms'], ['Mitigate first', 'rollback · failover · scale'], ['Communicate', 'status updates on a schedule'], ['Postmortem', 'blameless · timeline · actions']]),
    },
  ],
};
