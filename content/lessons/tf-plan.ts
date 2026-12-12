// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const hcl = (x, y, w, lines, hot = [], del = 0) =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${24 + lines.length * 21}" rx="10" fill="#0d1222"/>` +
  lines.map((l, i) => `${hot.includes(i) ? `<rect class="pop" ${d(del + 0.4 + hot.indexOf(i) * 0.4)} x="${x + 6}" y="${y + 13 + i * 21}" width="${w - 12}" height="21" rx="4" fill="var(--c)" opacity=".3"/>` : ''}<text class="m" xml:space="preserve" x="${x + 14}" y="${y + 28 + i * 21}" style="white-space:pre;font-size:12.5px;fill:${/^\s*#/.test(l) ? '#8b95b5' : /^(resource|provider|terraform|variable|output|module|data)/.test(l) ? '#7ee2a8' : '#d6e2ff'}">${l}</text>`).join('') + `</g>`;
const plan = (x, y, sym, t, del) => {
  const col = sym === '+' ? '#12a150' : sym === '~' ? '#e0a100' : sym === '-' ? '#e5383b' : 'var(--mute)';
  return `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="300" height="42" rx="8" fill="var(--card)" stroke="${col}" stroke-width="2"/><text x="${x + 20}" y="${y + 28}" style="font:700 18px 'JetBrains Mono',monospace;fill:${col}">${sym}</text><text class="m" x="${x + 44}" y="${y + 27}">${t}</text></g>`;
};

