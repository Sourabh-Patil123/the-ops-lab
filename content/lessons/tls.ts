// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const key = (x, y, col, del, label) =>
  `<g class="pop" ${d(del)}><circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${col}" stroke-width="5"/><path d="M${x + 13} ${y} L${x + 60} ${y} M${x + 46} ${y} L${x + 46} ${y + 12} M${x + 56} ${y} L${x + 56} ${y + 9}" stroke="${col}" stroke-width="5" stroke-linecap="round"/>${label ? `<text class="s" x="${x + 28}" y="${y + 34}" text-anchor="middle" style="font-weight:600;fill:var(--ink)">${label}</text>` : ''}</g>`;
const cert = (x, y, t, s, del, hot) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="170" height="70" rx="8" fill="${hot ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2.5"/><circle cx="${x + 150}" cy="${y + 52}" r="9" fill="var(--c)"/><text class="h" x="${x + 14}" y="${y + 28}">${t}</text><text class="s" x="${x + 14}" y="${y + 48}">${s}</text></g>`;

export const tls: Lesson = {
  id: 'tls', t: 'How HTTPS and TLS Work', min: 9, lvl: 'Intermediate',
  will: ['See what plain HTTP leaks', 'Compare symmetric and asymmetric keys', 'Follow a certificate chain', 'Understand the TLS 1.3 key exchange', 'Get free certificates with Let\'s Encrypt', 'Fix the three most common TLS errors'],
  scenes: [
    {
      tag: 'SETUP', n: 'Why HTTPS', t: 'Plain HTTP is a postcard',
      stats: [['HTTP', 'readable'], ['HTTPS', 'encrypted'], ['Port', '80 → 443'], ['Browsers', 'warn on HTTP']],
      say: 'Plain HTTP travels like a postcard. Anyone on the path, the café Wi Fi, a router, your ISP, can read passwords and cookies, or even change the page. HTTPS wraps HTTP in TLS, which does three things: it encrypts the data, proves you are talking to the real site, and detects any tampering.',
      key: 'TLS gives you <b>privacy</b> (encryption), <b>identity</b> (certificates) and <b>integrity</b> (tamper detection).',
      cmd: '$ curl -I http://shop.example.com\nHTTP/1.1 301 Moved Permanently\nLocation: https://shop.example.com/',
      svg: () =>
        node(20, 60, 130, 60, 'Laptop', '', 0.1) + node(570, 60, 130, 60, 'Server', '', 0.2) + wire('M150 90 L570 90', 0.4, 'var(--mute)') +
        `<g class="pop" ${d(0.6)}><rect x="250" y="70" width="220" height="40" rx="6" fill="var(--card)" stroke="#e5383b" stroke-width="2"/><text class="m" x="360" y="95" text-anchor="middle">password=hunter2</text></g>` +
        `<g class="pop" ${d(1)}><circle cx="360" cy="160" r="20" fill="#e5383b"/><text x="360" y="166" text-anchor="middle" style="fill:#fff;font-weight:700">👁</text></g>` + txt(360, 200, 'café Wi-Fi can read it', 's', 1.1) +
        node(20, 250, 130, 60, 'Laptop', '', 1.4) + node(570, 250, 130, 60, 'Server', '', 1.5) + wire('M150 280 L570 280', 1.7) +
        `<g class="pop" ${d(1.9)}><rect x="250" y="260" width="220" height="40" rx="6" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="m" x="360" y="285" text-anchor="middle">9f3a…c71e  🔒</text></g>` + txt(360, 335, 'HTTPS: unreadable on the wire', 's', 2.1),
    },
    {
      tag: 'CRYPTO', n: 'Two kinds of keys', t: 'Symmetric is fast, asymmetric solves sharing',
      stats: [['Symmetric', 'AES'], ['Asymmetric', 'ECDHE, RSA'], ['Speed', 'symmetric ≫'], ['TLS uses', 'both']],
      say: 'Symmetric encryption uses one shared key to lock and unlock. It is very fast, but how do two strangers agree on a key without anyone overhearing? Asymmetric cryptography solves that with key pairs and clever math. TLS uses asymmetric math once, at the start, to agree on a secret, then switches to fast symmetric encryption for all the data.',
      key: 'TLS = <b>asymmetric to agree a key</b>, then <b>symmetric to encrypt the data</b>.',
      cmd: '$ openssl s_client -connect shop.example.com:443 -brief 2>/dev/null | grep -E "Protocol|Cipher"\nProtocol version: TLSv1.3\nCiphersuite: TLS_AES_256_GCM_SHA384',
      svg: () =>
        zone(20, 30, 320, 300, 'SYMMETRIC · one key', 0.1) + key(90, 110, 'var(--c)', 0.4, 'same key') + key(210, 110, 'var(--c)', 0.5, 'same key') + txt(180, 220, 'fast: GB per second', 'h', 0.8) + txt(180, 245, 'but how do we share it?', 's', 0.9) +
        zone(380, 30, 320, 300, 'ASYMMETRIC · key pair', 1.2) + key(440, 110, '#0e7490', 1.5, 'public') + key(570, 110, 'var(--c)', 1.6, 'private') + txt(540, 220, 'slow, but no secret to share', 'h', 1.9) + txt(540, 245, 'used only at the start', 's', 2),
    },
    {
      tag: 'TRUST', n: 'Certificates', t: 'A chain of trust ends in your browser',
      stats: [['Leaf', 'shop.example.com'], ['Intermediate', 'R11'], ['Root', 'ISRG Root X1'], ['Valid', '90 days']],
      say: 'How does the browser know the server really is shop dot example dot com? The server sends a certificate, signed by an intermediate authority, which is signed by a root authority. Your operating system and browser ship with a list of trusted roots. If the chain leads to one of them and the name matches, the padlock appears.',
      key: 'Trust flows <b>root → intermediate → your certificate</b>. The server must send the intermediate too.',
      cmd: '$ openssl s_client -connect shop.example.com:443 -showcerts\n 0 s:CN = shop.example.com    i:CN = R11\n 1 s:CN = R11                 i:CN = ISRG Root X1',
      svg: () =>
        cert(30, 40, 'ISRG Root X1', 'root CA', 0.2) + cert(275, 40, 'R11', 'intermediate CA', 0.6) + cert(520, 40, 'shop.example.com', 'your certificate', 1, true) +
        wire('M200 75 L275 75', 0.5) + wire('M445 75 L520 75', 0.9) + txt(237, 64, 'signs', 'm', 0.5) + txt(482, 64, 'signs', 'm', 0.9) +
        zone(30, 180, 220, 150, 'BROWSER TRUST STORE', 1.4) + node(50, 220, 180, 40, 'ISRG Root X1  ✓', '', 1.6, 'var(--cz)') + node(50, 270, 180, 40, '~150 other roots', '', 1.7, 'var(--card)', 'var(--line)') +
        `<path class="pop flow" ${d(2)} d="M140 220 L115 110" fill="none" stroke="var(--c)" stroke-width="2.2"/>` + txt(470, 250, 'Chain ends in a trusted root', 'h', 2.3) + txt(470, 275, 'and the name matches → 🔒', 's', 2.4),
    },
    {
      tag: 'HANDSHAKE', n: 'Key exchange', t: 'Both sides compute the same secret',
      stats: [['Method', 'ECDHE'], ['Round trips', '1'], ['Secret sent', 'never'], ['Forward secrecy', 'yes']],
      say: 'In TLS one point three, the client sends its part of a key exchange in its very first message. The server replies with its own part and its certificate, signed to prove it owns the key. Each side mixes its private value with the other side\'s public value and gets the same secret. The secret itself never crosses the wire, and a new one is made for every connection.',
      key: 'With <b>ECDHE</b> each side combines its private value with the other\'s public value → <b>same secret, never sent</b>.',
      cmd: '$ curl -w "tls done at %{time_appconnect}s\\n" -o /dev/null -s https://shop.example.com\ntls done at 0.061s',
      svg: () =>
        node(30, 30, 160, 50, 'Client', '', 0.1) + node(530, 30, 160, 50, 'Server', '', 0.2) +
        key(70, 130, '#0e7490', 0.4, 'client share') + key(570, 130, '#0e7490', 0.5, 'server share') +
        wire('M190 140 L530 140', 0.8, '#0e7490') + wire('M530 175 L190 175', 1.2, '#0e7490') + txt(360, 130, 'public share →', 'm', 0.8) + txt(360, 195, '← public share + certificate', 'm', 1.2) +
        node(30, 250, 200, 60, 'same secret', 'computed locally', 1.8, 'var(--cz)') + node(490, 250, 200, 60, 'same secret', 'computed locally', 1.9, 'var(--cz)') +
        `<g class="pop" ${d(2.3)}><rect x="250" y="262" width="220" height="36" rx="18" fill="var(--c)"/><text x="360" y="285" text-anchor="middle" style="fill:#fff;font-weight:600">AES traffic 🔒</text></g>`,
    },
    {
      tag: 'OPS', n: "Let's Encrypt", t: 'Free certificates that renew themselves',
      stats: [['Cost', 'free'], ['Lifetime', '90 days'], ['Renew', 'at 60 days'], ['Tool', 'certbot']],
      say: 'Let\'s Encrypt gives out free certificates using a protocol called ACME. certbot asks for a certificate, Let\'s Encrypt challenges you to prove you control the domain, usually by serving a file on port eighty, and then issues it. Certificates last ninety days, so a timer renews them automatically around day sixty. On Kubernetes, cert manager does the same job.',
      key: 'Automate renewal. <b>Expired certificates are one of the most common causes of outages.</b>',
      cmd: '$ sudo certbot --nginx -d shop.example.com\n$ systemctl list-timers | grep certbot\n$ sudo certbot renew --dry-run',
      svg: () =>
        node(30, 140, 150, 70, 'certbot', 'on your server', 0.1) + wire('M180 160 L300 110', 0.5) + node(300, 70, 160, 70, "Let's Encrypt", 'ACME server', 0.7, 'var(--cz)') +
        wire('M380 140 L380 200', 1.1) + node(300, 200, 160, 60, 'Challenge', 'GET /.well-known/…', 1.3) + wire('M300 230 L180 190', 1.7) +
        wire('M460 105 L530 160', 2.1) + cert(530, 140, 'shop.example.com', 'valid 90 days', 2.3, true) +
        `<g class="pop" ${d(2.7)}><rect x="30" y="300" width="660" height="14" rx="7" fill="var(--zone)"/><rect class="grow" style="animation-delay:2.8s" x="30" y="300" width="440" height="14" rx="7" fill="var(--c)"/><text class="s" x="470" y="336" text-anchor="middle">renew at day 60</text><text class="s" x="690" y="336" text-anchor="end">expires day 90</text></g>`,
    },
    {
      tag: 'DEBUG', n: 'Common errors', t: 'The three TLS errors you will meet',
      stats: [['Expired', 'renew'], ['Name mismatch', 'fix SAN'], ['Missing chain', 'fullchain.pem'], ['Check', 'openssl']],
      say: 'Most TLS problems are one of three. The certificate expired, so renew it and fix the automation. The name does not match, for example the certificate covers example dot com but not www, so add the missing name. Or the server forgot the intermediate certificate, which works in some browsers but breaks curl and phones, so serve the full chain file.',
      key: 'Check <b>dates, names and chain</b> with <code>openssl s_client</code> before guessing.',
      cmd: '$ echo | openssl s_client -connect shop.example.com:443 -servername shop.example.com 2>/dev/null \\\n  | openssl x509 -noout -dates -ext subjectAltName',
      svg: () =>
        [['Certificate expired', 'notAfter: Dec 01 2026', 'renew + fix auto-renew'], ['Name mismatch', 'cert for example.com only', 'add www to SAN'], ['Incomplete chain', 'leaf sent without R11', 'serve fullchain.pem']].map(([t, s, f], i) =>
          `<g class="pop" ${d(0.2 + i * 0.6)}><rect x="30" y="${30 + i * 110}" width="330" height="86" rx="12" fill="var(--card)" stroke="#e5383b" stroke-width="2.5"/><text class="h" x="50" y="${62 + i * 110}">${t}</text><text class="m" x="50" y="${88 + i * 110}" style="font-size:12px">${s}</text></g>` + wire(`M360 ${73 + i * 110} L420 ${73 + i * 110}`, 0.5 + i * 0.6) + node(420, 43 + i * 110, 270, 60, f, 'fix', 0.6 + i * 0.6, 'var(--cz)')).join(''),
    },
  ],
};
