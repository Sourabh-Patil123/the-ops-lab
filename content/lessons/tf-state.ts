// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

export const tfState: Lesson = {
  id: 'tf-state', t: 'State, Locking and Drift', min: 10, lvl: 'Intermediate',
  will: ['Know what the state file holds', 'Store state remotely in S3', 'Lock state so two applies never collide', 'Detect and fix drift', 'Import existing resources', 'Move and remove resources from state safely'],
  scenes: [
    {
      tag: 'SETUP', n: 'State', t: 'State is Terraform\'s memory',
      stats: [['File', 'terraform.tfstate'], ['Maps', 'code ↔ real IDs'], ['Contains', 'secrets, sometimes'], ['Edit by hand', 'never']],
      say: 'Terraform keeps a state file that maps each resource in your code to the real object it created, like aws vpc main to vpc zero a one. Without it, Terraform would not know which VPC is yours. State also caches attributes and can contain secrets, like database passwords. Treat it as sensitive, never edit it by hand, and never lose it.',
      key: 'State maps <b>code names → real cloud IDs</b>. It can hold secrets: protect it, never hand-edit it.',
      cmd: '$ terraform state list\naws_vpc.main\naws_s3_bucket.logs\n$ terraform state show aws_vpc.main',
      svg: () =>
        node(30, 80, 200, 60, 'aws_vpc.main', 'in code', 0.1) + node(30, 180, 200, 60, 'aws_s3_bucket.logs', 'in code', 0.2) +
        `<g class="pop" ${d(0.5)}><rect x="270" y="60" width="180" height="200" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="360" y="92" text-anchor="middle">terraform.tfstate</text><text class="s" x="360" y="114" text-anchor="middle">the mapping</text></g>` +
        node(490, 80, 210, 60, 'vpc-0a1b2c3d', 'real in AWS', 0.9, 'var(--card)', 'var(--line)') + node(490, 180, 210, 60, 'shop-logs-prod', 'real in AWS', 1, 'var(--card)', 'var(--line)') +
        wire('M230 110 L270 140', 0.7) + wire('M230 210 L270 190', 0.7) + wire('M450 140 L490 110', 1.1) + wire('M450 190 L490 210', 1.1) +
        txt(360, 320, 'may contain passwords · encrypt it · restrict access', 's', 1.5),
    },
    {
      tag: 'REMOTE', n: 'Remote state', t: 'Keep state in a shared, encrypted backend',
      stats: [['Backend', 's3'], ['Bucket', 'versioned + encrypted'], ['Laptop copy', 'none'], ['Alternatives', 'Terraform Cloud · GCS']],
      say: 'A state file on your laptop does not work for a team: others cannot use it, and if your disk dies, it is gone. Configure a remote backend, typically an S3 bucket with versioning and encryption turned on. Everyone and every CI job reads and writes the same state, and versioning lets you recover an older copy if something goes wrong.',
      key: 'Use a <b>remote backend</b> (S3 with versioning + encryption). Never keep team state on a laptop or in git.',
      cmd: 'terraform {\n  backend "s3" {\n    bucket       = "shop-tfstate"\n    key          = "prod/network.tfstate"\n    region       = "ap-south-1"\n    encrypt      = true\n    use_lockfile = true\n  }\n}',
      svg: () =>
        [['Priya', 0.1], ['You', 0.25], ['CI', 0.4]].map(([t, del], i) => node(30, 60 + i * 100, 150, 56, t, 'terraform', del) + wire(`M180 ${88 + i * 100} L360 188`, del + 0.4)).join('') +
        `<g class="pop" ${d(1)}><path d="M360 130 L540 130 L520 260 L380 260 Z" fill="var(--cz)" stroke="var(--c)" stroke-width="2.5"/><ellipse cx="450" cy="130" rx="90" ry="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="450" y="196" text-anchor="middle">s3://shop-tfstate</text><text class="s" x="450" y="218" text-anchor="middle">versioned · encrypted</text></g>` +
        txt(450, 310, 'one shared source of truth', 's', 1.4),
    },
    {
      tag: 'LOCK', n: 'Locking', t: 'Locking stops two applies at once',
      stats: [['Lock', 'S3 lockfile (or DynamoDB)'], ['Holder', 'CI job #812'], ['Second apply', 'waits / fails'], ['Corruption', 'prevented']],
      say: 'If two people apply at the same moment, both read the same state, both make changes, and one overwrites the other\'s record, leaving state that no longer matches reality. A lock prevents that. The first run takes the lock; any other run waits or fails with a clear message until the lock is released. Newer Terraform can lock with a lock file in S3; older setups use a DynamoDB table.',
      key: 'State <b>locking</b> means only one apply runs at a time. Never <code>force-unlock</code> unless you are sure the holder is dead.',
      cmd: '$ terraform apply\nError: Error acquiring the state lock\nLock Info:\n  Who: ci-runner@812\n  Operation: OperationTypeApply',
      svg: () =>
        node(30, 70, 180, 60, 'CI job #812', 'apply · holds lock', 0.1, 'var(--cz)') + wire('M210 100 L320 160', 0.4) +
        `<g class="pop" ${d(0.6)}><rect x="320" y="120" width="160" height="110" rx="12" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><rect x="375" y="140" width="50" height="40" rx="6" fill="var(--c)"/><path d="M385 140 L385 128 Q400 110 415 128 L415 140" fill="none" stroke="var(--c)" stroke-width="5"/><text class="h" x="400" y="212" text-anchor="middle">state</text></g>` +
        node(30, 240, 180, 60, 'You', 'apply', 1, 'var(--card)', '#e5383b') + `<path class="pop" ${d(1.2)} d="M210 270 L320 200" stroke="#e5383b" stroke-width="2.5" stroke-dasharray="6 4"/>` + cross(265, 236, 1.4) +
        node(520, 140, 180, 70, 'Error acquiring', 'the state lock', 1.6, 'var(--card)', '#e5383b'),
    },
    {
      tag: 'DRIFT', n: 'Drift', t: 'Drift: someone changed it outside Terraform',
      stats: [['Code says', 'port 443 only'], ['Real SG', '443 + 22 open'], ['Detected by', 'plan'], ['Fix', 'apply or update code']],
      say: 'Drift happens when someone changes a resource directly in the console, for example opening port twenty two on a security group during an incident. The next terraform plan refreshes from the cloud and shows the difference. Then you decide: apply to put it back the way the code says, or, if the change was right, update the code to match. Running plan on a schedule catches drift early.',
      key: '<b>Drift</b> = reality ≠ code. <code>terraform plan</code> reveals it; fix by applying or by updating the code.',
      cmd: '$ terraform plan -detailed-exitcode   # exit 2 = changes / drift\n  ~ resource "aws_security_group" "web" {\n      - ingress { from_port = 22 … }',
      svg: () =>
        node(30, 60, 200, 70, 'code', 'ingress 443', 0.1, 'var(--cz)') + node(490, 60, 210, 70, 'real security group', '443 + 22 (added by hand)', 0.3, 'var(--card)', '#e5383b') +
        term(250, 160, 300, ['$ terraform plan', '~ aws_security_group.web', '    - ingress port 22'], 0.8) +
        node(30, 280, 300, 56, 'apply', 'put reality back to code', 1.6, 'var(--cz)') + node(400, 280, 300, 56, 'update code', 'if the change was right', 1.8),
    },
    {
      tag: 'IMPORT', n: 'Import', t: 'Bring existing resources under Terraform',
      stats: [['Block', 'import { }'], ['Generates', 'config (optional)'], ['Result', 'managed by TF'], ['Recreated', 'no']],
      say: 'You will often find resources created by hand before Terraform was used. Do not delete and recreate them. Write an import block with the resource address and the real ID, run plan, and Terraform adds it to state. It can even generate starter config for you. After that, the resource is managed like any other, with no downtime.',
      key: 'Use an <code>import</code> block to adopt existing resources into state <b>without recreating them</b>.',
      cmd: 'import {\n  to = aws_s3_bucket.legacy\n  id = "old-reports-bucket"\n}\n$ terraform plan -generate-config-out=generated.tf',
      svg: () =>
        node(30, 140, 200, 80, 'old-reports-bucket', 'made by hand in 2022', 0.1, 'var(--card)', 'var(--line)') + wire('M230 180 L300 180', 0.5) +
        term(300, 120, 230, ['import {', '  to = aws_s3_bucket.legacy', '  id = "old-reports-bucket"', '}'], 0.7) + wire('M530 180 L560 180', 1.4) +
        node(560, 140, 140, 80, 'in state', 'managed now', 1.6, 'var(--cz)') + txt(360, 300, 'nothing is deleted or recreated', 's', 2),
    },
    {
      tag: 'REFACTOR', n: 'moved & removed', t: 'Rename and split code without destroying things',
      stats: [['Rename', 'moved { }'], ['Stop managing', 'removed { }'], ['Without them', 'destroy + create'], ['Old way', 'terraform state mv']],
      say: 'If you rename a resource in code, Terraform thinks the old one should be destroyed and a new one created, which could delete a database. A moved block tells it the resource just has a new address. A removed block stops Terraform managing something without destroying it. Both are reviewed in git like any other change, unlike the older state mv commands.',
      key: '<code>moved {}</code> for renames, <code>removed {}</code> to let go. Never let a rename become <b>destroy + create</b>.',
      cmd: 'moved {\n  from = aws_db_instance.db\n  to   = aws_db_instance.main\n}\n$ terraform plan\nPlan: 0 to add, 0 to change, 0 to destroy.',
      svg: () =>
        zone(20, 40, 330, 300, 'RENAME WITHOUT moved', 0.1) + `<g class="pop" ${d(0.3)}><text x="50" y="110" style="font:700 18px 'JetBrains Mono',monospace;fill:#e5383b">-</text><text class="m" x="74" y="110">aws_db_instance.db</text><text x="50" y="150" style="font:700 18px 'JetBrains Mono',monospace;fill:#12a150">+</text><text class="m" x="74" y="150">aws_db_instance.main</text></g>` + txt(185, 230, 'database destroyed! 😱', 'h', 0.8) +
        zone(370, 40, 330, 300, 'WITH moved', 1.2) + term(390, 80, 290, ['moved {', '  from = aws_db_instance.db', '  to   = aws_db_instance.main', '}'], 1.4) + txt(535, 260, '0 to add, 0 to destroy', 'h', 2),
    },
  ],
};
