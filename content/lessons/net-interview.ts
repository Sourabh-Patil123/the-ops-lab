// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;

export const netInterview: Lesson = {
  id: 'net-interview', t: 'Networking Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Compare TCP and UDP clearly', 'Name the DNS record types', 'Know the ports everyone asks about', 'Explain the OSI layers in one breath', 'Debug "I can\'t connect" layer by layer', 'Explain what a CDN does'],
  scenes: [
    {
      tag: 'Q1', n: 'TCP vs UDP', t: 'TCP vs UDP: when would you use each?',
      stats: [['TCP', 'reliable, ordered'], ['UDP', 'fast, no guarantees'], ['TCP for', 'HTTP, SSH, DB'], ['UDP for', 'DNS, video, games']],
      say: 'TCP sets up a connection with a handshake, numbers every packet, resends anything lost and delivers it all in order. That reliability costs time. UDP just fires packets with no handshake and no resends. It is faster and lighter, which suits DNS lookups, voice, video and games, where a late packet is useless anyway. HTTP three runs on QUIC, which builds reliability on top of UDP.',
      key: '<b>TCP</b> = reliable and ordered. <b>UDP</b> = fast and fire-and-forget. Pick by whether late data is still useful.',
      cmd: '$ ss -tuln\nudp  UNCONN 0.0.0.0:53\ntcp  LISTEN 0.0.0.0:443',
      svg: () => q(1, 'TCP vs UDP: when would you use each?') +
        zone(20, 80, 330, 280, 'TCP', 0.2) + zone(370, 80, 330, 280, 'UDP', 0.4) +
        ['SYN', 'SYN-ACK', 'ACK', 'data 1', 'data 2 lost → resend', 'data 2'].map((t, i) => node(40, 108 + i * 40, 290, 32, t, '', 0.6 + i * 0.2, i === 4 ? 'var(--card)' : 'var(--cz)', i === 4 ? '#e5383b' : 'var(--c)')).join('') +
        ['data 1', 'data 2 (lost, gone)', 'data 3', 'data 4'].map((t, i) => node(390, 108 + i * 40, 290, 32, t, '', 0.8 + i * 0.15, i === 1 ? 'var(--card)' : 'var(--cz)', i === 1 ? 'var(--line)' : 'var(--c)')).join('') +
        txt(535, 300, 'no handshake, no resend', 's', 1.6) + txt(535, 322, 'lowest latency', 'h', 1.7),
    },
    {
      tag: 'Q2', n: 'DNS records', t: 'Which DNS record types should you know?',
      stats: [['A', 'IPv4'], ['AAAA', 'IPv6'], ['CNAME', 'alias'], ['MX / TXT', 'mail, verification']],
      say: 'An A record maps a name to an IPv4 address, and AAAA to an IPv6 address. A CNAME makes one name an alias of another, but you cannot put a CNAME at the bare domain. MX says where email goes. TXT holds text, used for domain verification and email security like SPF. NS lists the name servers for the zone. And every record has a TTL, how long it may be cached.',
      key: '<b>A, AAAA, CNAME, MX, TXT, NS</b>, plus <b>TTL</b>. Lower the TTL before a planned migration.',
      cmd: '$ dig example.com MX +short\n10 mail.example.com.\n$ dig www.example.com CNAME +short\nexample.com.',
      svg: () => q(2, 'Which DNS record types should you know?') +
        [['A', 'shop → 93.184.215.34'], ['AAAA', 'shop → 2606:2800::1'], ['CNAME', 'www → shop.example.com'], ['MX', 'mail → mail.example.com'], ['TXT', '"v=spf1 include:_spf…"'], ['NS', 'ns1.example-dns.net']].map(([t, s], i) =>
          `<g class="pop" ${d(0.3 + i * 0.25)}><rect x="${40 + (i % 2) * 340}" y="${85 + Math.floor(i / 2) * 90}" width="80" height="60" rx="10" fill="var(--c)"/><text x="${80 + (i % 2) * 340}" y="${121 + Math.floor(i / 2) * 90}" text-anchor="middle" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">${t}</text><rect x="${126 + (i % 2) * 340}" y="${85 + Math.floor(i / 2) * 90}" width="214" height="60" rx="10" fill="var(--card)" stroke="var(--line)"/><text class="m" x="${136 + (i % 2) * 340}" y="${120 + Math.floor(i / 2) * 90}" style="font-size:12px">${s}</text></g>`).join(''),
    },
    {
      tag: 'Q3', n: 'Ports', t: 'Which ports should you know by heart?',
      stats: [['Range', '0–65535'], ['Well-known', '0–1023'], ['Find listener', 'ss -tlnp'], ['Test', 'nc -zv']],
      say: 'A port picks which program on a machine gets the traffic. Know the common ones: twenty two for SSH, fifty three for DNS, eighty for HTTP, four four three for HTTPS, five four three two for PostgreSQL, three three oh six for MySQL, six three seven nine for Redis, and six four four three for the Kubernetes API. Use ss to see what is listening and nc to test a port from another machine.',
      key: '<b>22 SSH · 53 DNS · 80 HTTP · 443 HTTPS · 5432 Postgres · 3306 MySQL · 6379 Redis · 6443 k8s API</b>',
      cmd: '$ sudo ss -tlnp | grep 5432\nLISTEN 0 244 0.0.0.0:5432  users:(("postgres",pid=901))\n$ nc -zv db1 5432\nConnection to db1 5432 port [tcp/postgresql] succeeded!',
      svg: () => q(3, 'Which ports should you know by heart?') +
        [['22', 'SSH'], ['53', 'DNS'], ['80', 'HTTP'], ['443', 'HTTPS'], ['5432', 'Postgres'], ['3306', 'MySQL'], ['6379', 'Redis'], ['6443', 'k8s API']].map(([p, s], i) =>
          `<g class="pop" ${d(0.2 + i * 0.18)}><rect x="${30 + (i % 4) * 170}" y="${90 + Math.floor(i / 4) * 130}" width="150" height="110" rx="14" fill="${i === 3 ? 'var(--c)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="2"/><text x="${105 + (i % 4) * 170}" y="${142 + Math.floor(i / 4) * 130}" text-anchor="middle" style="font:700 30px 'Space Grotesk',Inter,sans-serif;fill:${i === 3 ? '#fff' : 'var(--c)'}">${p}</text><text x="${105 + (i % 4) * 170}" y="${172 + Math.floor(i / 4) * 130}" text-anchor="middle" style="font-weight:600;fill:${i === 3 ? '#fff' : 'var(--ink)'}">${s}</text></g>`).join(''),
    },
    {
      tag: 'Q4', n: 'OSI layers', t: 'Explain the OSI model briefly',
      stats: [['Layers', '7'], ['L3', 'IP'], ['L4', 'TCP / UDP'], ['L7', 'HTTP, DNS']],
      say: 'Interviewers want to know you can place things in layers, not recite a list. Layer one is the physical cable or radio. Layer two is local delivery with MAC addresses and switches. Layer three is IP and routing. Layer four is TCP and UDP with ports. Layers five and six are rarely discussed separately. Layer seven is the application protocol, like HTTP or DNS. TLS sits between four and seven.',
      key: 'Know <b>L2 (MAC, switch), L3 (IP, router), L4 (TCP/UDP, ports), L7 (HTTP)</b>, and say where a tool works.',
      cmd: 'ping → L3     nc / telnet → L4     curl → L7\nL4 load balancer sees ports; L7 load balancer sees URLs',
      svg: () => q(4, 'Explain the OSI model briefly') +
        [['7', 'Application', 'HTTP · DNS · SSH', 'curl'], ['6', 'Presentation', 'encoding, TLS*', ''], ['5', 'Session', 'connections', ''], ['4', 'Transport', 'TCP · UDP · ports', 'nc, ss'], ['3', 'Network', 'IP · routing', 'ping, traceroute'], ['2', 'Data link', 'MAC · switches', 'arp'], ['1', 'Physical', 'cable · Wi-Fi', '']].map(([n, t, s, tool], i) => {
          const hot = ['7', '4', '3', '2'].includes(n);
          return `<g class="pop" ${d(0.2 + i * 0.2)}><rect x="${120 - i * 0}" y="${72 + i * 42}" width="480" height="36" rx="8" fill="${hot ? 'var(--cz)' : 'var(--card)'}" stroke="${hot ? 'var(--c)' : 'var(--line)'}" stroke-width="${hot ? 2 : 1}"/><text x="140" y="${95 + i * 42}" style="font:700 14px 'Space Grotesk',Inter,sans-serif;fill:var(--c)">L${n}</text><text class="h" x="180" y="${95 + i * 42}">${t}</text><text class="s" x="330" y="${95 + i * 42}">${s}</text><text class="m" x="590" y="${95 + i * 42}" text-anchor="end" style="font-size:12px">${tool}</text></g>`;
        }).join(''),
    },
    {
      tag: 'Q5', n: "Can't connect", t: '"I can\'t reach the service." How do you debug it?',
      stats: [['DNS', 'dig'], ['Route', 'ping, traceroute'], ['Port', 'nc -zv'], ['App', 'curl -v']],
      say: 'Go up the layers and stop at the first one that fails. Does the name resolve? Use dig. Can you reach the host? Use ping or traceroute, though ping may be blocked. Is the port open? Use nc. If nc fails, check that the service is listening, and check firewalls and security groups. If the port is open, use curl dash v to see the HTTP and TLS details. Then read the service logs.',
      key: 'Bottom up: <b>DNS → route → port → TLS/HTTP → logs</b>. The first failing step tells you who to blame.',
      cmd: '$ dig +short api.internal\n$ nc -zv api.internal 8000\n$ curl -v https://api.internal:8000/health\n$ journalctl -u api -n 50',
      svg: () => q(5, '"I can\'t reach the service." How do you debug it?') +
        [['1', 'Name resolves?', 'dig api.internal', 'ok'], ['2', 'Host reachable?', 'ping · traceroute', 'ok'], ['3', 'Port open?', 'nc -zv host 8000', 'fail'], ['4', 'HTTP / TLS ok?', 'curl -v', ''], ['5', 'Logs', 'journalctl -u api', '']].map(([n, t, c, st], i) =>
          `<g class="pop" ${d(0.3 + i * 0.4)}><circle cx="60" cy="${100 + i * 56}" r="17" fill="${st === 'fail' ? '#e5383b' : st === 'ok' ? '#12a150' : 'var(--line)'}"/><text x="60" y="${105 + i * 56}" text-anchor="middle" style="fill:#fff;font-weight:700">${st === 'ok' ? '✓' : st === 'fail' ? '✕' : n}</text><text class="h" x="92" y="${105 + i * 56}">${t}</text><text class="m" x="270" y="${105 + i * 56}">${c}</text></g>`).join('') +
        `<g class="pop" ${d(2)}><rect x="470" y="190" width="220" height="110" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="580" y="220" text-anchor="middle">Port closed?</text><text class="s" x="580" y="245" text-anchor="middle">is it listening? ss -tlnp</text><text class="s" x="580" y="265" text-anchor="middle">firewall / security group?</text><text class="s" x="580" y="285" text-anchor="middle">right interface (0.0.0.0)?</text></g>` + wire('M450 212 L470 230', 2),
    },
    {
      tag: 'Q6', n: 'CDN', t: 'What is a CDN and why use one?',
      stats: [['Edge locations', '300+'], ['Latency', '180 → 20 ms'], ['Origin load', '−80%'], ['Bonus', 'DDoS shield']],
      say: 'A content delivery network keeps copies of your static files, and sometimes whole pages, on servers in hundreds of cities. A user in Pune gets the image from a nearby edge server instead of your origin in Virginia, so it loads much faster. Your origin gets far less traffic, and the CDN absorbs attacks. Cache control headers decide what is cached and for how long.',
      key: 'A CDN serves cached content <b>close to users</b>: lower latency, less load on your origin, attack protection.',
      cmd: '$ curl -sI https://cdn.example.com/logo.png | grep -iE "cache|age"\ncache-control: public, max-age=86400\nx-cache: HIT\nage: 3120',
      svg: () => q(6, 'What is a CDN and why use one?') +
        node(260, 80, 200, 60, 'Origin', 'us-east-1', 0.2, 'var(--card)', 'var(--line)') +
        [['Mumbai', 70], ['Frankfurt', 300], ['Singapore', 530]].map(([c, x], i) => wire(`M360 140 L${x + 60} 200`, 0.5 + i * 0.15, 'var(--line)') + node(x, 200, 120, 56, 'edge', c, 0.7 + i * 0.15, 'var(--cz)') + node(x + 10, 300, 100, 44, 'users', '', 1.1 + i * 0.15, 'var(--card)', 'var(--line)') + wire(`M${x + 60} 256 L${x + 60} 300`, 1.2 + i * 0.15)).join('') +
        dot('M130 300 L130 256', 0.8, 'var(--c)', 1.8, 6) + txt(130, 370, '20 ms · cache HIT', 's', 2),
    },
  ],
};
