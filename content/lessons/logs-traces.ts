// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const span = (x, y, w, t, del, col = 'var(--c)') =>
  `<g class="pop" ${d(del)}><rect class="grow" style="animation-delay:${del}s" x="${x}" y="${y}" width="${w}" height="30" rx="6" fill="${col}"/><text x="${x + 10}" y="${y + 20}" style="fill:#fff;font-size:12px;font-weight:600">${t}</text></g>`;

export const logsTraces: Lesson = {
  id: 'logs-traces', t: 'Logs and Traces with Loki and Tempo', min: 10, lvl: 'Intermediate',
  will: ['Know the three pillars: metrics, logs, traces', 'Write structured logs', 'Collect and query logs with Loki', 'Read a distributed trace', 'Instrument with OpenTelemetry', 'Jump between metrics, logs and traces'],
  scenes: [
    {
      tag: 'SETUP', n: 'Three pillars', t: 'Metrics, logs and traces answer different questions',
      stats: [['Metrics', 'is something wrong?'], ['Logs', 'what happened?'], ['Traces', 'where is it slow?'], ['Stack', 'Prometheus · Loki · Tempo']],
      say: 'Observability rests on three kinds of data. Metrics are cheap numbers that tell you something is wrong, like error rate rising. Logs are detailed event records that tell you what happened, like the exact error message. Traces follow one request through every service it touches, showing where time was spent. Together they take you from alert to root cause.',
      key: '<b>Metrics</b>: is it broken? <b>Logs</b>: what happened? <b>Traces</b>: where in the chain?',
      cmd: 'Prometheus → metrics\nLoki       → logs\nTempo      → traces\nGrafana    → one place to explore all three',
      svg: () =>
        [['Metrics', 'is it broken?', 'cheap · aggregated'], ['Logs', 'what happened?', 'detailed · per event'], ['Traces', 'where is it slow?', 'per request · across services']].map(([t, q, s], i) =>
          `<g class="pop" ${d(0.2 + i * 0.4)}><rect x="${30 + i * 230}" y="60" width="200" height="240" rx="16" fill="${i === 0 ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2.5"/><text x="${130 + i * 230}" y="110" text-anchor="middle" style="font:700 22px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">${t}</text><text class="h" x="${130 + i * 230}" y="170" text-anchor="middle">${q}</text><text class="s" x="${130 + i * 230}" y="200" text-anchor="middle">${s}</text><text class="m" x="${130 + i * 230}" y="260" text-anchor="middle">${['Prometheus', 'Loki', 'Tempo'][i]}</text></g>`).join(''),
    },
    {
      tag: 'STRUCTURE', n: 'Structured logs', t: 'Log as JSON, not as sentences',
      stats: [['Format', 'JSON'], ['Fields', 'level · msg · trace_id · user'], ['Search', 'by field'], ['Never log', 'passwords, tokens']],
      say: 'A log line like user forty two failed to pay is easy for people but hard for machines. Structured logs write each event as JSON with named fields: level, message, user ID, order ID and the trace ID. Now you can filter and count by any field. Include a request or trace ID so you can follow one request, and never log passwords, tokens or card numbers.',
      key: 'Structured <b>JSON logs</b> with a <b>trace_id</b> on every line. Never log secrets or personal data.',
      cmd: '{"ts":"2026-12-12T10:42:07Z","level":"error","msg":"payment failed",\n "user_id":42,"order_id":"A-981","trace_id":"4bf92f3577b34da6","reason":"card_declined"}',
      svg: () =>
        zone(20, 40, 680, 120, 'UNSTRUCTURED', 0.1) + txt(40, 110, 'Dec 12 10:42 ERROR user 42 failed to pay for order A-981 (card declined)', 'm', 0.3, 'start') +
        zone(20, 190, 680, 160, 'STRUCTURED', 0.8) + [['level', 'error'], ['msg', 'payment failed'], ['user_id', '42'], ['order_id', 'A-981'], ['trace_id', '4bf92f…'], ['reason', 'card_declined']].map(([k, v], i) => `<g class="pop" ${d(1 + i * 0.12)}><rect x="${40 + (i % 3) * 220}" y="${225 + Math.floor(i / 3) * 56}" width="200" height="42" rx="8" fill="var(--cz)" stroke="var(--c)"/><text class="m" x="${52 + (i % 3) * 220}" y="${251 + Math.floor(i / 3) * 56}" style="font-size:12.5px"><tspan style="fill:var(--c);font-weight:600">${k}</tspan> ${v}</text></g>`).join(''),
    },
    {
      tag: 'LOKI', n: 'Loki', t: 'Collect logs with Loki, query with LogQL',
      stats: [['Agent', 'Alloy / Promtail'], ['Indexes', 'labels only'], ['Storage', 'S3, cheap'], ['Query', 'LogQL']],
      say: 'An agent like Grafana Alloy runs on each node, reads container logs and ships them to Loki with labels such as namespace, app and pod. Loki only indexes those labels, not every word, and stores the log text compressed in object storage like S3, which keeps it cheap. You query with LogQL: pick streams by label, then filter and parse lines, and even turn them into metrics.',
      key: 'Loki indexes <b>labels only</b> and stores logs cheaply in S3. LogQL: <code>{app="web"} |= "error" | json</code>.',
      cmd: '{namespace="shop", app="web"} | json | level="error" | line_format "{{.msg}} {{.trace_id}}"\nsum by (reason) (count_over_time({app="web"} | json | level="error" [5m]))',
      svg: () =>
        [0, 1, 2].map((i) => node(20, 50 + i * 100, 150, 56, `node-${i + 1}`, 'Alloy agent', 0.1 + i * 0.15) + wire(`M170 ${78 + i * 100} L260 180`, 0.5 + i * 0.1)).join('') +
        node(260, 140, 150, 80, 'Loki', 'labels index', 0.9, 'var(--cz)') + wire('M335 220 L335 280', 1.2) +
        `<g class="pop" ${d(1.3)}><path d="M275 280 L395 280 L382 350 L288 350 Z" fill="var(--zone)" stroke="var(--c)" stroke-width="2"/><text class="s" x="335" y="322" text-anchor="middle" style="font-weight:600;fill:var(--ink)">S3 chunks</text></g>` +
        wire('M410 180 L460 180', 1.5) + term(460, 120, 240, ['{app="web"} |= "error"', '10:42 payment failed', '10:43 payment failed'], 1.7),
    },
    {
      tag: 'TRACES', n: 'Traces', t: 'A trace shows one request across services',
      stats: [['Trace', '4bf92f3577b34da6'], ['Spans', '6'], ['Total', '820 ms'], ['Slowest', 'payments → bank API 610 ms']],
      say: 'When one click touches many services, logs alone cannot tell you where the time went. A distributed trace follows a single request. Each piece of work is a span, with a start, a duration and a parent. Laid out on a timeline, it is obvious that the checkout request took eight hundred twenty milliseconds, and six hundred ten of them were waiting for the bank\'s API.',
      key: 'A <b>trace</b> = tree of <b>spans</b> on a timeline. The longest bar is where to look.',
      cmd: 'trace 4bf92f3577b34da6  820 ms\n└ web  POST /checkout\n  ├ cart-svc  GET /cart        40 ms\n  └ payments  POST /charge    700 ms\n     └ bank-api  authorize    610 ms',
      svg: () =>
        `<g class="pop"><line x1="160" y1="40" x2="680" y2="40" stroke="var(--line)" stroke-width="2"/><text class="s" x="160" y="32">0 ms</text><text class="s" x="680" y="32" text-anchor="end">820 ms</text></g>` +
        [['web', 'POST /checkout', 0, 820, 0], ['auth', 'verify token', 10, 20, 1], ['cart', 'GET /cart', 35, 40, 1], ['payments', 'POST /charge', 80, 700, 1], ['bank-api', 'authorize', 120, 610, 2], ['db', 'INSERT order', 790, 25, 1]].map(([svc, t, start, dur, depth], i) =>
          txt(30 + depth * 12, 78 + i * 50, svc, 'h', 0.2 + i * 0.25, 'start') + span(160 + (start / 820) * 520, 58 + i * 50, Math.max(28, (dur / 820) * 520), dur > 100 ? `${t} · ${dur} ms` : '', 0.3 + i * 0.25, svc === 'bank-api' ? '#e5383b' : 'var(--c)')).join(''),
    },
    {
      tag: 'OTEL', n: 'OpenTelemetry', t: 'OpenTelemetry: one standard to instrument everything',
      stats: [['Standard', 'OpenTelemetry'], ['SDKs', 'all major languages'], ['Auto-instrument', 'HTTP, DB, gRPC'], ['Collector', 'routes to any backend']],
      say: 'OpenTelemetry is the open standard for producing traces, metrics and logs. Add its SDK or auto instrumentation to your services and it creates spans for incoming requests, outgoing HTTP calls and database queries, and passes the trace ID along in headers. The OpenTelemetry Collector receives this data and sends it to Tempo, Prometheus, Loki or a vendor, without changing your code.',
      key: 'Instrument once with <b>OpenTelemetry</b>; the <b>Collector</b> sends data to any backend.',
      cmd: '$ pip install opentelemetry-distro opentelemetry-exporter-otlp\n$ opentelemetry-bootstrap -a install\n$ OTEL_SERVICE_NAME=web OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4317 \\\n    opentelemetry-instrument python app.py',
      svg: () =>
        ['web', 'cart', 'payments'].map((s, i) => node(20, 50 + i * 100, 160, 60, s, 'OTel SDK', 0.2 + i * 0.15) + wire(`M180 ${80 + i * 100} L280 180`, 0.6)).join('') +
        node(280, 140, 170, 80, 'OTel Collector', 'receive · process · export', 0.9, 'var(--cz)') +
        [['Tempo', 'traces'], ['Prometheus', 'metrics'], ['Loki', 'logs']].map(([t, s], i) => wire(`M450 180 L540 ${80 + i * 100}`, 1.2) + node(540, 50 + i * 100, 160, 60, t, s, 1.4 + i * 0.15)).join(''),
    },
    {
      tag: 'CORRELATE', n: 'Correlate', t: 'From alert to root cause in three clicks',
      stats: [['1', 'metric spike'], ['2', 'exemplar → trace'], ['3', 'trace → logs'], ['Glue', 'trace_id']],
      say: 'The real power comes from linking them. An alert fires on a latency spike. In Grafana, click a slow point on the latency graph: an exemplar takes you to an actual trace from that moment. The trace shows the bank API call was slow. Click the span and see the logs with the same trace ID, which say the bank returned timeouts. The trace ID is the glue.',
      key: 'Put <b>trace_id</b> in logs and exemplars. Then jump <b>metric → trace → logs</b> in seconds.',
      cmd: 'Grafana: latency panel → exemplar (trace_id) → Tempo trace → "Logs for this span" → Loki',
      svg: () =>
        node(30, 140, 180, 90, '1 · Metric', 'p95 spike at 10:42', 0.2, 'var(--cz)') + wire('M210 185 L270 185', 0.6) + txt(240, 125, 'exemplar', 'm', 0.6) +
        node(270, 140, 180, 90, '2 · Trace', 'bank-api 610 ms', 0.9, 'var(--cz)') + wire('M450 185 L510 185', 1.3) + txt(480, 125, 'trace_id', 'm', 1.3) +
        node(510, 140, 180, 90, '3 · Logs', 'bank timeout', 1.6, 'var(--cz)') +
        txt(360, 300, 'root cause: the bank API, not our code', 'h', 2.1),
    },
  ],
};
