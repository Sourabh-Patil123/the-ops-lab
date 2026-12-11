// @ts-nocheck
import { d, node, zone, wire, dot, txt, term } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// Sequence-diagram helpers: client lifeline at x=170, server at x=550.
const lanes = (a = 'Your laptop', b = 'Server') =>
  node(95, 20, 150, 44, a, '', 0) + node(475, 20, 150, 44, b, '', 0.1) +
  `<g class="pop" ${d(0.2)}><line x1="170" y1="64" x2="170" y2="370" stroke="var(--line)" stroke-width="3"/><line x1="550" y1="64" x2="550" y2="370" stroke="var(--line)" stroke-width="3"/></g>`;
const msg = (y, right, label, del, col = 'var(--c)') => {
  const [x1, x2] = right ? [172, 546] : [548, 174];
  const head = right ? `M${x2 - 12} ${y - 7} L${x2} ${y} L${x2 - 12} ${y + 7}` : `M${x2 + 12} ${y - 7} L${x2} ${y} L${x2 + 12} ${y + 7}`;
  return `<g class="pop" ${d(del)}><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${col}" stroke-width="2.5"/><path d="${head}" fill="none" stroke="${col}" stroke-width="2.5"/><text class="m" x="360" y="${y - 9}" text-anchor="middle">${label}</text></g>`;
};
const bar = (x, y, w, label, ms, del, col) =>
  `<g class="pop" ${d(del)}><rect class="grow" style="animation-delay:${del + 0.2}s" x="${x}" y="${y}" width="${w}" height="34" rx="6" fill="${col}"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12.5px">${label}</text><text class="s" x="${x + w / 2}" y="${y + 54}" text-anchor="middle">${ms}</text></g>`;

