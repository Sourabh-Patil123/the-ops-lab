// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const yml = (x, y, w, lines, hot = [], del = 0) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${24 + lines.length * 21}" rx="10" fill="#0d1222"/>` +
  lines.map((l, i) => `${hot.includes(i) ? `<rect class="pop" ${d(del + 0.4 + hot.indexOf(i) * 0.4)} x="${x + 6}" y="${y + 13 + i * 21}" width="${w - 12}" height="21" rx="4" fill="var(--c)" opacity=".3"/>` : ''}<text class="m" xml:space="preserve" x="${x + 14}" y="${y + 28 + i * 21}" style="white-space:pre;font-size:12.5px;fill:${/^\s*#/.test(l) ? '#8b95b5' : /^\S/.test(l) ? '#7ee2a8' : '#d6e2ff'}">${l}</text>`).join('') + `</g>`;
const ctr = (x, y, t, s, del, hot) => node(x, y, 150, 60, t, s, del, hot ? 'var(--cz)' : 'var(--card)');

export const compose: Lesson = {
  id: 'compose', t: 'Multi-container Apps with Compose', min: 10, lvl: 'Beginner',
  will: ['Describe a whole app in compose.yaml', 'Start everything with one command', 'Let services find each other by name', 'Keep data in named volumes', 'Wait for dependencies with health checks', 'Use Compose day to day'],
  scenes: [
    {
      tag: 'SETUP', n: 'Why Compose', t: 'Real apps are several containers',
      stats: [['Services', '3'], ['Commands', '1'], ['File', 'compose.yaml'], ['Network', 'auto']],
      say: 'A real app is rarely one container. Here we have a web app, a Postgres database and a Redis cache. Starting each with a long docker run command, with the right ports, networks and volumes, is slow and easy to get wrong. Docker Compose describes the whole set in one YAML file and starts it with one command.',
      key: 'Compose = <b>your whole local stack as code</b>, started with <code>docker compose up</code>.',
      cmd: '$ docker compose up -d\n✔ Network shop_default  Created\n✔ Container shop-db-1   Healthy\n✔ Container shop-web-1  Started',
      svg: () =>
        term(20, 40, 330, ['$ docker network create shop', '$ docker volume create pgdata', '$ docker run -d --name db --net shop \\', '   -v pgdata:/var/lib/postgresql/data …', '$ docker run -d --name cache --net shop …', '$ docker run -d --name web -p 8000:8000 …'], 0.1) +
        `<g class="pop" ${d(0.9)}><text x="185" y="250" text-anchor="middle" style="font:700 30px 'Space Grotesk',Inter,sans-serif;fill:#e5383b">6 commands</text></g>` +
        `<g class="pop" ${d(1.4)}><rect x="380" y="40" width="320" height="190" rx="14" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="540" y="70" text-anchor="middle">compose.yaml</text></g>` + ctr(395, 90, 'web', ':8000', 1.7) + ctr(545, 90, 'db', 'postgres:16', 1.9) + ctr(470, 160, 'cache', 'redis:7', 2.1) +
        term(380, 260, 320, ['$ docker compose up -d'], 2.4) + `<g class="pop" ${d(2.6)}><text x="540" y="345" text-anchor="middle" style="font:700 22px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">1 command</text></g>`,
    },
    {
      tag: 'FILE', n: 'compose.yaml', t: 'One file describes every service',
      stats: [['services', '3'], ['ports', '8000:8000'], ['volumes', 'pgdata'], ['env', '.env file']],
      say: 'Under services, each entry is a container. web is built from the Dockerfile in this folder and publishes port eight thousand. db uses the official Postgres image, takes its password from an environment file, and stores data in a named volume. cache is plain Redis. Compose reads this and creates everything in the right order.',
      key: 'Each <b>service</b> = one container definition: <code>image</code> or <code>build</code>, <code>ports</code>, <code>environment</code>, <code>volumes</code>.',
      cmd: '$ docker compose config   # validate and print the final file\n$ docker compose ps',
      svg: () =>
        yml(20, 20, 380, ['services:', '  web:', '    build: .', '    ports: ["8000:8000"]', '    env_file: .env', '    depends_on: [db, cache]', '  db:', '    image: postgres:16', '    volumes: [pgdata:/var/lib/postgresql/data]', '  cache:', '    image: redis:7', 'volumes:', '  pgdata: {}'], [1, 6, 9], 0.1) +
        ctr(460, 50, 'web', 'built from ./Dockerfile', 0.6, true) + ctr(460, 160, 'db', 'postgres:16 + volume', 1, true) + ctr(460, 270, 'cache', 'redis:7', 1.4, true) +
        wire('M400 70 L460 80', 0.6) + wire('M400 175 L460 190', 1) + wire('M400 238 L460 300', 1.4),
    },
    {
      tag: 'NETWORK', n: 'Service names', t: 'Services find each other by name',
      stats: [['Network', 'shop_default'], ['DNS', 'built in'], ['web → db', 'db:5432'], ['Exposed', 'only 8000']],
      say: 'Compose puts all the services on a private network with built in DNS. Inside it, the web app reaches the database simply at db, port five four three two, and Redis at cache, port six three seven nine. No IP addresses to look up. Only the ports you publish, here eight thousand, can be reached from your laptop.',
      key: 'Use the <b>service name as the hostname</b>: <code>DATABASE_URL=postgres://app@db:5432/shop</code>.',
      cmd: '$ docker compose exec web getent hosts db\n172.20.0.3      db',
      svg: () =>
        node(20, 160, 130, 60, 'Browser', 'localhost:8000', 0.1, 'var(--card)', 'var(--line)') + wire('M150 190 L230 190', 0.4) +
        zone(230, 30, 470, 330, 'NETWORK  shop_default', 0.3) + ctr(260, 160, 'web', ':8000 published', 0.6, true) +
        ctr(520, 70, 'db', 'db:5432', 0.9) + ctr(520, 250, 'cache', 'cache:6379', 1.1) +
        wire('M410 180 L520 100', 1.4) + wire('M410 200 L520 280', 1.6) + txt(470, 128, 'db:5432', 'm', 1.4) + txt(470, 262, 'cache:6379', 'm', 1.6) +
        dot('M150 190 L260 190', 1, 'var(--c)', 1.8, 6) + dot('M410 180 L520 100', 1, 'var(--c)', 2.4, 6) + cross(195, 100, 2) + txt(150, 80, 'db not reachable from outside', 's', 2),
    },
    {
      tag: 'DATA', n: 'Volumes', t: 'Named volumes keep your data',
      stats: [['Volume', 'pgdata'], ['Survives', 'down, rebuild'], ['Lost by', 'down -v'], ['Bind mount', './src → /app']],
      say: 'Containers are disposable, and anything written inside them disappears when they are removed. A named volume is storage managed by Docker that lives outside the container, so the database keeps its data across restarts and rebuilds. For development, a bind mount maps your source folder into the container, so code changes show up instantly.',
      key: '<b>Named volume</b> for data that must survive. <b>Bind mount</b> to edit code live. <code>down -v</code> deletes volumes.',
      cmd: '$ docker compose down        # containers gone, data kept\n$ docker compose down -v     # also deletes pgdata!',
      svg: () =>
        ctr(60, 60, 'db container', 'v1 · removed', 0.1) + cross(135, 90, 0.8) + wire('M135 120 L135 200', 0.4) +
        `<g class="pop" ${d(0.3)}><ellipse cx="135" cy="215" rx="70" ry="16" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><path d="M65 215 L65 290 A70 16 0 0 0 205 290 L205 215" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="135" y="262" text-anchor="middle">pgdata</text></g>` +
        ctr(270, 60, 'db container', 'v2 · new', 1.2, true) + wire('M345 120 L205 230', 1.5) + txt(300, 200, 'same data', 's', 1.6) +
        zone(460, 40, 240, 290, 'DEV: BIND MOUNT', 1.8) + node(480, 80, 200, 56, './src on laptop', 'you edit here', 2, 'var(--card)', 'var(--line)') + wire('M580 136 L580 200', 2.2) + node(480, 200, 200, 56, '/app in container', 'sees it instantly', 2.4, 'var(--cz)'),
    },
    {
      tag: 'ORDER', n: 'Health checks', t: 'Wait until the database is really ready',
      stats: [['depends_on', 'service_healthy'], ['Check', 'pg_isready'], ['Interval', '5 s'], ['Race bugs', 'gone']],
      say: 'depends on alone only waits for the database container to start, not for Postgres to accept connections, so the web app may crash on boot. Add a health check to the database, such as pg is ready, and make web depend on the condition service healthy. Compose then waits until the database actually answers before starting the app.',
      key: '<code>depends_on: { db: { condition: service_healthy } }</code> + a <b>healthcheck</b> = no startup race.',
      cmd: '  db:\n    healthcheck:\n      test: ["CMD", "pg_isready", "-U", "app"]\n      interval: 5s\n  web:\n    depends_on:\n      db: { condition: service_healthy }',
      svg: () =>
        `<g class="pop"><line x1="60" y1="300" x2="680" y2="300" stroke="var(--line)" stroke-width="3"/><text class="s" x="60" y="325">0 s</text><text class="s" x="680" y="325" text-anchor="end">8 s</text></g>` +
        `<g class="pop" ${d(0.3)}><rect x="60" y="80" width="400" height="44" rx="8" fill="#e0a100" opacity=".85"/><text x="260" y="108" text-anchor="middle" style="fill:#fff;font-weight:600">db starting · health: starting</text></g>` +
        `<g class="pop" ${d(1.2)}><rect x="460" y="80" width="220" height="44" rx="8" fill="#12a150"/><text x="570" y="108" text-anchor="middle" style="fill:#fff;font-weight:600">healthy</text></g>` +
        `<g class="pop" ${d(1.8)}><rect x="460" y="170" width="220" height="44" rx="8" fill="var(--c)"/><text x="570" y="198" text-anchor="middle" style="fill:#fff;font-weight:600">web starts</text></g>` +
        `<g class="pop" ${d(1)}><rect x="60" y="170" width="400" height="44" rx="8" fill="var(--zone)" stroke="var(--line)" stroke-dasharray="6 4"/><text x="260" y="198" text-anchor="middle" style="fill:var(--mute);font-weight:600">web waits</text></g>` +
        `<line class="pop" ${d(1.4)} x1="460" y1="60" x2="460" y2="300" stroke="var(--c)" stroke-width="2" stroke-dasharray="4 4"/>` + txt(460, 50, 'pg_isready ✓', 'm', 1.4),
    },
    {
      tag: 'DAILY', n: 'Daily use', t: 'The commands you will use every day',
      stats: [['up -d', 'start'], ['logs -f', 'watch'], ['exec', 'shell in'], ['down', 'stop']],
      say: 'Day to day you need only a handful of commands. Up dash d starts everything in the background. Logs dash f follows the output of one or all services. Exec opens a shell or runs a command inside a running service. Up dash dash build rebuilds after you change the Dockerfile. Down stops and removes it all. Compose is perfect for laptops and CI; in production you usually move to Kubernetes.',
      key: 'Compose shines for <b>local dev and CI</b>. For production clusters, the same ideas move to <b>Kubernetes</b>.',
      cmd: '$ docker compose up -d --build\n$ docker compose logs -f web\n$ docker compose exec db psql -U app shop\n$ docker compose down',
      svg: () =>
        [['up -d --build', 'start / rebuild'], ['ps', 'what is running'], ['logs -f web', 'follow logs'], ['exec web sh', 'shell inside'], ['restart web', 'restart one'], ['down', 'stop + remove']].map(([c, s], i) =>
          `<g class="pop" ${d(0.2 + i * 0.25)}><rect x="${30 + (i % 2) * 340}" y="${40 + Math.floor(i / 2) * 105}" width="320" height="85" rx="12" fill="${i === 0 ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2"/><text class="m" x="${50 + (i % 2) * 340}" y="${75 + Math.floor(i / 2) * 105}" style="font-weight:600">docker compose ${c}</text><text class="s" x="${50 + (i % 2) * 340}" y="${100 + Math.floor(i / 2) * 105}">${s}</text></g>`).join(''),
    },
  ],
};
