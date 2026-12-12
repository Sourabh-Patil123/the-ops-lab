// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const spark = (x, y, w, h, pts, del, col = 'var(--c)') => {
  const max = Math.max(...pts), min = Math.min(...pts);
  const p = pts.map((v, i) => `${x + (i / (pts.length - 1)) * w},${y + h - ((v - min) / (max - min || 1)) * h}`).join(' ');
  return `<polyline class="pop" ${d(del)} points="${p}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`;
};
const panel = (x, y, w, h, t, del, inner = '') =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--card)" stroke="var(--line)" stroke-width="1.5"/><text class="s" x="${x + 12}" y="${y + 20}" style="font-weight:600;fill:var(--ink)">${t}</text>${inner}</g>`;
const stat = (x, y, w, h, t, v, del, col = 'var(--c)') => panel(x, y, w, h, t, del, `<text x="${x + w / 2}" y="${y + h / 2 + 16}" text-anchor="middle" style="font:700 30px 'Space Grotesk',Inter,sans-serif;fill:${col}">${v}</text>`);

export const grafana: Lesson = {
  id: 'grafana', t: 'Building a Grafana Dashboard', min: 10, lvl: 'Beginner',
  will: ['Connect Grafana to Prometheus', 'Pick the right panel type', 'Build a RED dashboard for a service', 'Use variables to switch service or env', 'Lay out a dashboard people can read', 'Keep dashboards as code'],
  scenes: [
    {
      tag: 'SETUP', n: 'Data sources', t: 'Grafana draws, data sources store',
      stats: [['Grafana', 'visualise'], ['Prometheus', 'metrics'], ['Loki', 'logs'], ['Tempo', 'traces']],
      say: 'Grafana does not store data itself. It connects to data sources, such as Prometheus for metrics, Loki for logs, Tempo for traces, and databases or cloud monitoring, and turns queries into dashboards. That means one place to see everything, and you can put a metric graph next to the matching logs during an incident.',
      key: 'Grafana = <b>visualisation over many data sources</b>. Add Prometheus first, then logs and traces.',
      cmd: '# provisioning/datasources/prom.yaml\napiVersion: 1\ndatasources:\n- name: Prometheus\n  type: prometheus\n  url: http://prometheus:9090',
      svg: () =>
        [['Prometheus', 'metrics'], ['Loki', 'logs'], ['Tempo', 'traces'], ['PostgreSQL', 'business data']].map(([t, s], i) => node(30, 30 + i * 82, 180, 60, t, s, 0.2 + i * 0.15, i === 0 ? 'var(--cz)' : 'var(--card)') + wire(`M210 ${60 + i * 82} L300 185`, 0.5 + i * 0.15)).join('') +
        `<g class="pop" ${d(1.1)}><rect x="300" y="60" width="400" height="260" rx="14" fill="var(--zone)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="320" y="88">Grafana</text></g>` +
        panel(320, 104, 170, 96, 'req/s', 1.3, spark(332, 130, 146, 56, [3, 5, 4, 7, 6, 9, 8, 11], 1.5)) + stat(510, 104, 170, 96, 'errors', '0.2%', 1.4) + panel(320, 212, 360, 92, 'logs', 1.6, '<text class="m" x="332" y="256" style="font-size:12px">10:42 ERROR db timeout</text><text class="m" x="332" y="278" style="font-size:12px">10:42 INFO retry ok</text>'),
    },
    {
      tag: 'PANELS', n: 'Panel types', t: 'Pick the panel that fits the question',
      stats: [['Time series', 'trends'], ['Stat', 'one number now'], ['Gauge', 'vs a limit'], ['Table', 'top N lists']],
      say: 'Choose a panel by the question it answers. Time series shows how something changes, like traffic over the day. Stat shows one important number right now, with a colour threshold. Gauge shows a value against a limit, like disk usage. Bar gauge or table works for comparing items, like the top five slowest endpoints. Heatmaps show latency distributions.',
      key: 'Trend → <b>time series</b>. Now → <b>stat</b>. Against a limit → <b>gauge</b>. Compare items → <b>table / bar gauge</b>.',
      cmd: 'topk(5, histogram_quantile(0.95,\n  sum by (le, route) (rate(http_request_duration_seconds_bucket[5m]))))',
      svg: () =>
        panel(20, 30, 330, 150, 'Time series · req/s today', 0.2, spark(36, 60, 298, 100, [2, 3, 2, 4, 7, 9, 12, 11, 13, 10, 8, 6, 5], 0.4)) +
        stat(370, 30, 160, 150, 'Stat · error rate', '0.2%', 0.6) +
        panel(550, 30, 150, 150, 'Gauge · disk /', 0.8, `<path d="M585 150 A40 40 0 0 1 665 150" fill="none" stroke="var(--zone)" stroke-width="14"/><path d="M585 150 A40 40 0 0 1 655 125" fill="none" stroke="#e0a100" stroke-width="14"/><text x="625" y="145" text-anchor="middle" style="font-weight:700;fill:var(--ink)">78%</text>`) +
        panel(20, 200, 680, 150, 'Table · slowest routes (p95)', 1, [['/api/search', '820 ms'], ['/api/cart', '310 ms'], ['/api/login', '190 ms']].map(([r, v], i) => `<text class="m" x="40" y="${246 + i * 32}">${r}</text><rect x="260" y="${232 + i * 32}" width="${[360, 140, 85][i]}" height="18" rx="4" fill="var(--c)" opacity="${1 - i * 0.25}"/><text class="m" x="680" y="${246 + i * 32}" text-anchor="end">${v}</text>`).join('')),
    },
    {
      tag: 'RED', n: 'RED dashboard', t: 'Every service needs a RED dashboard',
      stats: [['Rate', 'requests/s'], ['Errors', 'failed %'], ['Duration', 'p50 / p95 / p99'], ['Time to build', '15 min']],
      say: 'A simple, powerful starting point for any service is the RED method: Rate, how many requests per second; Errors, what share fail; and Duration, how long they take, shown as percentiles. Put these three across the top of every service dashboard. When something is wrong, these show it first, and they map directly to what users feel.',
      key: '<b>RED</b>: Rate, Errors, Duration. Three panels at the top of every service dashboard.',
      cmd: 'Rate:     sum(rate(http_requests_total{service="web"}[5m]))\nErrors:   … {status=~"5.."} / total\nDuration: histogram_quantile(0.95, …)',
      svg: () =>
        `<g class="pop"><rect x="20" y="20" width="680" height="340" rx="14" fill="var(--zone)"/><text class="h" x="40" y="48">Service: web · last 6 hours</text></g>` +
        stat(40, 66, 200, 110, 'Rate', '412/s', 0.4) + stat(260, 66, 200, 110, 'Errors', '0.23%', 0.6, '#12a150') + stat(480, 66, 200, 110, 'p95 latency', '180ms', 0.8) +
        panel(40, 196, 310, 150, 'requests/s', 1, spark(56, 226, 278, 100, [5, 6, 6, 8, 9, 7, 8, 10, 12, 11], 1.2)) +
        panel(370, 196, 310, 150, 'latency p50 / p95 / p99', 1.2, spark(386, 286, 278, 40, [3, 3, 4, 3, 3, 4, 3, 3, 4, 3], 1.4, '#0e7490') + spark(386, 250, 278, 50, [4, 5, 5, 6, 5, 8, 6, 5, 6, 5], 1.5) + spark(386, 226, 278, 50, [6, 7, 9, 8, 7, 14, 9, 8, 9, 8], 1.6, '#e5383b')),
    },
    {
      tag: 'VARIABLES', n: 'Variables', t: 'Variables turn one dashboard into many',
      stats: [['$service', 'web · api · worker'], ['$env', 'staging · prod'], ['Query', 'label_values(service)'], ['Dashboards', '1 instead of 12']],
      say: 'Instead of copying a dashboard for every service and environment, add variables. A dropdown for service and one for environment are filled automatically from label values in Prometheus. Queries use dollar service and dollar env, so picking a different value redraws every panel. One well built dashboard serves every team.',
      key: 'Dashboard <b>variables</b> (<code>$service</code>, <code>$env</code>) make one dashboard work for every service.',
      cmd: 'Variable: service  →  label_values(http_requests_total, service)\nQuery: sum(rate(http_requests_total{service="$service", env="$env"}[5m]))',
      svg: () =>
        [['service', 'web ▾'], ['env', 'prod ▾']].map(([l, v], i) => `<g class="pop" ${d(0.2 + i * 0.2)}><text class="s" x="${40 + i * 220}" y="52" style="font-weight:600">${l}</text><rect x="${100 + i * 220}" y="32" width="120" height="32" rx="8" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text x="${160 + i * 220}" y="53" text-anchor="middle" style="font-weight:600;fill:var(--c)">${v}</text></g>`).join('') +
        `<g class="pop" ${d(0.7)}><rect x="100" y="70" width="120" height="96" rx="8" fill="var(--card)" stroke="var(--line)"/>${['web', 'api', 'worker'].map((s, i) => `<text class="s" x="116" y="${94 + i * 26}" style="fill:var(--ink)">${s}</text>`).join('')}</g>` +
        panel(260, 90, 440, 120, 'requests/s · {service="$service", env="$env"}', 1.1, spark(276, 120, 408, 70, [4, 6, 5, 8, 7, 9, 11, 10], 1.3)) +
        term(40, 240, 660, ['sum(rate(http_requests_total{service="$service", env="$env"}[5m]))'], 1.6),
    },
    {
      tag: 'LAYOUT', n: 'Good layout', t: 'Design dashboards people can read at 3 AM',
      stats: [['Top row', 'is it healthy?'], ['Middle', 'why?'], ['Bottom', 'details'], ['Panels', '< 15']],
      say: 'A dashboard is read in a hurry, often during an incident. Put the answer to is it healthy across the top, big and coloured. Below, the panels that explain why, like traffic by route and errors by type. Detailed and rarely used panels go at the bottom or in collapsed rows. Use consistent units, sensible thresholds and fewer, clearer panels.',
      key: 'Top: <b>healthy?</b> Middle: <b>why?</b> Bottom: <b>details</b>. Fewer panels, clear units, colour thresholds.',
      cmd: 'Row 1: SLO · error rate · p95 · saturation (stats)\nRow 2: traffic and errors by route (time series)\nRow 3 (collapsed): pods, GC, DB connections',
      svg: () =>
        `<g class="pop" ${d(0.1)}><rect x="20" y="20" width="680" height="96" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="40" y="48">1 · Is it healthy?</text></g>` + ['SLO 99.95%', 'errors 0.2%', 'p95 180ms', 'CPU 54%'].map((t, i) => `<text class="pop" ${d(0.3 + i * 0.1)} x="${110 + i * 165}" y="94" text-anchor="middle" style="font:700 18px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">${t}</text>`).join('') +
        `<g class="pop" ${d(0.8)}><rect x="20" y="130" width="680" height="130" rx="12" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><text class="h" x="40" y="158">2 · Why?</text></g>` + spark(40, 175, 300, 70, [3, 4, 4, 6, 5, 9, 7, 6], 1) + spark(380, 175, 300, 70, [1, 1, 2, 1, 6, 2, 1, 1], 1.1, '#e5383b') +
        `<g class="pop" ${d(1.4)}><rect x="20" y="274" width="680" height="70" rx="12" fill="var(--zone)" stroke="var(--line)" stroke-width="2" stroke-dasharray="6 4"/><text class="h" x="40" y="314">3 · Details (collapsed) ▸</text></g>`,
    },
    {
      tag: 'AS CODE', n: 'Dashboards as code', t: 'Keep dashboards in git',
      stats: [['Export', 'JSON model'], ['Provision', 'from files'], ['Tools', 'Terraform · Grafonnet'], ['Lost dashboards', '0']],
      say: 'Dashboards clicked together in the UI get changed, broken and lost. Export each dashboard\'s JSON and keep it in git, then load it automatically with Grafana provisioning, the Grafana Terraform provider, or a Kubernetes sidecar that picks up ConfigMaps. Changes go through review, every environment gets the same dashboards, and you can rebuild Grafana from scratch.',
      key: 'Treat dashboards as <b>code</b>: JSON in git, provisioned automatically, changed through pull requests.',
      cmd: 'resource "grafana_dashboard" "web" {\n  config_json = file("${path.module}/dashboards/web-red.json")\n  folder      = grafana_folder.services.id\n}',
      svg: () =>
        node(30, 150, 170, 80, 'web-red.json', 'in git', 0.1, 'var(--cz)') + wire('M200 190 L280 190', 0.5) + node(280, 150, 170, 80, 'provisioning', 'Terraform / sidecar', 0.7) + wire('M450 190 L520 190', 1.1) +
        node(520, 60, 180, 60, 'Grafana dev', '', 1.3, 'var(--card)', 'var(--line)') + node(520, 160, 180, 60, 'Grafana staging', '', 1.4, 'var(--card)', 'var(--line)') + node(520, 260, 180, 60, 'Grafana prod', '', 1.5, 'var(--cz)') +
        txt(360, 345, 'same dashboards everywhere, reviewed like code', 's', 1.9),
    },
  ],
};