export const tfPlan: Lesson = {
  id: 'tf-plan', t: 'How Terraform Plan and Apply Work', min: 9, lvl: 'Beginner',
  will: ['Describe infrastructure as code', 'Read a resource block', 'Know what terraform init does', 'Read a plan: + ~ -', 'Apply safely', 'Use variables and outputs'],
  scenes: [
    {
      tag: 'SETUP', n: 'IaC', t: 'Infrastructure as code: describe it, don\'t click it',
      stats: [['Language', 'HCL'], ['Style', 'declarative'], ['Providers', 'AWS · GCP · Azure · 3,000+'], ['Review', 'pull requests']],
      say: 'Clicking through a cloud console is slow, hard to repeat and leaves no record. Terraform lets you describe the infrastructure you want in text files, in a language called HCL. You say what should exist, not the steps to create it, and Terraform works out the steps. The files live in git, so changes are reviewed, repeatable and documented.',
      key: 'Terraform is <b>declarative</b>: you describe the <b>end state</b>, it works out the API calls.',
      cmd: '$ ls infra/\nmain.tf  variables.tf  outputs.tf  versions.tf',
      svg: () =>
        zone(20, 40, 330, 300, 'CLICK-OPS', 0.1) + ['open console', 'click Create VPC', 'type CIDR…', 'forget a tag', 'repeat for prod?'].map((s, i) => txt(50, 90 + i * 44, `${i + 1}. ${s}`, 's', 0.3 + i * 0.12, 'start')).join('') + cross(300, 300, 1) +
        zone(370, 40, 330, 300, 'TERRAFORM', 1.2) + hcl(390, 80, 290, ['resource "aws_vpc" "main" {', '  cidr_block = "10.0.0.0/16"', '  tags = { env = "prod" }', '}'], [], 1.4) + txt(535, 270, 'reviewed · repeatable · in git', 's', 1.9),
    },
    {
      tag: 'HCL', n: 'Resources', t: 'A resource block describes one thing',
      stats: [['Type', 'aws_s3_bucket'], ['Name', 'logs'], ['Reference', 'aws_s3_bucket.logs.arn'], ['Order', 'from references']],
      say: 'Each resource block has a type, like aws s3 bucket, a local name, and arguments. Resources can refer to each other, like a bucket policy using the bucket\'s ID. Terraform reads those references to build a dependency graph, so it creates the bucket before the policy, without you writing any order. Independent resources are created in parallel.',
      key: '<code>resource "TYPE" "NAME" { … }</code>. References between resources define the <b>order automatically</b>.',
      cmd: '$ terraform graph | dot -Tpng > graph.png',
      svg: () =>
        hcl(20, 30, 400, ['resource "aws_s3_bucket" "logs" {', '  bucket = "shop-logs-prod"', '}', '', 'resource "aws_s3_bucket_versioning" "logs" {', '  bucket = aws_s3_bucket.logs.id', '  versioning_configuration { status = "Enabled" }', '}'], [5], 0.1) +
        node(470, 60, 220, 60, 'aws_s3_bucket.logs', 'created first', 1, 'var(--cz)') + wire('M580 120 L580 200', 1.4) + node(470, 200, 220, 60, '…_versioning.logs', 'needs bucket id', 1.6) + txt(580, 300, 'order comes from the reference', 's', 1.9),
    },
    {
      tag: 'INIT', n: 'init', t: 'terraform init downloads providers',
      stats: [['Provider', 'hashicorp/aws ~> 5.0'], ['Lock file', '.terraform.lock.hcl'], ['Backend', 'configured'], ['Run', 'once per checkout']],
      say: 'Terraform itself does not know about AWS. Providers are plugins that translate your resources into API calls. terraform init reads the required providers block, downloads the right versions, records exact versions in a lock file you commit, and sets up the backend where state is stored. Run it once after cloning, or after changing providers or modules.',
      key: '<code>terraform init</code> = download providers + modules, set up the backend. Commit <code>.terraform.lock.hcl</code>.',
      cmd: '$ terraform init\nInitializing provider plugins...\n- Installing hashicorp/aws v5.80.0...\nTerraform has been successfully initialized!',
      svg: () =>
        hcl(20, 40, 360, ['terraform {', '  required_providers {', '    aws = {', '      source  = "hashicorp/aws"', '      version = "~> 5.0"', '    }', '  }', '}'], [3, 4], 0.1) +
        wire('M380 140 L440 140', 1.2) + node(440, 100, 250, 80, 'registry.terraform.io', 'hashicorp/aws v5.80.0', 1.4, 'var(--cz)') +
        wire('M565 180 L565 230', 1.8) + node(440, 230, 250, 60, '.terraform.lock.hcl', 'exact versions · commit it', 2),
    },
    {
      tag: 'PLAN', n: 'plan', t: 'terraform plan shows exactly what will change',
      stats: [['+ create', '2'], ['~ update', '1'], ['- destroy', '0'], ['Changes made', 'none yet']],
      say: 'terraform plan compares three things: your code, the state file that records what Terraform created, and what really exists in the cloud. It then prints exactly what it would do. Plus means create, tilde means update in place, minus means destroy, and minus plus means replace. Nothing changes yet. Always read the plan, especially any destroy or replace.',
      key: '<b>+</b> create · <b>~</b> update · <b>-</b> destroy · <b>-/+</b> replace. <b>Read every line</b> before applying.',
      cmd: '$ terraform plan -out=tfplan\nPlan: 2 to add, 1 to change, 0 to destroy.',
      svg: () =>
        node(30, 60, 160, 56, 'code', '.tf files', 0.1) + node(30, 150, 160, 56, 'state', 'terraform.tfstate', 0.2) + node(30, 240, 160, 56, 'real cloud', 'AWS APIs', 0.3) +
        wire('M190 88 L280 170', 0.6) + wire('M190 178 L280 178', 0.6) + wire('M190 268 L280 186', 0.6) + node(280, 140, 100, 76, 'plan', 'diff', 0.8, 'var(--cz)') +
        plan(410, 70, '+', 'aws_s3_bucket.logs', 1.2) + plan(410, 125, '+', 'aws_s3_bucket_versioning.logs', 1.4) + plan(410, 180, '~', 'aws_vpc.main  tags', 1.6) + txt(560, 260, '2 to add · 1 to change · 0 to destroy', 'm', 1.9),
    },
    {
      tag: 'APPLY', n: 'apply', t: 'terraform apply makes it real',
      stats: [['API calls', '3'], ['Time', '18 s'], ['State', 'updated'], ['Saved plan', 'tfplan']],
      say: 'terraform apply carries out the plan. It calls the cloud APIs in dependency order, in parallel where possible, and records every created resource and its ID in the state file. Applying a saved plan file guarantees you get exactly what you reviewed. In teams, apply usually runs from CI after the plan has been reviewed on a pull request.',
      key: 'Apply a <b>saved plan</b> (<code>terraform apply tfplan</code>) so what runs is exactly what was reviewed.',
      cmd: '$ terraform apply tfplan\naws_s3_bucket.logs: Creating...\naws_s3_bucket.logs: Creation complete after 2s [id=shop-logs-prod]\nApply complete! Resources: 2 added, 1 changed, 0 destroyed.',
      svg: () =>
        node(30, 150, 150, 70, 'tfplan', 'reviewed', 0.1, 'var(--cz)') + wire('M180 185 L260 185', 0.4) + node(260, 150, 150, 70, 'terraform', 'apply', 0.6) +
        [['S3 bucket', '+'], ['versioning', '+'], ['VPC tags', '~']].map(([t, s], i) => wire(`M410 185 L500 ${85 + i * 100}`, 1 + i * 0.3) + node(500, 55 + i * 100, 200, 60, t, s === '+' ? 'created' : 'updated', 1.2 + i * 0.3, 'var(--cz)')).join('') +
        wire('M335 220 L335 280', 2.2) + node(250, 280, 170, 56, 'state file', 'IDs recorded', 2.4),
    },
    {
      tag: 'REUSE', n: 'Variables', t: 'Variables in, outputs out',
      stats: [['variable', 'env, cidr'], ['tfvars', 'per environment'], ['output', 'vpc_id'], ['Secrets', 'sensitive = true']],
      say: 'Variables make the same code work for different environments. Declare them with types and defaults, then set values in a tfvars file per environment or with command line flags. Outputs expose useful values after apply, like a VPC ID or a load balancer URL, for people or other Terraform code to use. Mark secret values as sensitive so they are hidden in output.',
      key: '<b>variable</b> = input, <b>output</b> = result. One codebase + <code>prod.tfvars</code>, <code>dev.tfvars</code>.',
      cmd: '$ terraform apply -var-file=prod.tfvars\nOutputs:\nvpc_id = "vpc-0a1b2c3d"',
      svg: () =>
        hcl(20, 40, 320, ['variable "env" {', '  type    = string', '  default = "dev"', '}', '', 'output "vpc_id" {', '  value = aws_vpc.main.id', '}'], [0, 5], 0.1) +
        node(400, 50, 140, 56, 'dev.tfvars', 'env = "dev"', 0.9) + node(560, 50, 140, 56, 'prod.tfvars', 'env = "prod"', 1.1, 'var(--cz)') +
        wire('M630 106 L560 170', 1.4) + node(410, 170, 240, 60, 'same code', '', 1.6, 'var(--cz)') + wire('M530 230 L530 280', 1.9) + node(410, 280, 240, 56, 'vpc_id = vpc-0a1b2c3d', 'output', 2.1),
    },
  ],
};
