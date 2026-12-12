// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

// A small server/instance chip.
const box = (x, y, t, del, fill = 'var(--c)') =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="74" height="34" rx="7" fill="${fill}"/><text x="${x + 37}" y="${y + 22}" text-anchor="middle" style="fill:#fff;font-size:12px;font-weight:600">${t}</text></g>`;
// A subnet panel: public (tinted) or private (plain).
const subnet = (x, y, w, h, t, cidr, del, pub) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${pub ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2" ${pub ? '' : 'stroke-dasharray="6 4"'}/><text class="s" x="${x + 10}" y="${y + 18}" style="font-weight:600;fill:var(--ink)">${t}</text><text class="s" x="${x + w - 10}" y="${y + 18}" text-anchor="end">${cidr}</text></g>`;

export const regionsVpc: Lesson = {
  id: 'regions-vpc', t: 'Regions, AZs and VPCs', min: 10, lvl: 'Beginner',
  will: ['Pick a region and know why it matters', 'Spread across Availability Zones', 'Carve a VPC into subnets', 'Route traffic with internet and NAT gateways', 'Lock things down with security groups'],
  scenes: [
    {
      tag: 'SETUP', n: 'Regions', t: 'The cloud is real buildings, in real places',
      stats: [['Regions', '30+'], ['Yours', 'ap-south-1'], ['City', 'Mumbai'], ['Latency', '~8 ms']],
      say: 'AWS runs data centers all over the world, grouped into regions, like ap south 1 in Mumbai or us east 1 in Virginia. You choose a region for every resource. Pick one close to your users for speed, and check where the law says your data must live. Regions are fully separate, so an outage in one does not touch another.',
      key: 'Choose a region for <b>latency, law and price</b>. Resources live in one region unless you copy them.',
      cmd: '$ aws configure set region ap-south-1\n$ aws ec2 describe-regions --query "Regions[].RegionName"',
      svg: () => {
        const R = [['us-east-1', 'Virginia', 110, 130], ['eu-west-1', 'Ireland', 300, 100], ['me-south-1', 'Bahrain', 420, 190], ['ap-south-1', 'Mumbai', 500, 220], ['ap-southeast-1', 'Singapore', 600, 270], ['sa-east-1', 'São Paulo', 200, 290]];
        return `<g class="pop"><rect x="20" y="40" width="680" height="300" rx="16" fill="var(--zone)"/></g>` +
          R.map(([id, city, x, y], i) => { const hot = id === 'ap-south-1'; return `<g class="pop" ${d(0.3 + i * 0.2)}><circle cx="${x}" cy="${y}" r="${hot ? 14 : 9}" fill="${hot ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3"/>${hot ? `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="var(--c)" stroke-width="2" opacity=".5"><animate attributeName="r" values="14;30;14" dur="2s" repeatCount="indefinite"/></circle>` : ''}<text class="m" x="${x}" y="${y - (hot ? 22 : 16)}" text-anchor="middle" style="font-weight:600">${id}</text><text class="s" x="${x}" y="${y + (hot ? 34 : 26)}" text-anchor="middle">${city}</text></g>`; }).join('') +
          node(250, 344, 220, 38, 'Users in India → Mumbai', '', 1.8, 'var(--cz)');
      },
    },
    {
      tag: 'RESILIENCE', n: 'AZs', t: 'Availability Zones keep you up',
      stats: [['AZs', '3'], ['Apart', 'km, not metres'], ['Link', '<2 ms'], ['App up', 'yes']],
      say: 'Each region has several Availability Zones: separate data centers with their own power, cooling and network, a few kilometres apart and joined by fast links. If you run copies of your app in two or three zones, a fire or power cut in one zone does not take you down. The load balancer just sends traffic to the zones still standing.',
      key: '<b>One AZ is a single point of failure.</b> Spread across at least two for anything that matters.',
      cmd: '$ aws ec2 describe-availability-zones --query "AvailabilityZones[].ZoneName"\nap-south-1a  ap-south-1b  ap-south-1c',
      svg: () =>
        zone(20, 20, 680, 350, 'REGION  ap-south-1', 0) + node(250, 50, 220, 44, 'Load balancer', '', 0.3, 'var(--cz)') +
        ['a', 'b', 'c'].map((z, i) => zone(40 + i * 220, 130, 200, 200, 'AZ  ap-south-1' + z, 0.5 + i * 0.2) + box(60 + i * 220, 180, 'app', 0.8 + i * 0.2) + box(150 + i * 220, 180, 'app', 0.9 + i * 0.2) + box(105 + i * 220, 240, 'db', 1 + i * 0.2, i === 0 ? 'var(--c)' : 'var(--mute)') + wire(`M360 94 L${140 + i * 220} 175`, 1.2)).join('') +
        `<g class="pop" ${d(2.4)}><rect x="40" y="130" width="200" height="200" rx="14" fill="#e5383b" opacity=".12"/></g>` + cross(140, 300, 2.4) +
        txt(360, 355, 'AZ a goes down → traffic flows to b and c', 's', 2.8),
    },
    {
      tag: 'NETWORK', n: 'VPC', t: 'A VPC is your own private network',
      stats: [['VPC', '10.0.0.0/16'], ['Addresses', '65,536'], ['Subnets', '4'], ['Spans', '2 AZs']],
      say: 'Inside a region you create a VPC, a virtual private cloud. It is your own isolated network with an IP range you choose, such as ten dot zero dot zero dot zero slash sixteen. You split it into subnets, and each subnet lives in one AZ. Public subnets hold things the internet must reach. Private subnets hold everything else, like your app servers and databases.',
      key: 'VPC = <b>your network</b>. Subnet = <b>a slice of it in one AZ</b>. Keep databases in private subnets.',
      cmd: '$ aws ec2 create-vpc --cidr-block 10.0.0.0/16\n$ aws ec2 create-subnet --vpc-id vpc-0a1 --cidr-block 10.0.1.0/24 --availability-zone ap-south-1a',
      svg: () =>
        `<g class="pop"><rect x="20" y="30" width="680" height="330" rx="16" fill="none" stroke="var(--c)" stroke-width="3"/><text class="h" x="36" y="56">VPC  10.0.0.0/16</text></g>` +
        [0, 1].map((i) => zone(40 + i * 335, 70, 310, 275, 'AZ  ap-south-1' + 'ab'[i], 0.4 + i * 0.2) +
          subnet(55 + i * 335, 100, 280, 100, 'Public subnet', `10.0.${i + 1}.0/24`, 0.8 + i * 0.2, true) + box(75 + i * 335, 140, 'ALB', 1.2 + i * 0.1) +
          subnet(55 + i * 335, 220, 280, 110, 'Private subnet', `10.0.${i + 11}.0/24`, 1 + i * 0.2, false) + box(75 + i * 335, 262, 'app', 1.4 + i * 0.1) + box(165 + i * 335, 262, 'app', 1.45 + i * 0.1) + box(255 + i * 335, 262, 'db', 1.5 + i * 0.1, 'var(--mute)')).join(''),
    },
    {
      tag: 'ROUTING', n: 'Gateways', t: 'Gateways decide who reaches the internet',
      stats: [['IGW', 'public in/out'], ['NAT', 'private out only'], ['Route', '0.0.0.0/0'], ['Inbound to app', 'blocked']],
      say: 'A subnet is public only because its route table sends internet traffic, zero dot zero dot zero dot zero slash zero, to an internet gateway. Traffic can then flow both ways. Private subnets route outbound traffic through a NAT gateway instead. Your servers can download updates, but nobody on the internet can open a connection to them.',
      key: '<b>Internet gateway</b>: in and out, for public subnets. <b>NAT gateway</b>: out only, for private subnets.',
      cmd: 'Route table (private)\nDestination   Target\n10.0.0.0/16   local\n0.0.0.0/0     nat-0b7c',
      svg: () =>
        node(250, 14, 220, 46, 'Internet', '', 0.1, 'var(--card)', 'var(--line)') + node(280, 86, 160, 40, 'Internet gateway', '', 0.4, 'var(--cz)') +
        subnet(60, 150, 600, 80, 'Public subnet  10.0.1.0/24', 'route 0.0.0.0/0 → igw', 0.7, true) + box(110, 186, 'ALB', 0.9) + node(470, 178, 150, 40, 'NAT gateway', '', 1.1, 'var(--cz)') +
        subnet(60, 260, 600, 100, 'Private subnet  10.0.11.0/24', 'route 0.0.0.0/0 → nat', 1.3, false) + box(110, 300, 'app', 1.5) + box(200, 300, 'app', 1.55) + box(290, 300, 'db', 1.6, 'var(--mute)') +
        wire('M360 60 L360 86', 0.5) + wire('M360 126 L147 186', 1) + wire('M545 218 L545 240 L237 300', 1.8) + wire('M545 178 L440 110', 1.8) +
        dot('M360 40 L360 106 L147 200', 2, 'var(--c)', 1.2, 6) + dot('M237 300 L545 240 L545 198 L440 110 L360 40', 2.4, 'var(--mute)', 2, 5) +
        `<g class="pop" ${d(2.6)}><text class="s" x="650" y="320" text-anchor="end" style="fill:#e5383b;font-weight:600">no inbound from internet</text></g>`,
    },
    {
      tag: 'SECURITY', n: 'Security groups', t: 'Security groups are firewalls on each server',
      stats: [['ALB allows', '443 from all'], ['App allows', '8000 from ALB'], ['DB allows', '5432 from app'], ['Default', 'deny']],
      say: 'Every server gets a security group, a firewall that only lets in what you allow. The load balancer accepts HTTPS from anyone. The app servers accept traffic only from the load balancer. The database accepts connections only from the app servers. Everything else is denied, so even if someone gets inside the network, they hit walls.',
      key: 'Security groups <b>deny by default</b>. Allow by <b>source group</b>, not by IP, so rules follow your servers.',
      cmd: '$ aws ec2 authorize-security-group-ingress --group-id sg-db \\\n    --protocol tcp --port 5432 --source-group sg-app',
      svg: () => {
        const ring = (x, y, w, h, del) => `<rect class="pop" ${d(del)} x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="var(--c)" stroke-width="2.5" stroke-dasharray="3 5"/>`;
        return node(20, 160, 110, 60, 'Internet', '', 0.1, 'var(--card)', 'var(--line)') +
          ring(165, 140, 130, 100, 0.3) + node(180, 160, 100, 60, 'ALB', 'sg-alb', 0.4, 'var(--cz)') +
          ring(345, 140, 130, 100, 0.7) + node(360, 160, 100, 60, 'App', 'sg-app', 0.8, 'var(--cz)') +
          ring(525, 140, 170, 100, 1.1) + node(545, 160, 130, 60, 'Database', 'sg-db', 1.2, 'var(--cz)') +
          wire('M130 190 L180 190', 1.4) + wire('M280 190 L360 190', 1.6) + wire('M460 190 L545 190', 1.8) +
          txt(155, 130, ':443 from anyone', 'm', 1.4) + txt(320, 270, ':8000 from sg-alb', 'm', 1.6) + txt(500, 130, ':5432 from sg-app', 'm', 1.8) +
          `<path class="pop" ${d(2.4)} d="M75 220 Q75 330 560 230" fill="none" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/>` + cross(500, 270, 2.6) + txt(330, 330, 'Direct to the database? Denied.', 's', 2.7) +
          dot('M130 190 L180 190 L280 190 L360 190 L460 190 L545 190', 3, 'var(--c)', 2, 6);
      },
    },
    {
      tag: 'ARCHITECTURE', n: 'Put together', t: 'A real production layout',
      stats: [['AZs', '2'], ['Public', 'ALB + NAT'], ['Private', 'app + DB'], ['Survives', '1 AZ loss']],
      say: 'Put it all together and you get the layout most teams start with. One VPC across two zones. A load balancer and NAT gateways in the public subnets. App servers and a database with a standby copy in the private subnets. Security groups between every layer. Lose a whole zone and the site stays up.',
      key: 'The classic <b>three-tier VPC</b>: public load balancer, private app tier, private data tier, in at least two AZs.',
      cmd: '# Next lesson: build this whole layout with Terraform\nmodule "vpc" {\n  source = "terraform-aws-modules/vpc/aws"\n  azs    = ["ap-south-1a", "ap-south-1b"]\n}',
      svg: () =>
        node(260, 6, 200, 36, 'Users', '', 0.1, 'var(--card)', 'var(--line)') + wire('M360 42 L360 62', 0.3) +
        `<g class="pop" ${d(0.2)}><rect x="20" y="62" width="680" height="320" rx="16" fill="none" stroke="var(--c)" stroke-width="3"/><text class="s" x="36" y="82" style="font-weight:600">VPC 10.0.0.0/16</text></g>` +
        [0, 1].map((i) => { const x = 40 + i * 335; return zone(x, 92, 310, 280, 'AZ ' + 'ab'[i], 0.4 + i * 0.1) +
          subnet(x + 12, 120, 286, 64, 'Public', '', 0.6, true) + box(x + 28, 142, 'ALB', 0.8) + box(x + 200, 142, 'NAT', 0.85, 'var(--mute)') +
          subnet(x + 12, 196, 286, 70, 'Private · app', '', 1, false) + box(x + 28, 222, 'app', 1.2) + box(x + 112, 222, 'app', 1.25) +
          subnet(x + 12, 278, 286, 82, 'Private · data', '', 1.4, false) + box(x + 28, 308, i ? 'standby' : 'primary', 1.6, i ? 'var(--mute)' : 'var(--c)'); }).join('') +
        `<line class="pop" ${d(1.8)} x1="142" y1="325" x2="403" y2="325" stroke="var(--c)" stroke-width="2" stroke-dasharray="4 4"/>` + txt(272, 318, 'replication', 's', 1.8),
    },
  ],
};
