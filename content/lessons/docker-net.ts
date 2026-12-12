// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const c = (x, y, t, s, del, hot) => node(x, y, 140, 56, t, s, del, hot ? 'var(--cz)' : 'var(--card)');
const disk = (x, y, t, del) =>
  `<g class="pop" ${d(del)}><ellipse cx="${x}" cy="${y}" rx="60" ry="14" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><path d="M${x - 60} ${y} L${x - 60} ${y + 60} A60 14 0 0 0 ${x + 60} ${y + 60} L${x + 60} ${y}" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="${x}" y="${y + 42}" text-anchor="middle">${t}</text></g>`;

export const dockerNet: Lesson = {
  id: 'docker-net', t: 'Container Networking and Volumes', min: 9, lvl: 'Intermediate',
  will: ['Understand the default bridge network', 'Publish ports to the host', 'Use user-defined networks for DNS', 'Know host and none network modes', 'Choose volumes, bind mounts or tmpfs', 'Back up a volume'],
  scenes: [
    {
      tag: 'SETUP', n: 'Bridge', t: 'Every container gets a private IP on a bridge',
      stats: [['Network', 'bridge'], ['Bridge', 'docker0'], ['Subnet', '172.17.0.0/16'], ['Outbound', 'NAT']],
      say: 'When Docker starts a container, it creates a virtual network card inside it and plugs it into a virtual switch on the host called a bridge, by default docker zero. Each container gets a private IP like one seven two dot seventeen dot zero dot two. Containers can reach the internet through NAT, but the outside world cannot reach them unless you publish a port.',
      key: 'By default containers live on a <b>private bridge network</b>: outbound works, inbound needs <code>-p</code>.',
      cmd: '$ docker network ls\nbridge   host   none\n$ docker inspect -f "{{.NetworkSettings.IPAddress}}" web\n172.17.0.2',
      svg: () =>
        zone(20, 30, 680, 330, 'HOST  eth0 49.36.210.17', 0) +
        node(240, 70, 240, 50, 'docker0 bridge', '172.17.0.1', 0.3, 'var(--cz)') +
        [['web', '172.17.0.2'], ['api', '172.17.0.3'], ['db', '172.17.0.4']].map(([t, s], i) => wire(`M360 120 L${130 + i * 230} 200`, 0.6 + i * 0.1) + c(60 + i * 230, 200, t, s, 0.8 + i * 0.15)).join('') +
        txt(360, 310, 'outbound to the internet via NAT · inbound blocked', 's', 1.6),
    },
    {
      tag: 'PORTS', n: 'Publish ports', t: 'Publishing a port opens a door',
      stats: [['Flag', '-p 8080:80'], ['Host port', '8080'], ['Container port', '80'], ['Bind', '0.0.0.0']],
      say: 'The p flag maps a port on the host to a port in the container. Dash p eight zero eight zero colon eighty means traffic to the host on eight zero eight zero is forwarded to port eighty inside the container. Host first, container second. To keep it private to the machine, bind to one two seven dot zero dot zero dot one instead of every interface.',
      key: '<code>-p HOST:CONTAINER</code>. Use <code>-p 127.0.0.1:5432:5432</code> to keep a database off the public network.',
      cmd: '$ docker run -d -p 8080:80 nginx\n$ docker port <id>\n80/tcp -> 0.0.0.0:8080',
      svg: () =>
        node(20, 160, 130, 60, 'Browser', 'host:8080', 0.1, 'var(--card)', 'var(--line)') + wire('M150 190 L250 190', 0.4) +
        zone(250, 50, 450, 290, 'HOST', 0.2) + node(270, 160, 120, 60, ':8080', 'host port', 0.5, 'var(--cz)') + wire('M390 190 L470 190', 0.9) + txt(430, 176, 'forward', 'm', 0.9) +
        `<g class="pop" ${d(1.1)}><rect x="470" y="110" width="210" height="160" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="575" y="140" text-anchor="middle">nginx container</text></g>` + node(510, 160, 130, 60, ':80', 'container port', 1.3, 'var(--cz)') +
        dot('M150 190 L270 190 L390 190 L510 190', 2, 'var(--c)', 1.6, 6) + txt(360, 375, '-p 8080:80  →  host 8080 forwards to container 80', 'm', 2),
    },
    {
      tag: 'DNS', n: 'Custom networks', t: 'User-defined networks give you DNS',
      stats: [['Network', 'shop'], ['DNS', 'by container name'], ['Isolation', 'per network'], ['Default bridge', 'no DNS']],
      say: 'The default bridge network does not let containers find each other by name. Create your own network with docker network create, attach containers to it, and Docker\'s built in DNS resolves each container name. Networks also isolate: containers on the shop network cannot see those on the billing network, which is a simple security boundary.',
      key: 'Always use a <b>user-defined network</b>: name-based DNS plus isolation. That is what Compose does for you.',
      cmd: '$ docker network create shop\n$ docker run -d --name db --network shop postgres:16\n$ docker run --rm --network shop alpine ping -c1 db',
      svg: () =>
        zone(20, 40, 330, 300, 'NETWORK  shop', 0.1) + c(50, 100, 'web', '', 0.3, true) + c(190, 230, 'db', '', 0.5, true) + wire('M190 128 L260 230', 0.8) + txt(250, 160, 'ping db ✓', 'm', 0.8) +
        zone(370, 40, 330, 300, 'NETWORK  billing', 1.1) + c(400, 100, 'invoices', '', 1.3) + c(540, 230, 'ledger-db', '', 1.5) +
        `<path class="pop" ${d(1.9)} d="M190 120 Q370 60 470 100" fill="none" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/>` + cross(355, 80, 2.1) + txt(355, 370, 'web cannot reach billing at all', 's', 2.2),
    },
    {
      tag: 'MODES', n: 'host & none', t: 'Two special network modes',
      stats: [['host', 'shares host network'], ['none', 'no network'], ['host speed', 'no NAT overhead'], ['Use none for', 'batch jobs']],
      say: 'With network host, the container skips the bridge and uses the host\'s network directly. It is a bit faster and sees all host interfaces, but you lose isolation and port mapping. With network none, the container has no network at all except loopback, which is a good fit for jobs that only process local files and should never call out.',
      key: '<b>host</b> = no isolation, max speed (Linux only). <b>none</b> = fully offline. Default to a user-defined bridge.',
      cmd: '$ docker run --network host nginx      # listens on host :80 directly\n$ docker run --network none my-batch-job',
      svg: () =>
        zone(20, 40, 330, 300, '--network host', 0.1) + node(50, 90, 270, 60, 'host eth0 · :80', 'shared', 0.3, 'var(--cz)') + c(115, 200, 'nginx', 'binds :80 on host', 0.6) + wire('M185 200 L185 150', 0.9) +
        zone(370, 40, 330, 300, '--network none', 1.2) + c(465, 140, 'batch job', 'loopback only', 1.4) + cross(535, 90, 1.8) + txt(535, 270, 'no way in, no way out', 's', 2),
    },
    {
      tag: 'STORAGE', n: 'Storage types', t: 'Volumes, bind mounts and tmpfs',
      stats: [['Volume', 'Docker-managed'], ['Bind mount', 'host folder'], ['tmpfs', 'RAM only'], ['Production', 'volumes']],
      say: 'There are three ways to give a container storage. A volume is managed by Docker under its own folder, portable and the best choice for databases. A bind mount maps any folder from the host, great for development or config files, but tied to that host\'s layout. tmpfs keeps data only in memory, fast and gone on stop, good for secrets or scratch files.',
      key: '<b>Volume</b> for data, <b>bind mount</b> for dev and config, <b>tmpfs</b> for in-memory scratch.',
      cmd: '$ docker run -v pgdata:/var/lib/postgresql/data postgres:16\n$ docker run -v "$PWD":/app node:22\n$ docker run --tmpfs /tmp:size=64m app',
      svg: () =>
        [['Volume', '/var/lib/docker/volumes/pgdata', 'databases'], ['Bind mount', '/home/sourabh/app', 'dev, config'], ['tmpfs', 'RAM', 'scratch, secrets']].map(([t, s, u], i) =>
          disk(120 + i * 240, 70, t, 0.2 + i * 0.4) + txt(120 + i * 240, 180, s, 'm', 0.4 + i * 0.4) + txt(120 + i * 240, 205, 'use for: ' + u, 's', 0.5 + i * 0.4) + wire(`M${120 + i * 240} 220 L${120 + i * 240} 270`, 0.6 + i * 0.4) + c(50 + i * 240, 270, 'container', '', 0.7 + i * 0.4)).join(''),
    },
    {
      tag: 'BACKUP', n: 'Backups', t: 'Back up a volume with a throwaway container',
      stats: [['Source', 'pgdata'], ['Archive', 'pgdata.tgz'], ['Helper', 'alpine'], ['Best for DBs', 'pg_dump']],
      say: 'Volumes are not backed up for you. A simple trick is to start a temporary Alpine container that mounts the volume and your current folder, and tar the volume into an archive. For databases it is safer to use the database\'s own dump tool, like pg dump, while it is running, so the backup is consistent.',
      key: 'Volumes need <b>your</b> backups. For databases prefer <code>pg_dump</code>/<code>mysqldump</code> over copying files.',
      cmd: '$ docker run --rm -v pgdata:/data -v "$PWD":/backup alpine \\\n    tar czf /backup/pgdata.tgz -C /data .\n$ docker compose exec db pg_dump -U app shop > shop.sql',
      svg: () =>
        disk(120, 120, 'pgdata', 0.1) + wire('M180 150 L280 150', 0.5) +
        `<g class="pop" ${d(0.6)}><rect x="280" y="100" width="180" height="100" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5" stroke-dasharray="6 4"/><text class="h" x="370" y="138" text-anchor="middle">alpine</text><text class="m" x="370" y="162" text-anchor="middle">tar czf …</text><text class="s" x="370" y="184" text-anchor="middle">--rm: deleted after</text></g>` +
        wire('M460 150 L540 150', 1.1) + node(540, 120, 160, 60, 'pgdata.tgz', 'in ./backup', 1.3, 'var(--cz)') + dot('M180 150 L280 150 L460 150 L540 150', 2, 'var(--c)', 1.5, 6) +
        term(120, 270, 480, ['$ docker compose exec db pg_dump -U app shop > shop.sql'], 2),
    },
  ],
};