export const requestJourney: Lesson = {
  id: 'request-journey', t: 'How a Request Reaches a Server', min: 10, lvl: 'Beginner',
  will: ['Break a URL into its parts', 'Follow a DNS lookup to an IP address', 'See the TCP and TLS handshakes', 'Watch a load balancer pick a server', 'Read where the milliseconds go'],
  scenes: [
    {
      tag: 'SETUP', n: 'URL', t: 'It starts with a URL',
      stats: [['Protocol', 'HTTPS'], ['Host', 'shop.example.com'], ['Port', '443'], ['Path', '/cart']],
      say: 'You type shop dot example dot com slash cart and press enter. The browser splits that into three parts. The scheme says how to talk, HTTPS. The host says who to talk to. The path says what you want. But computers find each other by IP address, not by name, so the first job is to turn the name into a number.',
      key: 'A URL is <b>how + who + what</b>: scheme, host and path. The host must become an IP address first.',
      cmd: '$ curl -v https://shop.example.com/cart',
      svg: () =>
        `<g class="pop"><rect x="60" y="40" width="600" height="250" rx="14" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><rect x="60" y="40" width="600" height="44" rx="14" fill="var(--zone)"/><circle cx="84" cy="62" r="5" fill="#ff5f57"/><circle cx="102" cy="62" r="5" fill="#febc2e"/><circle cx="120" cy="62" r="5" fill="#28c840"/><rect x="146" y="50" width="490" height="24" rx="12" fill="var(--card)" stroke="var(--line)"/></g>` +
        `<text class="m pop" ${d(0.4)} x="162" y="67"><tspan style="fill:var(--c);font-weight:600">https://</tspan>shop.example.com<tspan style="fill:var(--mute)">/cart</tspan></text>` +
        node(90, 130, 160, 64, 'https', 'scheme · how', 1, 'var(--cz)') + node(280, 130, 160, 64, 'shop.example.com', 'host · who', 1.4, 'var(--cz)') + node(470, 130, 160, 64, '/cart', 'path · what', 1.8, 'var(--cz)') +
        txt(360, 240, 'Host name → IP address?  That is DNS, next scene.', 'h', 2.4) +
        `<text class="pop blink" ${d(2.4)} x="616" y="68" style="fill:var(--c);font-weight:700">|</text>`,
    },
    {
      tag: 'DNS', n: 'DNS', t: 'DNS turns the name into an IP',
      stats: [['Answer', '93.184.215.34'], ['Lookup', '~20 ms'], ['TTL', '300 s'], ['Cached', 'next time']],
      say: 'Your laptop asks a DNS resolver, usually run by your ISP or a service like Cloudflare. If it has no cached answer, it asks a root server, which points to the dot com servers. They point to example dot com\'s own name servers, which give the final answer: an IP address. The resolver caches it, so the next lookup is instant.',
      key: 'DNS is a <b>chain of referrals</b>: root → TLD → authoritative. Caching (TTL) makes repeat lookups free.',
      cmd: '$ dig +short shop.example.com\n93.184.215.34',
      svg: () =>
        node(20, 160, 120, 60, 'Laptop', 'stub resolver', 0.1) + wire('M140 190 L220 190', 0.4) + node(220, 160, 140, 60, 'Resolver', '1.1.1.1 · cache', 0.6, 'var(--cz)') +
        wire('M360 180 L470 70', 1) + wire('M360 190 L470 190', 1.6) + wire('M360 200 L470 310', 2.2) +
        node(470, 40, 220, 60, 'Root server', '"ask .com"', 1.2) + node(470, 160, 220, 60, '.com TLD', '"ask ns1.example.com"', 1.8) + node(470, 280, 220, 60, 'example.com NS', '93.184.215.34', 2.4, 'var(--cz)') +
        txt(415, 115, '1', 'h', 1) + txt(415, 180, '2', 'h', 1.6) + txt(415, 265, '3', 'h', 2.2) +
        dot('M360 180 L470 70 L360 180', 1.6, 'var(--mute)', 1.1, 5) + dot('M360 190 L470 190 L360 190', 1.6, 'var(--mute)', 1.7, 5) + dot('M360 200 L470 310 L360 200', 1.6, 'var(--c)', 2.3, 6) + dot('M220 190 L140 190', 1.2, 'var(--c)', 3, 6) +
        txt(80, 250, '93.184.215.34', 'm', 3.2),
    },
    {
      tag: 'CONNECT', n: 'TCP', t: 'TCP shakes hands',
      stats: [['Port', '443'], ['Round trips', '1'], ['RTT', '~30 ms'], ['State', 'ESTABLISHED']],
      say: 'Now the laptop opens a TCP connection to that IP on port 443. It is a three way handshake. The client sends SYN, meaning let us talk. The server answers SYN ACK, meaning yes, I hear you. The client replies ACK. Now both sides agree on sequence numbers, so lost packets can be resent and data arrives in order.',
      key: '<b>SYN → SYN-ACK → ACK.</b> One round trip before any data. TCP guarantees order and delivery.',
      cmd: '$ ss -tn state established \'( dport = :443 )\'',
      svg: () =>
        lanes('Laptop', '93.184.215.34:443') +
        msg(120, true, 'SYN  seq=1000', 0.6) + msg(185, false, 'SYN-ACK  seq=5000 ack=1001', 1.4) + msg(250, true, 'ACK  ack=5001', 2.2) +
        `<g class="pop" ${d(3)}><rect x="250" y="292" width="220" height="40" rx="20" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="360" y="318" text-anchor="middle">ESTABLISHED</text></g>` +
        txt(90, 190, '1 round trip', 's', 2.6) + txt(90, 208, '≈ 30 ms', 's', 2.6),
    },
    {
      tag: 'SECURE', n: 'TLS', t: 'TLS makes it private',
      stats: [['Version', 'TLS 1.3'], ['Cipher', 'AES-256-GCM'], ['Cert', 'valid'], ['Extra RTT', '1']],
      say: 'HTTPS adds TLS on top of TCP. The client says hello and lists the ciphers it supports. The server replies with its choice and its certificate, which proves it really is shop dot example dot com. Both sides then derive the same secret key without ever sending it. From here on, everything is encrypted.',
      key: 'The <b>certificate proves identity</b>; the key exchange creates a <b>shared secret</b> nobody on the wire can see.',
      cmd: '$ openssl s_client -connect shop.example.com:443 -brief\nProtocol: TLSv1.3  Cipher: TLS_AES_256_GCM_SHA384',
      svg: () =>
        lanes('Laptop', 'shop.example.com') +
        msg(115, true, 'ClientHello · ciphers · key share', 0.6) + msg(175, false, 'ServerHello · certificate · key share', 1.4) + msg(235, true, 'Finished (encrypted)', 2.2) +
        `<g class="pop" ${d(3)}><rect x="174" y="270" width="372" height="56" rx="10" fill="var(--cz)"/><text class="h" x="360" y="296" text-anchor="middle">Encrypted channel</text><text class="s" x="360" y="315" text-anchor="middle">same key on both sides, never sent</text></g>` +
        `<g class="pop" ${d(1.8)}><rect x="572" y="150" width="140" height="70" rx="8" fill="var(--card)" stroke="var(--c)" stroke-width="2"/><text class="s" x="642" y="172" text-anchor="middle" style="fill:var(--ink);font-weight:600">certificate</text><text class="s" x="642" y="190" text-anchor="middle">CN=shop.example</text><text class="s" x="642" y="207" text-anchor="middle">by Let's Encrypt</text></g>`,
    },
    {
      tag: 'SERVE', n: 'Request', t: 'The load balancer picks a server',
      stats: [['Request', 'GET /cart'], ['Backends', '3 healthy'], ['Chosen', 'app-2'], ['DB query', '8 ms']],
      say: 'The browser finally sends the HTTP request: GET slash cart. It usually lands on a load balancer first, not a single server. The load balancer checks which app servers are healthy and forwards the request to one of them. That server reads your cart from the database and builds the response.',
      key: 'Clients talk to <b>one address</b>; the load balancer spreads requests across <b>many healthy servers</b>.',
      cmd: '> GET /cart HTTP/2\n> Host: shop.example.com\n> Cookie: session=…',
      svg: () =>
        node(20, 160, 110, 60, 'Browser', '', 0.1) + wire('M130 190 L220 190', 0.4) + node(220, 150, 140, 80, 'Load balancer', 'nginx · ALB', 0.6, 'var(--cz)') +
        [0, 1, 2].map((i) => wire(`M360 190 L450 ${80 + i * 110}`, 1) + node(450, 55 + i * 110, 120, 50, `app-${i + 1}`, i === 1 ? 'chosen' : 'healthy', 1.2 + i * 0.15, i === 1 ? 'var(--cz)' : 'var(--card)')).join('') +
        wire('M570 190 L620 190', 2) + `<g class="pop" ${d(2.2)}><ellipse cx="660" cy="160" rx="38" ry="12" fill="var(--zone)" stroke="var(--c)" stroke-width="2"/><path d="M622 160 L622 220 A38 12 0 0 0 698 220 L698 160" fill="var(--zone)" stroke="var(--c)" stroke-width="2"/><text class="s" x="660" y="200" text-anchor="middle" style="fill:var(--ink);font-weight:600">DB</text></g>` +
        txt(175, 175, 'GET /cart', 'm', 0.5) + dot('M130 190 L360 190 L450 190 L570 190 L622 190', 2.4, 'var(--c)', 1.4, 6),
    },
    {
      tag: 'RESPOND', n: 'Response', t: 'The answer comes back',
      stats: [['Status', '200 OK'], ['Total', '~200 ms'], ['Size', '42 KB'], ['Next visit', 'faster']],
      say: 'The server sends back 200 OK with the page. Add it all up: about 20 milliseconds of DNS, 30 for TCP, 30 for TLS, 90 inside the server and 30 to download. Around 200 milliseconds in total. On the next visit DNS is cached and the connection is reused, so it gets much faster.',
      key: 'Latency is <b>a sum of steps</b>. Cut round trips (caching, keep-alive, CDNs) and pages get faster.',
      cmd: '$ curl -o /dev/null -s -w "dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  total %{time_total}\\n" https://shop.example.com/cart',
      svg: () => {
        const parts = [['DNS', 20, '#0e7490'], ['TCP', 30, '#1d63ed'], ['TLS', 30, '#4f46e5'], ['Server', 90, '#c2410c'], ['Download', 30, '#0f8a63']];
        let x = 60;
        return msg(70, false, 'HTTP/2 200 OK · 42 KB', 0.2).replace(/x1="548"/, 'x1="660"').replace('x="360"', 'x="360"') +
          txt(360, 140, 'Where the ~200 ms go', 'h', 0.6) +
          parts.map(([l, ms, c], i) => { const w = (ms / 200) * 600; const s = bar(x, 165, w - 4, l, `${ms} ms`, 0.9 + i * 0.3, c); x += w; return s; }).join('') +
          term(150, 270, 420, ['$ curl -w "%{time_total}" …', '0.201'], 2.6);
      },
    },
  ],
};
