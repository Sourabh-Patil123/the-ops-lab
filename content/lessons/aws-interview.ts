// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');
const steps = (items, del = 0.3) => items.map(([t, s], i) =>
  `<g class="pop" ${d(del + i * 0.3)}><circle cx="60" cy="${102 + i * 48}" r="16" fill="var(--c)"/><text x="60" y="${107 + i * 48}" text-anchor="middle" style="fill:#fff;font-weight:700">${i + 1}</text><text class="h" x="92" y="${107 + i * 48}">${t}</text><text class="s" x="330" y="${107 + i * 48}">${s}</text></g>`).join('');

export const awsInterview: Lesson = {
  id: 'aws-interview', t: 'AWS Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Compare security groups and NACLs', 'Design a highly available web app', 'Explain IAM users, roles and policies', 'Choose between S3 storage classes', 'Debug an instance you cannot reach', 'Explain RDS Multi-AZ vs read replicas'],
  scenes: [
    {
      tag: 'Q1', n: 'SG vs NACL', t: 'Security group vs network ACL?',
      stats: [['SG', 'per instance, stateful'], ['NACL', 'per subnet, stateless'], ['SG rules', 'allow only'], ['NACL rules', 'allow + deny, ordered']],
      say: 'A security group is attached to an instance or network interface. It is stateful, so if you allow a request in, the reply is automatically allowed out, and it only has allow rules. A network ACL is attached to a whole subnet. It is stateless, so you must allow both directions, including ephemeral return ports, and it has numbered allow and deny rules evaluated in order. Most teams rely on security groups and leave NACLs at default.',
      key: '<b>SG</b>: instance-level, stateful, allow-only. <b>NACL</b>: subnet-level, stateless, ordered allow/deny.',
      cmd: '$ aws ec2 describe-security-groups --group-ids sg-web\n$ aws ec2 describe-network-acls --filters Name=vpc-id,Values=vpc-0a1',
      svg: () => q(1, 'Security group vs network ACL?') + two('SECURITY GROUP', ['attached to an instance / ENI', 'stateful: replies auto-allowed', 'allow rules only', 'all rules evaluated', 'your main tool'], 'NETWORK ACL', ['attached to a subnet', 'stateless: allow both ways', 'allow and deny rules', 'evaluated in number order', 'coarse extra layer']),
    },
    {
      tag: 'Q2', n: 'HA design', t: 'Design a highly available web application on AWS.',
      stats: [['AZs', '≥ 2'], ['Entry', 'Route 53 + ALB'], ['App', 'Auto Scaling group'], ['Data', 'RDS Multi-AZ']],
      say: 'Spread everything across at least two availability zones. Route 53 points to an application load balancer in public subnets. App servers run in an auto scaling group, or ECS or EKS, in private subnets in every zone, behind the load balancer with health checks. The database is RDS Multi AZ with automatic failover. Static files go to S3 behind CloudFront. Add backups, monitoring and alarms.',
      key: 'Answer by layer: <b>DNS → ALB → auto-scaled app in ≥2 AZs → Multi-AZ DB → S3 + CloudFront</b>, plus backups and alarms.',
      cmd: 'Route 53 → CloudFront → ALB (2 AZs) → ASG / ECS / EKS (2+ AZs) → RDS Multi-AZ\n                                                     └→ ElastiCache · S3',
      svg: () => q(2, 'Design a highly available web application on AWS.') +
        node(20, 180, 120, 56, 'Route 53', '', 0.2, 'var(--cz)') + wire('M140 208 L180 208', 0.4) + node(180, 180, 110, 56, 'ALB', '2 AZs', 0.5, 'var(--cz)') +
        [0, 1].map((i) => zone(320 + i * 195, 80, 180, 270, 'AZ ' + 'ab'[i], 0.7 + i * 0.1) + node(335 + i * 195, 120, 150, 50, 'app (ASG)', '', 0.9 + i * 0.1) + node(335 + i * 195, 200, 150, 50, 'app (ASG)', '', 1 + i * 0.1) + node(335 + i * 195, 285, 150, 50, i ? 'RDS standby' : 'RDS primary', '', 1.2 + i * 0.1, i ? 'var(--card)' : 'var(--cz)') + wire(`M290 208 L${335 + i * 195} 145`, 1.1)).join(''),
    },
    {
      tag: 'Q3', n: 'IAM concepts', t: 'IAM user vs role vs policy?',
      stats: [['User', 'long-term identity'], ['Role', 'assumed, temporary'], ['Policy', 'the permissions'], ['Best practice', 'roles + SSO']],
      say: 'A policy is a JSON document listing allowed or denied actions on resources; it does nothing until attached. A user is a long term identity with a password or access keys, increasingly avoided in favour of single sign on. A role is an identity with no long term credentials that something assumes to get temporary credentials: an EC2 instance, a Lambda, a pod, a CI job, or a person from another account.',
      key: '<b>Policy</b> = permissions. <b>User</b> = long-term identity. <b>Role</b> = assumed for temporary credentials. Prefer roles.',
      cmd: '$ aws sts assume-role --role-arn arn:aws:iam::123456789012:role/deploy --role-session-name ci\n$ aws sts get-caller-identity',
      svg: () => q(3, 'IAM user vs role vs policy?') +
        node(260, 90, 200, 64, 'Policy', 'JSON permissions', 0.3, 'var(--cz)') +
        wire('M330 154 L170 220', 0.7) + wire('M390 154 L550 220', 0.7) + node(60, 220, 220, 70, 'User', 'long-term keys · avoid', 0.9, 'var(--card)', '#e0a100') + node(440, 220, 220, 70, 'Role', 'assumed · temporary · prefer', 1.1, 'var(--cz)') +
        txt(550, 320, 'EC2 · Lambda · pods · CI · SSO users', 's', 1.4),
    },
    {
      tag: 'Q4', n: 'S3 classes', t: 'Which S3 storage class would you use?',
      stats: [['Standard', 'hot data'], ['Intelligent-Tiering', 'unknown pattern'], ['Standard-IA', 'monthly access'], ['Glacier Deep Archive', 'compliance, years']],
      say: 'Match the class to how often data is read. Standard for frequently used data. Intelligent Tiering when you do not know the access pattern; it moves objects automatically. Standard infrequent access for data read about once a month, like older backups, which is cheaper to store but charges per retrieval. Glacier classes for archives, with retrieval taking minutes to hours, and Deep Archive for compliance data kept for years.',
      key: 'Choose by <b>access frequency</b>; automate moves with <b>lifecycle rules</b> or <b>Intelligent-Tiering</b>.',
      cmd: '"Transitions": [\n  { "Days": 30,  "StorageClass": "STANDARD_IA" },\n  { "Days": 180, "StorageClass": "DEEP_ARCHIVE" }\n]',
      svg: () => q(4, 'Which S3 storage class would you use?') +
        [['Standard', 'daily use', 1], ['Intelligent-Tiering', 'unknown pattern', 0.8], ['Standard-IA', '~monthly', 0.55], ['Glacier Flexible', 'archives, hours', 0.2], ['Glacier Deep Archive', 'years, 12 h', 0.06]].map(([t, s, f], i) => `<g class="pop" ${d(0.3 + i * 0.25)}><text class="h" x="40" y="${108 + i * 52}">${t}</text><text class="s" x="40" y="${126 + i * 52}">${s}</text><rect class="grow" style="animation-delay:${0.4 + i * 0.25}s" x="300" y="${92 + i * 52}" width="${Math.max(10, f * 360)}" height="24" rx="6" fill="var(--c)" opacity="${1 - i * 0.12}"/></g>`).join('') + txt(480, 365, 'bar = relative storage price', 's', 1.8),
    },
    {
      tag: 'Q5', n: "Can't SSH", t: 'You cannot reach an EC2 instance. Walk me through it.',
      stats: [['Check 1', 'instance state + status checks'], ['Check 2', 'security group'], ['Check 3', 'route table / IGW'], ['Better', 'SSM Session Manager']],
      say: 'Go from the outside in. Is the instance running and passing both status checks? Is it in a public subnet with a route to an internet gateway and a public IP, or are you correctly going through a bastion or VPN? Does the security group allow port twenty two from your IP? Does the network ACL allow it both ways? Is the key pair right and sshd running? Better still, use Systems Manager Session Manager and skip SSH entirely.',
      key: 'Outside in: <b>state → public IP / route → security group → NACL → key / sshd</b>. Prefer <b>SSM Session Manager</b>.',
      cmd: '$ aws ec2 describe-instance-status --instance-ids i-0abc\n$ aws ssm start-session --target i-0abc',
      svg: () => q(5, 'You cannot reach an EC2 instance. Walk me through it.') + steps([['Instance state', 'running? 2/2 status checks?'], ['Network path', 'public IP + route to IGW, or bastion/VPN'], ['Security group', 'port 22 from my IP?'], ['Network ACL', 'inbound 22 and outbound ephemeral'], ['Key and sshd', 'right key pair, service running'], ['Skip SSH', 'aws ssm start-session']]),
    },
    {
      tag: 'Q6', n: 'Multi-AZ vs replicas', t: 'RDS Multi-AZ vs read replicas?',
      stats: [['Multi-AZ', 'availability'], ['Read replica', 'read scaling'], ['Failover', 'automatic, ~1-2 min'], ['Replica lag', 'possible']],
      say: 'Multi AZ is for availability. RDS keeps a synchronous standby copy in another zone that you cannot read from, and fails over to it automatically if the primary or its zone goes down. Read replicas are for scaling reads. They are asynchronous copies you can send read queries to, possibly in other regions, but they can lag slightly behind, and promoting one is a manual step.',
      key: '<b>Multi-AZ</b> = automatic failover (HA). <b>Read replicas</b> = more read capacity (scale). Often you use both.',
      cmd: '$ aws rds modify-db-instance --db-instance-identifier shop --multi-az --apply-immediately\n$ aws rds create-db-instance-read-replica --db-instance-identifier shop-ro-1 --source-db-instance-identifier shop',
      svg: () => q(6, 'RDS Multi-AZ vs read replicas?') +
        node(260, 90, 200, 64, 'primary', 'reads + writes', 0.3, 'var(--cz)') +
        wire('M300 154 L160 230', 0.7) + node(40, 230, 240, 70, 'Multi-AZ standby', 'sync · not readable · auto failover', 0.9) +
        wire('M420 154 L560 230', 1.1) + node(440, 230, 240, 70, 'read replica', 'async · readable · may lag', 1.3) + txt(160, 330, 'for availability', 's', 1.5) + txt(560, 330, 'for read scaling', 's', 1.6),
    },
  ],
};
