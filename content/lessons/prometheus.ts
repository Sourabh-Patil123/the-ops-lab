// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// a small sparkline series drawn from points
const spark = (x, y, w, h, pts, del, col = 'var(--c)') => {
  const max = Math.max(...pts), min = Math.min(...pts);
  const p = pts.map((v, i) => `${x + (i / (pts.length - 1)) * w},${y + h - ((v - min) / (max - min || 1)) * h}`).join(' ');
  return `<polyline class="pop" ${d(del)} points="${p}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
};

export const prometheus: Lesson = {
  id: 'prometheus', t: 'How Prometheus Scrapes Metrics', min: 9, lvl: 'Beginner',
  will: ['Know what a metric is', 'Tell counters, gauges and histograms apart', 'Read the /metrics format', 'See how scraping and targets work', 'Use exporters for systems you do not own', 'Write your first PromQL queries'],
  scenes: [
    {
      tag: 'SETUP', n: 'Metrics', t: 'A metric is a number over time, with labels',
      stats: [['Name', 'http_requests_total'], ['Labels', 'method, status'], ['Sample', 'value + timestamp'], ['Store', 'time series DB']],
      say: 'A metric is a named number measured over time, like the total HTTP requests a service has handled. Labels add dimensions, such as method equals GET and status equals 500, so one metric becomes many time series you can filter and group. Prometheus stores these as time series: a value and a timestamp, every few seconds, for months.',
      key: 'Metric = <b>name + labels + value over time</b>. Each unique label combination is its own time series.',
      cmd: 'http_requests_total{method="GET",status="200"}  18402\nhttp_requests_total{method="GET",status="500"}  42',
      svg: () =>
        `<g class="pop"><line x1="60" y1="300" x2="680" y2="300" stroke="var(--line)" stroke-width="2"/><line x1="60" y1="60" x2="60" y2="300" stroke="var(--line)" stroke-width="2"/></g>` +
        spark(70, 90, 600, 180, [2, 4, 5, 7, 8, 11, 13, 14, 17, 20, 22, 25], 0.3) + spark(70, 240, 600, 50, [0, 0, 1, 1, 1, 2, 2, 5, 6, 6, 7, 7], 0.8, '#e5383b') +
        txt(600, 80, 'status="200"', 'm', 0.6) + txt(600, 228, 'status="500"', 'm', 1) + txt(360, 340, 'one metric · two label values · two time series', 's', 1.4),
    },
    {
      tag: 'TYPES', n: 'Metric types', t: 'Counters, gauges and histograms',
      stats: [['Counter', 'only goes up'], ['Gauge', 'up and down'], ['Histogram', 'buckets of durations'], ['Rule', 'rate() on counters']],
      say: 'There are three types you will use. A counter only goes up, like requests served or errors, and resets on restart; you look at how fast it grows. A gauge goes up and down, like memory in use or queue length. A histogram counts observations, like request durations, into buckets, so you can calculate percentiles such as the ninety fifth.',
      key: '<b>Counter</b> (grows; use <code>rate()</code>), <b>gauge</b> (current value), <b>histogram</b> (buckets → percentiles).',
      cmd: '# TYPE http_requests_total counter\n# TYPE memory_bytes gauge\n# TYPE http_request_duration_seconds histogram',
      svg: () =>
        zone(20, 40, 220, 280, 'COUNTER', 0.1) + spark(40, 110, 180, 140, [1, 2, 4, 5, 7, 9, 10, 13], 0.3) + txt(130, 290, 'requests_total', 'm', 0.5) +
        zone(250, 40, 220, 280, 'GAUGE', 0.6) + spark(270, 110, 180, 140, [5, 8, 6, 9, 4, 7, 10, 6], 0.8, '#0e7490') + txt(360, 290, 'memory_bytes', 'm', 1) +
        zone(480, 40, 220, 280, 'HISTOGRAM', 1.1) + [12, 40, 70, 30, 10, 4].map((v, i) => `<rect class="grow" style="animation-delay:${1.3 + i * 0.1}s;transform-origin:bottom;transform-box:fill-box" x="${500 + i * 30}" y="${250 - v * 2}" width="24" height="${v * 2}" rx="3" fill="var(--c)"/>`).join('') + txt(590, 290, 'duration buckets', 'm', 1.6),
    },
    {
      tag: 'FORMAT', n: '/metrics', t: 'Apps expose metrics as plain text',
      stats: [['Endpoint', 'GET /metrics'], ['Format', 'text, one line per series'], ['Libraries', 'Go · Python · Java · Node'], ['Cost', 'tiny']],
      say: 'Your app exposes its current metric values at an HTTP endpoint, usually slash metrics, in a simple text format: the metric name, labels in curly braces, and the value. Client libraries for every major language do this for you; you just increment counters and set gauges in your code. The endpoint only shows the current values; Prometheus provides the history.',
      key: 'The app just shows <b>current values at /metrics</b>. Prometheus builds the <b>history</b> by reading it repeatedly.',
      cmd: 'from prometheus_client import Counter, start_http_server\nREQS = Counter("http_requests_total", "Requests", ["status"])\nREQS.labels(status="200").inc()\nstart_http_server(8000)',
      svg: () =>
        node(30, 140, 180, 80, 'app', 'REQS.inc()', 0.1, 'var(--cz)') + wire('M210 180 L270 180', 0.5) +
        term(270, 60, 430, ['$ curl -s localhost:8000/metrics', '# HELP http_requests_total Requests', '# TYPE http_requests_total counter', 'http_requests_total{status="200"} 18402', 'http_requests_total{status="500"} 42', 'process_resident_memory_bytes 8.1e+07'], 0.7),
    },
    {
      tag: 'SCRAPE', n: 'Scraping', t: 'Prometheus pulls metrics on a schedule',
      stats: [['Interval', '15 s'], ['Targets', '12 up · 1 down'], ['Model', 'pull'], ['Discovery', 'Kubernetes SD']],
      say: 'Prometheus pulls, or scrapes, metrics from every target on a schedule, typically every fifteen seconds, and stores each sample in its time series database. It finds targets from a static list or automatically through service discovery, for example every pod in Kubernetes with the right annotation. If a target cannot be scraped, its up metric becomes zero, which itself is a useful alert.',
      key: 'Prometheus <b>pulls</b> from targets every ~15 s. A failed scrape sets <code>up == 0</code>.',
      cmd: 'scrape_configs:\n- job_name: web\n  scrape_interval: 15s\n  kubernetes_sd_configs: [{ role: pod }]',
      svg: () =>
        node(270, 150, 180, 80, 'Prometheus', 'TSDB', 0.1, 'var(--cz)') +
        [['web-1', 80, 60], ['web-2', 80, 190], ['api-1', 540, 60], ['db-exporter', 540, 190], ['worker', 310, 300]].map(([t, x, y], i) => node(x, y, 140, 50, t, i === 4 ? 'up = 0' : 'up = 1', 0.4 + i * 0.15, 'var(--card)', i === 4 ? '#e5383b' : 'var(--c)')).join('') +
        wire('M270 175 L220 85', 0.9) + wire('M270 200 L220 215', 0.9) + wire('M450 175 L540 85', 0.9) + wire('M450 200 L540 215', 0.9) + wire('M360 230 L380 300', 0.9, 'var(--line)') + cross(370, 268, 1.4) +
        dot('M220 85 L270 175', 1, 'var(--c)', 1.2, 5) + dot('M540 85 L450 175', 1, 'var(--c)', 1.5, 5),
    },
    {
      tag: 'EXPORTERS', n: 'Exporters', t: 'Exporters translate other systems into metrics',
      stats: [['node_exporter', 'CPU, disk, network'], ['postgres_exporter', 'DB stats'], ['kube-state-metrics', 'k8s objects'], ['blackbox', 'probe URLs']],
      say: 'Not everything speaks Prometheus. An exporter is a small program that reads stats from a system and exposes them at slash metrics. Node exporter covers a Linux machine\'s CPU, memory, disk and network. There are exporters for Postgres, MySQL, Redis, nginx and hundreds more. Kube state metrics exposes Kubernetes objects, and the blackbox exporter probes URLs from the outside.',
      key: '<b>Exporters</b> bridge non-Prometheus systems: node_exporter, postgres_exporter, kube-state-metrics, blackbox.',
      cmd: '$ curl -s localhost:9100/metrics | grep node_filesystem_avail_bytes\nnode_filesystem_avail_bytes{mountpoint="/"} 1.21e+10',
      svg: () =>
        [['Linux server', 'node_exporter :9100'], ['PostgreSQL', 'postgres_exporter :9187'], ['Kubernetes API', 'kube-state-metrics'], ['https://shop…', 'blackbox_exporter']].map(([s, e], i) => node(20, 30 + i * 82, 180, 56, s, '', 0.2 + i * 0.2, 'var(--card)', 'var(--line)') + wire(`M200 ${58 + i * 82} L250 ${58 + i * 82}`, 0.4 + i * 0.2) + node(250, 30 + i * 82, 220, 56, e, '/metrics', 0.5 + i * 0.2, 'var(--cz)') + wire(`M470 ${58 + i * 82} L540 180`, 0.7 + i * 0.2)).join('') +
        node(540, 150, 160, 70, 'Prometheus', 'scrapes all', 1.6),
    },
    {
      tag: 'PROMQL', n: 'PromQL', t: 'Ask questions with PromQL',
      stats: [['Rate', 'rate(x[5m])'], ['Group', 'sum by (status)'], ['Error %', '0.23%'], ['p95 latency', '180 ms']],
      say: 'PromQL is the query language. rate of a counter over five minutes gives per second growth, such as requests per second. sum by status groups it. Divide errors by total for an error rate. histogram quantile turns duration buckets into a ninety fifth percentile latency. These few patterns power most dashboards and alerts.',
      key: 'Core patterns: <code>rate()</code>, <code>sum by()</code>, ratio for error %, <code>histogram_quantile(0.95, …)</code> for p95.',
      cmd: 'sum(rate(http_requests_total{status=~"5.."}[5m]))\n  / sum(rate(http_requests_total[5m]))\n\nhistogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))',
      svg: () =>
        [['requests per second', 'sum(rate(http_requests_total[5m]))', '412 req/s'], ['error rate', '5xx rate / total rate', '0.23%'], ['p95 latency', 'histogram_quantile(0.95, …)', '180 ms']].map(([t, qq, v], i) =>
          `<g class="pop" ${d(0.3 + i * 0.5)}><rect x="30" y="${40 + i * 105}" width="660" height="85" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2"/><text class="h" x="50" y="${72 + i * 105}">${t}</text><text class="m" x="50" y="${100 + i * 105}" style="font-size:12px">${qq}</text><text x="670" y="${92 + i * 105}" text-anchor="end" style="font:700 28px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">${v}</text></g>`).join(''),
    },
  ],
};
