// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const hbar = (y, label, v, max, del, col = 'var(--c)', unit = '$') =>
  `<g class="pop" ${d(del)}><text class="h" x="40" y="${y + 22}">${label}</text><rect class="grow" style="animation-delay:${del + 0.1}s" x="240" y="${y}" width="${(v / max) * 360}" height="32" rx="6" fill="${col}"/><text class="m" x="${250 + (v / max) * 360}" y="${y + 22}">${unit}${v.toLocaleString('en-US')}</text></g>`;

export const awsCost: Lesson = {
  id: 'aws-cost', t: 'Cloud Cost Basics', min: 8, lvl: 'Beginner',
  will: ['Know what drives a cloud bill', 'Right-size over-provisioned servers', 'Save with Savings Plans and Spot', 'Avoid surprise data transfer costs', 'Find and delete idle resources', 'Set budgets and tag everything'],
  scenes: [
    {
      tag: 'SETUP', n: 'The bill', t: 'Where a typical cloud bill goes',
      stats: [['Monthly bill', '$12,400'], ['Compute', '58%'], ['Storage', '14%'], ['Data transfer', '11%']],
      say: 'Cloud bills are pay as you go, which is great until nobody is watching. For most teams, compute, meaning EC2, containers and databases, is the biggest share. Then storage and data transfer, then everything else. Open Cost Explorer, group by service, and start with the biggest bar. Small fixes on big items beat big effort on small ones.',
      key: 'Start with the <b>biggest line items</b>, usually compute. Use <b>Cost Explorer</b> grouped by service.',
      cmd: '$ aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 \\\n    --granularity MONTHLY --metrics UnblendedCost --group-by Type=DIMENSION,Key=SERVICE',
      svg: () => hbar(50, 'EC2 + containers', 5200, 5200, 0.2) + hbar(105, 'RDS databases', 2000, 5200, 0.4) + hbar(160, 'S3 + EBS storage', 1740, 5200, 0.6, 'var(--mute)') + hbar(215, 'Data transfer', 1360, 5200, 0.8, 'var(--mute)') + hbar(270, 'Everything else', 2100, 5200, 1, 'var(--line)') + txt(360, 345, 'monthly bill $12,400', 'h', 1.4),
    },
    {
      tag: 'RIGHT-SIZE', n: 'Right-size', t: 'Most servers are bigger than they need to be',
      stats: [['Avg CPU', '9%'], ['From', 'm5.2xlarge'], ['To', 'm7g.large'], ['Saved', '~70%']],
      say: 'Servers are often sized for a guess made long ago. If an instance averages ten percent CPU, it is paying for ninety percent idle. Look at a few weeks of CPU and memory metrics, or use Compute Optimizer, and move to a smaller size. Newer Graviton ARM instances, the ones ending in g, give similar performance for about twenty percent less.',
      key: 'Check real usage, then <b>downsize</b>. Graviton (<code>m7g</code>, <code>c7g</code>) is often ~20% cheaper.',
      cmd: '$ aws compute-optimizer get-ec2-instance-recommendations\nm5.2xlarge → m7g.large  (estimated savings 71%)',
      svg: () =>
        `<g class="pop" ${d(0.2)}><rect x="60" y="80" width="260" height="220" rx="12" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><rect x="60" y="280" width="260" height="20" rx="4" fill="var(--c)"/><text class="h" x="190" y="70" text-anchor="middle">m5.2xlarge · 8 vCPU</text><text class="s" x="190" y="200" text-anchor="middle">91% idle</text></g>` +
        wire('M330 190 L420 190', 1) + `<g class="pop" ${d(1.2)}><rect x="430" y="220" width="160" height="80" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2"/><rect x="430" y="250" width="160" height="50" rx="4" fill="var(--c)" opacity=".8"/><text class="h" x="510" y="210" text-anchor="middle">m7g.large · 2 vCPU</text><text x="510" y="280" text-anchor="middle" style="fill:#fff;font-weight:600">~45% used</text></g>` +
        txt(510, 340, 'about 70% cheaper', 'h', 1.8),
    },
    {
      tag: 'COMMIT', n: 'Pricing models', t: 'Pay less by committing or by being flexible',
      stats: [['On-demand', '100%'], ['Savings Plan 1y', '~70%'], ['Spot', '~30%'], ['Spot risk', '2-min notice']],
      say: 'On demand is the full price with no commitment. If you know you will use a baseline of compute for a year or three, a Savings Plan cuts that by around thirty to fifty percent or more. Spot instances use spare capacity at up to ninety percent off, but AWS can take them back with two minutes\' notice, so use them for stateless, interruptible work like CI runners and batch jobs.',
      key: '<b>Savings Plans</b> for steady baseline, <b>Spot</b> for interruptible work, <b>on-demand</b> for the rest.',
      cmd: '# Karpenter NodePool\nrequirements:\n- key: karpenter.sh/capacity-type\n  operator: In\n  values: ["spot", "on-demand"]',
      svg: () => hbar(80, 'On-demand', 100, 100, 0.2, 'var(--mute)', '') + hbar(150, 'Savings Plan', 66, 100, 0.6, 'var(--c)', '') + hbar(220, 'Spot', 30, 100, 1, 'var(--c)', '') +
        txt(360, 40, 'relative price for the same compute (on-demand = 100)', 's', 0.1) + txt(360, 320, 'Spot: can be reclaimed with 2 minutes notice', 's', 1.6),
    },
    {
      tag: 'TRANSFER', n: 'Data transfer', t: 'Data transfer: the hidden cost',
      stats: [['In', 'free'], ['Out to internet', '~$0.09/GB'], ['Cross-AZ', '$0.01/GB each way'], ['NAT gateway', '$0.045/GB']],
      say: 'Data coming into AWS is free, but data going out to the internet costs money, and so does traffic between availability zones and through NAT gateways. A chatty service pulling images or calling S3 through a NAT gateway can quietly run up a big bill. Use a CDN for downloads, VPC endpoints for S3 and ECR, and keep chatty services in the same zone where it makes sense.',
      key: 'Watch <b>egress, cross-AZ and NAT gateway</b> traffic. Use <b>VPC endpoints</b> and a <b>CDN</b>.',
      cmd: '$ aws ec2 create-vpc-endpoint --vpc-id vpc-0a1 --service-name com.amazonaws.ap-south-1.s3 \\\n    --vpc-endpoint-type Gateway --route-table-ids rtb-0priv',
      svg: () =>
        node(30, 150, 140, 70, 'app', 'private subnet', 0.1) + wire('M170 170 L280 110', 0.4) + node(280, 80, 150, 60, 'NAT gateway', '$0.045/GB', 0.6, 'var(--card)', '#e5383b') + wire('M430 110 L540 110', 0.8) + node(540, 80, 150, 60, 'S3', '', 1, 'var(--cz)') +
        wire('M170 200 L540 270', 1.4) + node(280, 210, 150, 60, 'VPC endpoint', 'free for S3', 1.6, 'var(--cz)') + node(540, 240, 150, 60, 'S3', 'same data', 1.8, 'var(--cz)') +
        txt(360, 345, 'same request, no NAT charge', 's', 2.2),
    },
    {
      tag: 'CLEANUP', n: 'Idle resources', t: 'Delete what nobody uses',
      stats: [['Unattached EBS', '14 volumes'], ['Old snapshots', '320'], ['Idle load balancers', '3'], ['Dev at night', 'off']],
      say: 'Every account collects forgotten resources: disks left behind after instances were deleted, old snapshots, unused elastic IPs, load balancers with no targets, and test environments running all weekend. Find them with Trusted Advisor or a simple script, delete them, and schedule dev and test environments to shut down outside working hours.',
      key: 'Hunt <b>orphaned disks, snapshots, IPs and idle LBs</b>; <b>schedule dev environments off</b> at night.',
      cmd: '$ aws ec2 describe-volumes --filters Name=status,Values=available \\\n    --query "Volumes[].{id:VolumeId,gb:Size}" --output table',
      svg: () =>
        [['14 unattached EBS volumes', '$210/mo'], ['320 old snapshots', '$140/mo'], ['3 idle load balancers', '$60/mo'], ['dev cluster 24×7', '$900/mo']].map(([t, s], i) => node(40, 40 + i * 78, 380, 60, t, s, 0.2 + i * 0.3, 'var(--card)', '#e5383b') + cross(440, 70 + i * 78, 0.6 + i * 0.3)).join('') +
        node(500, 140, 200, 80, 'saved', '~$1,300 / month', 1.8, 'var(--cz)'),
    },
    {
      tag: 'CONTROL', n: 'Budgets & tags', t: 'Budgets, alerts and tags keep it under control',
      stats: [['Budget', '$13,000'], ['Alert at', '80% / 100%'], ['Tags', 'team · env · app'], ['Anomaly detection', 'on']],
      say: 'Set an AWS Budget with email or Slack alerts at eighty and one hundred percent, and turn on cost anomaly detection to catch sudden spikes. Tag every resource with team, environment and application, and enforce it with policy, so you can see who spends what. Make costs visible to the teams who create them, and they will start optimising on their own.',
      key: '<b>Budgets + anomaly alerts</b> catch surprises; <b>tags</b> show who spends what. Visibility changes behaviour.',
      cmd: '$ aws budgets create-budget --account-id 123456789012 --budget file://budget.json \\\n    --notifications-with-subscribers file://alerts.json',
      svg: () =>
        `<g class="pop" ${d(0.2)}><rect x="60" y="80" width="600" height="40" rx="8" fill="var(--zone)"/><rect class="grow" style="animation-delay:.3s" x="60" y="80" width="510" height="40" rx="8" fill="var(--c)"/><line x1="540" y1="66" x2="540" y2="134" stroke="#e0a100" stroke-width="3"/><line x1="660" y1="66" x2="660" y2="134" stroke="#e5383b" stroke-width="3"/><text class="s" x="540" y="154" text-anchor="middle">80% alert</text><text class="s" x="660" y="154" text-anchor="middle">budget</text></g>` +
        [['team: payments', '$4,100'], ['team: search', '$2,900'], ['env: dev', '$1,800'], ['untagged', '$3,600']].map(([t, s], i) => node(60 + i * 152, 210, 140, 64, t, s, 1 + i * 0.2, i === 3 ? 'var(--card)' : 'var(--cz)', i === 3 ? '#e5383b' : 'var(--c)')).join('') +
        txt(360, 320, 'untagged spend is the first thing to fix', 's', 2),
    },
  ],
};
