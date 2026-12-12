// @ts-nocheck
import { d, node, zone, wire, dot, txt, term } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// 32 bit cells, split at the prefix length: network bits coloured, host bits plain.
const bits = (x, y, ip, prefix, del, cell = 19) => {
  const b = ip.split('.').map((o) => (+o).toString(2).padStart(8, '0')).join('');
  return [...b].map((c, i) => { const gx = x + i * cell + Math.floor(i / 8) * 8; const net = i < prefix; return `<g class="pop" ${d(del + i * 0.02)}><rect x="${gx}" y="${y}" width="${cell - 2}" height="26" rx="4" fill="${net ? 'var(--c)' : 'var(--card)'}" stroke="${net ? 'var(--c)' : 'var(--line)'}"/><text class="m" x="${gx + (cell - 2) / 2}" y="${y + 18}" text-anchor="middle" style="font-size:11px;fill:${net ? '#fff' : 'var(--ink)'}">${c}</text></g>`; }).join('');
};

export const ipCidr: Lesson = {
  id: 'ip-cidr', t: 'IP Addresses, Subnets and CIDR', min: 9, lvl: 'Beginner',
  will: ['Read an IPv4 address as 32 bits', 'Split it into network and host parts', 'Size a block from its /prefix', 'Know the private ranges by heart', 'Carve a VPC into subnets', 'See how routers pick a route'],
  scenes: [
    {
      tag: 'SETUP', n: 'IP address', t: 'An IP address is 32 bits',
      stats: [['Address', '192.168.1.10'], ['Bits', '32'], ['Octets', '4 × 8 bits'], ['Possible', '~4.3 billion']],
      say: 'An IPv4 address like one nine two dot one six eight dot one dot ten looks like four numbers, but it is really thirty two bits. Each of the four parts, called an octet, is eight bits, so it can go from zero to two hundred fifty five. Computers compare addresses bit by bit, which is why understanding the bits makes subnets easy.',
      key: 'Four octets × 8 bits = <b>32 bits</b>. Each octet is 0–255.',
      cmd: '$ ip -4 addr show eth0\n    inet 192.168.1.10/24 brd 192.168.1.255 scope global eth0',
      svg: () =>
        ['192', '168', '1', '10'].map((o, i) => node(70 + i * 150, 40, 130, 60, o, (+o).toString(2).padStart(8, '0'), 0.2 + i * 0.25, 'var(--cz)')).join('') +
        [0, 1, 2].map((i) => txt(207 + i * 150, 78, '.', 'h', 0.3)).join('') +
        txt(360, 160, '32 bits', 'h', 1.2) + bits(42, 180, '192.168.1.10', 0, 1.3) +
        txt(360, 260, 'Every octet: 8 bits, 0 to 255', 's', 2.2),
    },
    {
      tag: 'MASK', n: 'Network part', t: 'The /prefix splits network from host',
      stats: [['CIDR', '192.168.1.0/24'], ['Network bits', '24'], ['Host bits', '8'], ['Mask', '255.255.255.0']],
      say: 'The number after the slash is the prefix length. Slash twenty four means the first twenty four bits name the network, and the last eight bits name a host inside it. Every device whose first twenty four bits match is on the same network and can talk directly. Written the old way, that is the subnet mask two five five, two five five, two five five, zero.',
      key: '<b>/24</b> = first 24 bits are the network. Same network bits = same subnet = talk directly.',
      cmd: '$ ipcalc 192.168.1.10/24\nNetwork:   192.168.1.0/24\nNetmask:   255.255.255.0\nHosts/Net: 254',
      svg: () =>
        bits(42, 70, '192.168.1.10', 24, 0.2) + `<g class="pop" ${d(1.2)}><rect x="42" y="108" width="470" height="8" rx="4" fill="var(--c)"/><rect x="520" y="108" width="152" height="8" rx="4" fill="var(--line)"/></g>` +
        txt(277, 140, 'network · 24 bits', 'h', 1.3) + txt(596, 140, 'host · 8 bits', 'h', 1.4) +
        ['192.168.1.10', '192.168.1.27', '192.168.2.5'].map((ip, i) => node(60 + i * 220, 200, 180, 56, ip, i < 2 ? 'same network' : 'different network', 1.8 + i * 0.3, i < 2 ? 'var(--cz)' : 'var(--card)', i < 2 ? 'var(--c)' : 'var(--line)')).join('') +
        wire('M240 228 L280 228', 2.4) + txt(260, 290, 'direct', 's', 2.5) + txt(590, 290, 'needs a router', 's', 2.6),
    },
    {
      tag: 'SIZE', n: 'Block sizes', t: 'Smaller prefix, bigger block',
      stats: [['/16', '65,536'], ['/24', '256'], ['/28', '16'], ['Rule', '2^(32−prefix)']],
      say: 'The size of a block is two to the power of the host bits. Slash twenty four leaves eight host bits, so two hundred fifty six addresses. Slash sixteen leaves sixteen, so sixty five thousand five hundred thirty six. Slash twenty eight leaves four, just sixteen addresses. Each step of one in the prefix halves the block. Remember that a few addresses in each subnet are reserved.',
      key: 'Addresses = <b>2^(32 − prefix)</b>. Every +1 on the prefix halves the block.',
      cmd: '/16 → 65,536    /20 → 4,096    /24 → 256\n/26 → 64        /28 → 16       /32 → 1 (one host)',
      svg: () => {
        const R = [['/16', 65536], ['/20', 4096], ['/24', 256], ['/26', 64], ['/28', 16]];
        return R.map(([p, n], i) => { const w = Math.max(8, (Math.log2(n) / 16) * 520); return `<g class="pop" ${d(0.2 + i * 0.3)}><text class="h" x="40" y="${70 + i * 58}">${p}</text><rect class="grow" style="animation-delay:${0.3 + i * 0.3}s" x="100" y="${50 + i * 58}" width="${w}" height="30" rx="6" fill="var(--c)" opacity="${1 - i * 0.12}"/><text class="m" x="${110 + w}" y="${71 + i * 58}">${n.toLocaleString('en-US')}</text></g>`; }).join('') +
          txt(360, 360, 'bar length on a log scale: each row is far smaller than the one above', 's', 2);
      },
    },
    {
      tag: 'PRIVATE', n: 'Private ranges', t: 'Private ranges stay inside your network',
      stats: [['10.0.0.0/8', '16.7M'], ['172.16.0.0/12', '1M'], ['192.168.0.0/16', '65k'], ['Routed on internet', 'never']],
      say: 'Three ranges are set aside for private networks: ten dot anything, one seven two dot sixteen to thirty one, and one nine two dot one six eight. Your home router, your office and every cloud VPC use them. They are never routed on the public internet, so many networks can reuse the same addresses. To reach the internet, traffic goes through NAT, which swaps in a public address.',
      key: 'Private: <b>10/8, 172.16/12, 192.168/16</b>. NAT translates them to a public IP on the way out.',
      cmd: '$ curl -s ifconfig.me    # your public IP\n49.36.210.17\n$ hostname -I            # your private IP\n192.168.1.10',
      svg: () =>
        zone(20, 40, 400, 300, 'PRIVATE NETWORK', 0.1) +
        [['10.0.0.0/8', 'cloud VPCs'], ['172.16.0.0/12', 'Docker, corporate'], ['192.168.0.0/16', 'home, office']].map(([r, s], i) => node(40, 80 + i * 80, 360, 60, r, s, 0.3 + i * 0.25, 'var(--cz)')).join('') +
        wire('M420 190 L480 190', 1.2) + node(480, 150, 110, 80, 'NAT', 'router', 1.4) + wire('M590 190 L620 190', 1.6) +
        node(600, 60, 110, 50, 'Internet', '', 1.8, 'var(--card)', 'var(--line)') + txt(655, 250, '49.36.210.17', 'm', 2) + txt(655, 270, 'public IP', 's', 2) +
        dot('M400 190 L480 190 L590 190 L655 110', 2, 'var(--c)', 2.2, 6),
    },
    {
      tag: 'DESIGN', n: 'Subnetting', t: 'Carving a VPC into subnets',
      stats: [['VPC', '10.0.0.0/16'], ['Subnets', '4 × /24'], ['Each', '256 addresses'], ['Left free', '252 × /24']],
      say: 'Planning a network means cutting a big block into smaller ones. A VPC of ten dot zero dot zero dot zero slash sixteen has sixty five thousand addresses. Give each subnet a slash twenty four: ten dot zero dot one for public in zone A, ten dot zero dot two for public in zone B, ten dot zero dot eleven and twelve for private. Leave gaps so you can grow later without overlap.',
      key: 'Pick a big VPC block, cut it into <b>non-overlapping</b> subnets, and leave room to grow.',
      cmd: 'resource "aws_subnet" "public_a" {\n  cidr_block        = "10.0.1.0/24"\n  availability_zone = "ap-south-1a"\n}',
      svg: () =>
        `<g class="pop"><rect x="30" y="40" width="660" height="70" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="360" y="72" text-anchor="middle">10.0.0.0/16</text><text class="s" x="360" y="94" text-anchor="middle">65,536 addresses</text></g>` +
        [['10.0.1.0/24', 'public · AZ a'], ['10.0.2.0/24', 'public · AZ b'], ['10.0.11.0/24', 'private · AZ a'], ['10.0.12.0/24', 'private · AZ b']].map(([c, s], i) => wire(`M360 110 L${105 + i * 170} 170`, 0.6) + node(30 + i * 170, 170, 150, 60, c, s, 0.8 + i * 0.2, i < 2 ? 'var(--cz)' : 'var(--card)')).join('') +
        `<g class="pop" ${d(1.8)}><rect x="30" y="270" width="660" height="40" rx="10" fill="var(--zone)" stroke="var(--line)" stroke-dasharray="6 4"/><text class="s" x="360" y="295" text-anchor="middle">10.0.3.0 – 10.0.255.255 left free for growth</text></g>`,
    },
    {
      tag: 'ROUTING', n: 'Routing', t: 'Routers pick the most specific route',
      stats: [['Packet to', '10.0.11.40'], ['Matches', '3 routes'], ['Winner', '/24'], ['Rule', 'longest prefix']],
      say: 'When a packet arrives, the router looks through its route table for entries that match the destination. Often several match. It picks the most specific one, the route with the longest prefix. Here the packet for ten dot zero dot eleven dot forty matches the default route, the slash sixteen, and the slash twenty four. The slash twenty four wins.',
      key: '<b>Longest prefix match</b>: the most specific route wins. <code>0.0.0.0/0</code> is the catch-all default.',
      cmd: '$ ip route get 10.0.11.40\n10.0.11.40 via 10.0.1.1 dev eth0 src 10.0.1.25',
      svg: () =>
        node(20, 150, 150, 70, 'Packet', 'to 10.0.11.40', 0.1, 'var(--cz)') + wire('M170 185 L240 185', 0.4) +
        zone(240, 40, 460, 300, 'ROUTE TABLE', 0.5) +
        [['0.0.0.0/0', 'internet gateway', 'matches · /0'], ['10.0.0.0/16', 'local VPC', 'matches · /16'], ['10.0.11.0/24', 'private subnet a', 'matches · /24  WINNER']].map(([r, t, s], i) => `<g class="pop" ${d(0.8 + i * 0.4)}><rect x="260" y="${80 + i * 80}" width="420" height="60" rx="10" fill="${i === 2 ? 'var(--cz)' : 'var(--card)'}" stroke="${i === 2 ? 'var(--c)' : 'var(--line)'}" stroke-width="${i === 2 ? 3 : 1.5}"/><text class="m" x="280" y="${115 + i * 80}">${r}</text><text class="s" x="430" y="${108 + i * 80}" style="fill:var(--ink);font-weight:600">${t}</text><text class="s" x="430" y="${126 + i * 80}">${s}</text></g>`).join('') +
        dot('M170 185 L240 185 L260 270', 1.6, 'var(--c)', 2.2, 6),
    },
  ],
};
