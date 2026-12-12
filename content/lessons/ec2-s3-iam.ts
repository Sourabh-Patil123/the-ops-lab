// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const box = (x, y, t, del, fill = 'var(--c)', w = 74) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="34" rx="7" fill="${fill}"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" style="fill:#fff;font-size:12px;font-weight:600">${t}</text></g>`;
const bucket = (x, y, t, del) =>
  `<g class="pop" ${d(del)}><path d="M${x} ${y} L${x + 140} ${y} L${x + 124} ${y + 110} L${x + 16} ${y + 110} Z" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><ellipse cx="${x + 70}" cy="${y}" rx="70" ry="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="${x + 70}" y="${y + 64}" text-anchor="middle">${t}</text></g>`;

export const ec2S3Iam: Lesson = {
  id: 'ec2-s3-iam', t: 'EC2, S3 and IAM', min: 11, lvl: 'Beginner',
  will: ['Launch and size an EC2 instance', 'Use AMIs and user data', 'Store objects in S3', 'Control S3 access and costs', 'Write an IAM policy', 'Use roles instead of access keys'],
  scenes: [
    {
      tag: 'SETUP', n: 'EC2', t: 'EC2 is a virtual server you rent by the second',
      stats: [['Instance', 't3.medium'], ['vCPU / RAM', '2 / 4 GiB'], ['Price', '~$0.04/h'], ['Families', 't · m · c · r · g']],
      say: 'EC2 gives you virtual machines. You pick an instance type, a family letter plus a size. T types are cheap and burstable for light workloads, M is general purpose, C is compute heavy, R has lots of memory, and G has GPUs. You pay by the second while it runs, and you can stop it, resize it or throw it away at any time.',
      key: 'Instance type = <b>family + size</b> (<code>m7g.large</code>). Pick by CPU, memory and price; change any time.',
      cmd: '$ aws ec2 run-instances --image-id ami-0abc… --instance-type t3.medium \\\n    --subnet-id subnet-0a1 --security-group-ids sg-web --key-name ops',
      svg: () =>
        [['t3', 'burstable · cheap', 0.3], ['m7g', 'general purpose', 0.5], ['c7g', 'compute heavy', 0.6], ['r7g', 'memory heavy', 0.75], ['g5', 'GPU', 0.9]].map(([t, s, f], i) =>
          `<g class="pop" ${d(0.2 + i * 0.2)}><rect x="${30 + i * 136}" y="${300 - f * 220}" width="116" height="${f * 220}" rx="10" fill="${i === 0 ? 'var(--c)' : 'var(--cz)'}" stroke="var(--c)" stroke-width="2"/><text class="h" x="${88 + i * 136}" y="${330}" text-anchor="middle">${t}</text><text class="s" x="${88 + i * 136}" y="${350}" text-anchor="middle">${s}</text></g>`).join('') +
        txt(360, 40, 'bar height ≈ relative power and price', 's', 1.4),
    },
    {
      tag: 'BOOT', n: 'AMI & user data', t: 'AMIs and user data set up the machine',
      stats: [['AMI', 'Amazon Linux 2023'], ['User data', 'runs at first boot'], ['Disk', 'EBS gp3 20 GiB'], ['Golden AMI', 'pre-baked app']],
      say: 'An AMI, or Amazon machine image, is the disk template the instance starts from: the operating system and anything pre-installed. User data is a script that runs once on first boot, perfect for installing packages or starting your app. The root disk is an EBS volume, network storage that survives stopping the instance. Many teams bake a golden AMI so new servers boot ready to go.',
      key: '<b>AMI</b> = starting disk image. <b>User data</b> = first-boot script. <b>EBS</b> = the network disk it boots from.',
      cmd: '#!/bin/bash\n# user data\ndnf install -y nginx\nsystemctl enable --now nginx',
      svg: () =>
        node(30, 60, 180, 64, 'AMI', 'Amazon Linux 2023', 0.1, 'var(--cz)') + node(30, 160, 180, 64, 'user data', 'install nginx', 0.4) + node(30, 260, 180, 64, 'EBS gp3', '20 GiB root disk', 0.7) +
        wire('M210 92 L330 170', 0.9) + wire('M210 192 L330 190', 1) + wire('M210 292 L330 210', 1.1) +
        `<g class="pop" ${d(1.3)}><rect x="330" y="120" width="200" height="140" rx="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="430" y="160" text-anchor="middle">EC2 instance</text><text class="s" x="430" y="184" text-anchor="middle">t3.medium</text></g>` + box(395, 205, 'nginx', 1.8) +
        wire('M530 190 L580 190', 2) + node(580, 160, 120, 60, 'running', 'in ~40 s', 2.2, 'var(--cz)'),
    },
    {
      tag: 'STORAGE', n: 'S3', t: 'S3 stores files as objects in buckets',
      stats: [['Durability', '99.999999999%'], ['Max object', '5 TB'], ['Addressed by', 'bucket + key'], ['Price', '~$0.023/GB-month']],
      say: 'S3 is object storage. You create a bucket with a globally unique name, and put objects into it, each identified by a key that looks like a path. It is not a disk you mount; you read and write whole objects over HTTPS. It is extremely durable, scales without limits, and is used for backups, logs, static websites, data lakes and build artifacts.',
      key: 'S3 = <b>buckets of objects</b> addressed by key, over HTTPS. Not a filesystem; read and write whole objects.',
      cmd: '$ aws s3 cp backup.tgz s3://shop-backups-prod/db/2026-12-12.tgz\n$ aws s3 ls s3://shop-backups-prod/db/',
      svg: () =>
        bucket(80, 90, 'shop-backups-prod', 0.2) +
        ['db/2026-12-11.tgz', 'db/2026-12-12.tgz', 'logs/app.log.gz', 'site/index.html'].map((k, i) => `<g class="pop" ${d(0.6 + i * 0.25)}><rect x="300" y="${70 + i * 58}" width="260" height="44" rx="8" fill="var(--card)" stroke="var(--line)"/><text class="m" x="316" y="${98 + i * 58}">${k}</text></g>`).join('') +
        txt(430, 330, 'key looks like a path, but it is just a name', 's', 1.8) + wire('M220 140 L300 92', 0.6),
    },
    {
      tag: 'S3 OPS', n: 'S3 safety', t: 'Keep buckets private, versioned and cheap',
      stats: [['Block public access', 'on'], ['Versioning', 'on'], ['Encryption', 'SSE-S3 default'], ['Lifecycle', '30 d → Glacier']],
      say: 'Many data leaks come from public buckets, so keep Block Public Access on and share with presigned URLs or a CDN instead. Turn on versioning, so overwritten or deleted objects can be recovered. Objects are encrypted at rest by default. Lifecycle rules move old data to cheaper storage classes like Glacier and delete it after a retention period.',
      key: '<b>Block public access</b>, <b>versioning</b>, encryption, and <b>lifecycle rules</b> to cut cost.',
      cmd: '$ aws s3api put-bucket-versioning --bucket shop-backups-prod \\\n    --versioning-configuration Status=Enabled\n$ aws s3 presign s3://shop-backups-prod/report.pdf --expires-in 600',
      svg: () =>
        [['Block public access', 'no accidental leaks'], ['Versioning', 'undo deletes'], ['Encryption', 'on by default'], ['Lifecycle rules', 'Standard → IA → Glacier']].map(([t, s], i) => node(30, 40 + i * 78, 260, 60, t, s, 0.2 + i * 0.3, 'var(--cz)')).join('') +
        [['Standard', 1, '0 – 30 days'], ['Infrequent Access', 0.55, '30 – 90 days'], ['Glacier', 0.18, '90+ days']].map(([t, f, s], i) => `<g class="pop" ${d(1.4 + i * 0.3)}><text class="h" x="340" y="${88 + i * 80}">${t}</text><rect class="grow" style="animation-delay:${1.5 + i * 0.3}s" x="340" y="${98 + i * 80}" width="${f * 340}" height="22" rx="6" fill="var(--c)"/><text class="s" x="340" y="${138 + i * 80}">${s} · cost ${['$$$', '$$', '$'][i]}</text></g>`).join(''),
    },
    {
      tag: 'IAM', n: 'Policies', t: 'IAM policies say who can do what',
      stats: [['Effect', 'Allow'], ['Action', 's3:GetObject'], ['Resource', 'bucket/*'], ['Default', 'deny everything']],
      say: 'IAM controls access to every AWS API. A policy is a JSON document of statements: an effect, allow or deny, a list of actions like s3 get object, and the resources they apply to. Everything is denied unless a policy allows it, and an explicit deny always wins. Grant the smallest set of actions on the smallest set of resources.',
      key: 'Policy = <b>Effect + Action + Resource</b>. Default deny; explicit deny wins. Grant <b>least privilege</b>.',
      cmd: '{\n  "Effect": "Allow",\n  "Action": ["s3:GetObject", "s3:PutObject"],\n  "Resource": "arn:aws:s3:::shop-backups-prod/db/*"\n}',
      svg: () =>
        term(30, 50, 380, ['{', '  "Effect": "Allow",', '  "Action": ["s3:GetObject",', '             "s3:PutObject"],', '  "Resource": "arn:aws:s3:::', '     shop-backups-prod/db/*"', '}'], 0.1) +
        node(450, 50, 250, 60, 'GetObject db/x.tgz', 'allowed ✓', 1, 'var(--cz)') + node(450, 140, 250, 60, 'DeleteObject db/x.tgz', 'not listed → denied', 1.3, 'var(--card)', '#e5383b') + node(450, 230, 250, 60, 'GetObject logs/app.log', 'other prefix → denied', 1.6, 'var(--card)', '#e5383b') +
        cross(680, 170, 1.5) + cross(680, 260, 1.8),
    },
    {
      tag: 'ROLES', n: 'Roles', t: 'Use roles, not long-lived access keys',
      stats: [['EC2', 'instance profile'], ['Credentials', 'temporary, auto-rotated'], ['Access keys on disk', 'none'], ['Humans', 'SSO']],
      say: 'Never copy access keys onto a server or into code. Give the EC2 instance an IAM role instead. The instance gets temporary credentials from the metadata service, rotated automatically, and the AWS SDK finds them with no configuration. The same idea applies everywhere: roles for Lambda, ECS tasks, Kubernetes pods and CI jobs, and single sign on for people.',
      key: '<b>Roles give temporary credentials</b>. No access keys in code, on disks or in git.',
      cmd: '$ curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/app-role\n{ "AccessKeyId": "ASIA…", "Expiration": "2026-12-12T19:42:00Z" }',
      svg: () =>
        zone(20, 40, 330, 300, 'AVOID', 0.1) + node(50, 90, 270, 60, 'aws_secret_access_key', 'in .env or code', 0.3, 'var(--card)', '#e5383b') + cross(300, 100, 0.7) + txt(185, 200, 'never expires, easy to leak', 's', 0.8) +
        zone(370, 40, 330, 300, 'USE', 1) + node(400, 80, 270, 56, 'IAM role: app-role', 'S3 read/write db/*', 1.2, 'var(--cz)') + wire('M535 136 L535 180', 1.5) + node(400, 180, 270, 56, 'EC2 instance', 'temporary creds, auto-rotated', 1.7) + txt(535, 290, 'SDK finds them automatically', 's', 2),
    },
  ],
};
