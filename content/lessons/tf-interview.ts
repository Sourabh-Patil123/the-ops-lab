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

export const tfInterview: Lesson = {
  id: 'tf-interview', t: 'Terraform Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Compare Terraform with Ansible', 'Explain what state is and where to keep it', 'Use count vs for_each correctly', 'Handle secrets in Terraform', 'Run Terraform safely in CI', 'Recover from a corrupted or lost state'],
  scenes: [
    {
      tag: 'Q1', n: 'vs Ansible', t: 'Terraform vs Ansible: what is the difference?',
      stats: [['Terraform', 'provision infra'], ['Ansible', 'configure servers'], ['TF style', 'declarative + state'], ['Together', 'common']],
      say: 'Terraform is built for provisioning: creating and changing cloud resources like networks, clusters and databases, declaratively, with a state file and a plan. Ansible is built for configuration: logging into servers to install packages and manage files, running tasks in order, without state. They often work together, Terraform builds the machines and Ansible or a golden image configures them. With containers, much of the Ansible part goes away.',
      key: '<b>Terraform provisions</b> (cloud resources, state, plan). <b>Ansible configures</b> (inside servers, tasks).',
      cmd: '$ terraform apply      # create 3 EC2 + VPC + RDS\n$ ansible-playbook -i inventory site.yml   # install nginx on them',
      svg: () => q(1, 'Terraform vs Ansible: what is the difference?') + two('TERRAFORM', ['provisions cloud resources', 'declarative end state', 'state file + plan', 'great for VPC, EKS, RDS', 'immutable mindset'], 'ANSIBLE', ['configures servers over SSH', 'ordered tasks', 'no state file', 'great for packages, files', 'mutable servers']),
    },
    {
      tag: 'Q2', n: 'State', t: 'What is Terraform state, and where should it live?',
      stats: [['Holds', 'resource ↔ ID map'], ['Lives in', 'remote backend'], ['Needs', 'locking + encryption'], ['Never', 'in git']],
      say: 'State is Terraform\'s record of which real resources belong to which addresses in your code, plus their attributes. Terraform needs it to plan correctly and to track dependencies and deletions. In a team it must live in a remote backend like S3, with versioning, encryption and locking, split per environment, never in git, because it can contain secrets and must not be edited concurrently.',
      key: 'State = <b>code ↔ reality map</b>. Remote backend, <b>versioned, encrypted, locked</b>, split per env. Never in git.',
      cmd: 'backend "s3" {\n  bucket       = "shop-tfstate"\n  key          = "prod/eks.tfstate"\n  encrypt      = true\n  use_lockfile = true\n}',
      svg: () => q(2, 'What is Terraform state, and where should it live?') + steps([['Maps addresses to IDs', 'aws_vpc.main → vpc-0a1b'], ['Remote backend', 'S3, GCS, Terraform Cloud'], ['Versioned + encrypted', 'recover old copies, protect secrets'], ['Locked', 'one apply at a time'], ['Split', 'per environment and layer'], ['Never', 'in git or edited by hand']]),
    },
    {
      tag: 'Q3', n: 'count vs for_each', t: 'count vs for_each: which and why?',
      stats: [['count', 'list by index'], ['for_each', 'map/set by key'], ['Remove middle item', 'count: shifts!'], ['Prefer', 'for_each']],
      say: 'Both create multiple copies of a resource. Count makes them by number, so they are addressed as zero, one, two. If you remove the middle item from a list, every item after it shifts index, and Terraform destroys and recreates them. for each creates them from a map or set, addressed by a stable key like the user name, so removing one only affects that one. Use count only for simple on or off toggles.',
      key: '<b>Prefer for_each</b> (stable keys). <code>count</code> re-indexes when items are removed, causing destroy/recreate.',
      cmd: 'resource "aws_iam_user" "u" {\n  for_each = toset(["asha", "ravi", "meera"])\n  name     = each.key\n}\n# remove "ravi" → only aws_iam_user.u["ravi"] is destroyed',
      svg: () => q(3, 'count vs for_each: which and why?') +
        zone(20, 80, 330, 270, 'count · remove "ravi"', 0.2) + ['[0] asha', '[1] ravi → meera ✕', '[2] meera ✕'].map((t, i) => node(40, 120 + i * 66, 290, 50, t, i ? 'destroy + recreate' : 'unchanged', 0.4 + i * 0.2, 'var(--card)', i ? '#e5383b' : 'var(--line)')).join('') +
        zone(370, 80, 330, 270, 'for_each · remove "ravi"', 1.1) + ['["asha"]', '["ravi"] removed', '["meera"]'].map((t, i) => node(390, 120 + i * 66, 290, 50, t, i === 1 ? 'only this one' : 'unchanged', 1.3 + i * 0.2, i === 1 ? 'var(--card)' : 'var(--cz)', i === 1 ? '#e0a100' : 'var(--c)')).join(''),
    },
    {
      tag: 'Q4', n: 'Secrets', t: 'How do you handle secrets in Terraform?',
      stats: [['In .tf files', 'never'], ['sensitive', 'hides output only'], ['State', 'still contains them'], ['Best', 'secret manager / generated']],
      say: 'Never write secrets into dot tf or tfvars files in git. Marking a variable sensitive only hides it from output; it is still stored in state, which is why state must be encrypted and access controlled. Better: let the cloud generate and store the secret, for example RDS managed passwords in Secrets Manager, or read it at apply time from a secret manager, and pass credentials through environment variables or OIDC.',
      key: 'No secrets in git. <code>sensitive</code> only hides output; <b>state still holds secrets</b>. Prefer managed/generated secrets.',
      cmd: 'resource "aws_db_instance" "main" {\n  manage_master_user_password = true   # stored in Secrets Manager\n}\nvariable "api_token" { sensitive = true }',
      svg: () => q(4, 'How do you handle secrets in Terraform?') + two('AVOID', ['password = "hunter2" in .tf', 'secrets in tfvars in git', 'thinking sensitive = safe', 'unencrypted state'], 'DO', ['manage_master_user_password', 'read from secret manager', 'env vars / OIDC for creds', 'encrypt + restrict state']),
    },
    {
      tag: 'Q5', n: 'CI workflow', t: 'How do you run Terraform safely in a team?',
      stats: [['PR', 'fmt · validate · plan'], ['Plan shown', 'as PR comment'], ['Apply', 'after merge, from CI'], ['Humans', 'no prod creds']],
      say: 'Run Terraform from CI, not laptops. On every pull request, run fmt, validate, a linter like tflint, a security scan like checkov, and plan, posting the plan as a comment for review. After approval and merge, CI applies the saved plan using OIDC credentials. Protect production with required reviews, and nobody needs permanent admin keys on their laptop.',
      key: '<b>PR: fmt, validate, lint, scan, plan as comment → merge → CI applies</b> with OIDC. No applies from laptops.',
      cmd: '$ terraform fmt -check && terraform validate\n$ tflint && checkov -d .\n$ terraform plan -out=tfplan   # posted to the PR\n# after merge: terraform apply tfplan',
      svg: () => q(5, 'How do you run Terraform safely in a team?') +
        ['fmt · validate', 'lint · scan', 'plan on PR', 'review · merge', 'CI apply'].map((t, i) => node(20 + i * 138, 150, 124, 70, t, '', 0.3 + i * 0.3, i === 4 ? 'var(--cz)' : 'var(--card)') + (i ? wire(`M${20 + i * 138 - 14} 185 L${20 + i * 138} 185`, 0.2 + i * 0.3) : '')).join('') +
        txt(360, 290, 'no one applies to production from a laptop', 's', 2),
    },
    {
      tag: 'Q6', n: 'State recovery', t: 'Your state file is lost or corrupted. What now?',
      stats: [['Step 1', 'stop all applies'], ['Step 2', 'restore S3 version'], ['If gone', 'import resources'], ['Prevent', 'versioning + locking']],
      say: 'First, stop anyone from applying, because a plan against empty or broken state may try to recreate everything. If the backend bucket has versioning, restore the last good version of the state file. If there is no backup, rebuild state by importing each existing resource with import blocks, checking that plan shows no changes. Then make sure versioning, locking and restricted access are in place so it cannot happen again.',
      key: '<b>Freeze applies → restore a versioned copy → else re-import → plan shows no changes</b>. Then fix the backend setup.',
      cmd: '$ aws s3api list-object-versions --bucket shop-tfstate --prefix prod/eks.tfstate\n$ aws s3api get-object --bucket shop-tfstate --key prod/eks.tfstate --version-id 3HL4… eks.tfstate',
      svg: () => q(6, 'Your state file is lost or corrupted. What now?') + steps([['Freeze', 'no applies until fixed'], ['Restore', 'previous S3 object version'], ['Or re-import', 'import blocks for each resource'], ['Verify', 'plan shows 0 changes'], ['Prevent', 'versioning, locking, least access'], ['Write it up', 'short postmortem']]),
    },
  ],
};
