// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const backends = (del, labels = ['app-1', 'app-2', 'app-3'], subs = ['', '', ''], hot = -1, dead = -1) =>
  labels.map((l, i) => node(520, 45 + i * 110, 170, 60, l, subs[i], del + i * 0.15, i === hot ? 'var(--cz)' : 'var(--card)', i === dead ? '#e5383b' : 'var(--c)') + wire(`M380 190 L520 ${75 + i * 110}`, del + 0.2, i === dead ? 'var(--line)' : 'var(--c)')).join('');
const lb = (sub = 'nginx · HAProxy · ALB', del = 0.3) => node(220, 150, 160, 80, 'Load balancer', sub, del, 'var(--cz)');
const users = (del = 0.1) => node(20, 160, 130, 60, 'Users', '', del, 'var(--card)', 'var(--line)') + wire('M150 190 L220 190', del + 0.2);

export const loadBalancers: Lesson = {
  id: 'load-balancers', t: 'Load Balancers and Reverse Proxies', min: 9, lvl: 'Intermediate',
  will: ['Know why one server is never enough', 'Compare balancing algorithms', 'Use health checks to drop bad servers', 'Tell layer 4 from layer 7', 'Use nginx as a reverse proxy', 'Scale out behind a load balancer'],
  scenes: [
    {
      tag: 'SETUP', n: 'Why', t: 'One server is a single point of failure',
      stats: [['Servers', '1 → 3'], ['Max load', '3×'], ['If one dies', 'still up'], ['Users see', '1 address']],
      say: 'With a single server, its limits are your limits, and when it goes down so does your site. A load balancer sits in front of several identical servers. Users only ever see one address, the load balancer. It passes each request to one of the servers behind it, so you can handle more traffic and survive a server failing.',
      key: 'A load balancer gives you <b>scale and redundancy</b> behind <b>one stable address</b>.',
      cmd: '$ dig +short shop.example.com\n13.235.10.4      # the load balancer, not a server',
      svg: () => users() + lb() + backends(0.7) + dot('M150 190 L380 190 L520 75', 2, 'var(--c)', 1.2, 6) + dot('M150 190 L380 190 L520 185', 2, 'var(--c)', 1.9, 6) + dot('M150 190 L380 190 L520 295', 2, 'var(--c)', 2.6, 6),
    },
    {
      tag: 'ALGORITHMS', n: 'Algorithms', t: 'How the next server is chosen',
      stats: [['Round robin', 'take turns'], ['Least conn', 'least busy'], ['IP hash', 'same user, same server'], ['Weighted', 'bigger gets more']],
      say: 'Round robin simply takes turns: one, two, three, one, two, three. Least connections sends the request to whichever server is handling the fewest right now, which is better when some requests are slow. IP hash always sends the same client to the same server. Weights let a bigger server take a bigger share.',
      key: 'Default to <b>round robin</b>; switch to <b>least connections</b> when request times vary a lot.',
      cmd: 'upstream app {\n    least_conn;\n    server 10.0.11.5:8000 weight=2;\n    server 10.0.11.6:8000;\n}',
      svg: () => users() + lb('least_conn', 0.3) + backends(0.6, ['app-1', 'app-2', 'app-3'], ['12 active', '3 active', '9 active'], 1) +
        `<g class="pop" ${d(1.4)}><rect x="530" y="185" width="150" height="8" rx="4" fill="var(--zone)"/><rect x="530" y="185" width="30" height="8" rx="4" fill="var(--c)"/></g>` +
        dot('M150 190 L380 190 L520 185', 1.6, 'var(--c)', 1.6, 7) + dot('M150 190 L380 190 L520 185', 1.6, 'var(--c)', 2.4, 7),
    },
    {
      tag: 'HEALTH', n: 'Health checks', t: 'Health checks drop broken servers',
      stats: [['Check', 'GET /health'], ['Every', '10 s'], ['Unhealthy after', '3 fails'], ['Healthy', '2 of 3']],
      say: 'The load balancer keeps asking every server, are you OK, usually by calling a health endpoint every few seconds. If a server fails a few checks in a row, it is taken out of rotation and gets no traffic. When it starts passing again, it is added back. Users never notice that one server crashed.',
      key: 'A good <code>/health</code> endpoint checks the app <b>and its key dependencies</b>, and answers fast.',
      cmd: '$ curl -i http://10.0.11.6:8000/health\nHTTP/1.1 503 Service Unavailable\n{"db":"down"}',
      svg: () => users() + lb('health checks', 0.3) + backends(0.6, ['app-1', 'app-2', 'app-3'], ['200 OK', '503 · removed', '200 OK'], -1, 1) + cross(538, 160, 1.6) +
        dot('M150 190 L380 190 L520 75', 1.8, 'var(--c)', 2, 6) + dot('M150 190 L380 190 L520 295', 1.8, 'var(--c)', 2.6, 6),
    },
    {
      tag: 'LAYERS', n: 'L4 vs L7', t: 'Layer 4 sees ports, layer 7 sees URLs',
      stats: [['L4', 'TCP / UDP'], ['L7', 'HTTP'], ['Path rule', '/api → api'], ['Examples', 'NLB vs ALB']],
      say: 'A layer four load balancer works with TCP connections. It sees IP addresses and ports, and is very fast, but it cannot read the request. A layer seven load balancer understands HTTP. It can read the URL, headers and cookies, so it can send slash api to the API servers and slash images to a storage service.',
      key: '<b>L4</b>: fast, any TCP protocol. <b>L7</b>: smart routing by host, path or header.',
      cmd: 'location /api/   { proxy_pass http://api; }\nlocation /static/ { root /srv/static; }\nlocation /       { proxy_pass http://web; }',
      svg: () => users() + node(220, 150, 160, 80, 'L7 balancer', 'reads the URL', 0.3, 'var(--cz)') +
        [['/api/*', 'api servers'], ['/static/*', 'file storage'], ['/*', 'web servers']].map(([p, s], i) => wire(`M380 190 L520 ${75 + i * 110}`, 0.6 + i * 0.2) + node(520, 45 + i * 110, 170, 60, p, s, 0.8 + i * 0.2)).join('') +
        dot('M150 190 L380 190 L520 75', 2, 'var(--c)', 1.4, 6) + txt(300, 290, 'GET /api/cart', 'm', 1.4),
    },
    {
      tag: 'PROXY', n: 'Reverse proxy', t: 'A reverse proxy does more than balance',
      stats: [['TLS', 'terminated'], ['gzip', 'on'], ['Cache hits', '62%'], ['Rate limit', '10 req/s']],
      say: 'A reverse proxy like nginx sits in front of your apps and handles common jobs so the apps do not have to. It ends the HTTPS connection, so apps can speak plain HTTP inside your network. It compresses responses, caches repeated answers, limits how fast one client can call you, and adds security headers.',
      key: 'Let the proxy handle <b>TLS, compression, caching and rate limits</b>; keep apps simple.',
      cmd: 'server {\n  listen 443 ssl;\n  gzip on;\n  limit_req zone=perip burst=20;\n  location / { proxy_pass http://app; }\n}',
      svg: () => users() + `<g class="pop" ${d(0.3)}><rect x="220" y="60" width="220" height="260" rx="14" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="330" y="90" text-anchor="middle">nginx</text></g>` +
        ['TLS termination', 'Compression', 'Cache', 'Rate limit', 'Security headers'].map((t, i) => node(240, 105 + i * 42, 180, 34, t, '', 0.6 + i * 0.2, 'var(--card)', 'var(--line)')).join('') +
        wire('M440 190 L520 190', 1.8) + node(520, 155, 170, 70, 'app', 'plain HTTP inside', 2) + dot('M150 190 L220 190 L440 190 L520 190', 2, 'var(--c)', 2.2, 6),
    },
    {
      tag: 'SCALE', n: 'Scale out', t: 'Add servers when traffic grows',
      stats: [['Servers', '3 → 5'], ['CPU target', '60%'], ['Scale step', '+2'], ['Downtime', 'none']],
      say: 'Because users only talk to the load balancer, you can add or remove servers behind it at any time. Auto scaling watches a metric such as CPU, and when it rises above the target it launches new servers, which register with the load balancer and start getting traffic once they pass health checks. When traffic falls, the extra servers are removed.',
      key: 'Stateless apps + load balancer + auto scaling = <b>capacity that follows traffic</b>.',
      cmd: '$ aws autoscaling set-desired-capacity --auto-scaling-group-name web --desired-capacity 5',
      svg: () => users() + lb('target: CPU 60%', 0.3) +
        [0, 1, 2, 3, 4].map((i) => node(520, 20 + i * 70, 170, 52, 'app-' + (i + 1), i > 2 ? 'new · registering' : 'healthy', i > 2 ? 1.6 + (i - 3) * 0.4 : 0.6 + i * 0.15, i > 2 ? 'var(--cz)' : 'var(--card)') + wire(`M380 190 L520 ${46 + i * 70}`, i > 2 ? 1.8 + (i - 3) * 0.4 : 0.8)).join(''),
    },
  ],
};
