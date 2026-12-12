// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const folder = (x, y, t, s, del, hot) =>
  `<g class="pop" ${d(del)}><path d="M${x} ${y + 10} L${x + 50} ${y + 10} L${x + 60} ${y} L${x + 170} ${y} L${x + 170} ${y + 70} L${x} ${y + 70} Z" fill="${hot ? 'var(--cz)' : 'var(--card)'}" stroke="var(--c)" stroke-width="2"/><text class="h" x="${x + 85}" y="${y + 40}" text-anchor="middle">${t}</text><text class="s" x="${x + 85}" y="${y + 58}" text-anchor="middle">${s}</text></g>`;

export const tfModules: Lesson = {
  id: 'tf-modules', t: 'Writing Reusable Modules', min: 10, lvl: 'Intermediate',
  will: ['Know what a module is', 'Lay out a module with inputs and outputs', 'Call a module with different values', 'Pin module versions', 'Structure environments', 'Use public registry modules wisely'],
  scenes: [
    {
      tag: 'SETUP', n: 'Modules', t: 'A module is a folder of Terraform you can reuse',
      stats: [['Root module', 'where you run TF'], ['Child modules', 'called from root'], ['Copies of VPC code', '3 → 1'], ['Like', 'a function']],
      say: 'Every folder of Terraform files is a module. The folder where you run terraform is the root module. When your dev, staging and prod networks are all copies of the same two hundred lines, turn those lines into a child module and call it three times with different inputs. A module is to Terraform what a function is to code.',
      key: 'A <b>module</b> = reusable folder of Terraform. Think <b>function</b>: inputs in, outputs out.',
      cmd: '$ tree modules/\nmodules/\n└── network/\n    ├── main.tf\n    ├── variables.tf\n    └── outputs.tf',
      svg: () =>
        zone(20, 40, 330, 300, 'COPY-PASTE', 0.1) + ['dev/vpc.tf · 200 lines', 'staging/vpc.tf · 200 lines', 'prod/vpc.tf · 200 lines'].map((t, i) => node(40, 80 + i * 80, 290, 56, t, 'almost identical', 0.3 + i * 0.15, 'var(--card)', 'var(--line)')).join('') +
        zone(370, 40, 330, 300, 'MODULE', 0.9) + folder(450, 80, 'modules/network', 'written once', 1.1, true) +
        ['dev', 'staging', 'prod'].map((e, i) => wire(`M535 150 L${430 + i * 105} 230`, 1.4) + node(390 + i * 105, 230, 90, 56, e, 'calls it', 1.6 + i * 0.1)).join(''),
    },
    {
      tag: 'LAYOUT', n: 'Inputs/outputs', t: 'Variables in, outputs out',
      stats: [['variables.tf', 'the inputs'], ['main.tf', 'the resources'], ['outputs.tf', 'the results'], ['README', 'how to use it']],
      say: 'A good module has a clear interface. Variables dot tf declares the inputs, with types, descriptions, sensible defaults and validation. Main dot tf creates the resources using those variables. Outputs dot tf exposes what callers need, like the VPC ID and subnet IDs. Callers should never need to read the inside to use it.',
      key: 'Design the <b>interface</b>: typed, validated inputs and the outputs callers need. Hide the rest.',
      cmd: 'variable "cidr" {\n  type        = string\n  description = "VPC CIDR block"\n  validation {\n    condition     = can(cidrnetmask(var.cidr))\n    error_message = "Must be a valid CIDR."\n  }\n}',
      svg: () =>
        node(30, 150, 160, 80, 'inputs', 'cidr · azs · name', 0.1, 'var(--cz)') + wire('M190 190 L260 190', 0.5) +
        `<g class="pop" ${d(0.7)}><rect x="260" y="80" width="200" height="220" rx="14" fill="var(--card)" stroke="var(--c)" stroke-width="2.5"/><text class="h" x="360" y="110" text-anchor="middle">modules/network</text></g>` +
        ['aws_vpc', 'aws_subnet × 4', 'aws_route_table', 'aws_nat_gateway'].map((t, i) => node(280, 125 + i * 42, 160, 34, t, '', 0.9 + i * 0.12, 'var(--zone)', 'var(--line)')).join('') +
        wire('M460 190 L530 190', 1.6) + node(530, 150, 170, 80, 'outputs', 'vpc_id · subnet_ids', 1.8, 'var(--cz)'),
    },
    {
      tag: 'CALL', n: 'Calling', t: 'Call the module with different values',
      stats: [['dev', '10.10.0.0/16 · 2 AZ'], ['prod', '10.0.0.0/16 · 3 AZ'], ['Reference', 'module.network.vpc_id'], ['Code', 'shared']],
      say: 'In each environment\'s root module, a module block points at the source folder and passes values for the inputs. Dev might use a small range and two zones, production a bigger one and three zones. Other resources use the module\'s outputs, like module dot network dot vpc id. One change to the module improves every environment that uses it.',
      key: '<code>module "network" { source = "../modules/network" … }</code>, then use <code>module.network.vpc_id</code>.',
      cmd: 'module "network" {\n  source = "../../modules/network"\n  name   = "prod"\n  cidr   = "10.0.0.0/16"\n  azs    = ["ap-south-1a", "ap-south-1b", "ap-south-1c"]\n}',
      svg: () =>
        folder(275, 30, 'modules/network', '', 0.1, true) +
        [['envs/dev', 'cidr 10.10.0.0/16', '2 AZs'], ['envs/prod', 'cidr 10.0.0.0/16', '3 AZs']].map(([t, a, b], i) => wire(`M360 100 L${190 + i * 340} 160`, 0.5 + i * 0.2) + zone(40 + i * 340, 160, 300, 180, t, 0.7 + i * 0.2) + term(60 + i * 340, 200, 260, ['module "network" {', '  cidr = …' + a.slice(-12), '  azs  = ' + b, '}'], 0.9 + i * 0.2)).join(''),
    },
    {
      tag: 'VERSIONS', n: 'Pin versions', t: 'Pin module versions like any dependency',
      stats: [['Git tag', '?ref=v1.4.0'], ['Registry', 'version = "~> 5.0"'], ['dev', 'v1.5.0'], ['prod', 'v1.4.0']],
      say: 'When a module lives in its own repository or the registry, always pin a version. A git source can point at a tag with ref equals v one point four point zero; a registry module takes a version constraint. Then you can roll a new module version out to dev first, check the plan, and promote it to production later, instead of every environment changing at once.',
      key: 'Pin modules (<code>?ref=v1.4.0</code> or <code>version</code>) and <b>promote versions env by env</b>.',
      cmd: 'module "network" {\n  source = "git::https://github.com/team/tf-modules.git//network?ref=v1.4.0"\n}\nmodule "eks" {\n  source  = "terraform-aws-modules/eks/aws"\n  version = "~> 20.0"\n}',
      svg: () =>
        ['v1.3.0', 'v1.4.0', 'v1.5.0'].map((v, i) => `<g class="pop" ${d(0.2 + i * 0.25)}><circle cx="${160 + i * 200}" cy="110" r="30" fill="${i === 2 ? 'var(--c)' : 'var(--card)'}" stroke="var(--c)" stroke-width="3"/><text x="${160 + i * 200}" y="115" text-anchor="middle" style="font-weight:700;font-size:12.5px;fill:${i === 2 ? '#fff' : 'var(--ink)'}">${v}</text></g>` + (i ? `<line class="pop" ${d(0.1 + i * 0.25)} x1="${190 + (i - 1) * 200}" y1="110" x2="${130 + i * 200}" y2="110" stroke="var(--c)" stroke-width="3"/>` : '')).join('') +
        node(460, 220, 200, 60, 'envs/dev', 'uses v1.5.0', 1.2, 'var(--cz)') + wire('M560 140 L560 220', 1.4) + node(260, 220, 200, 60, 'envs/prod', 'still on v1.4.0', 1.5) + wire('M360 140 L360 220', 1.6) +
        txt(360, 330, 'test v1.5.0 in dev, then bump prod', 's', 2),
    },
    {
      tag: 'STRUCTURE', n: 'Repo layout', t: 'A layout that scales',
      stats: [['modules/', 'reusable parts'], ['envs/', 'one root per env'], ['State', 'one per env + layer'], ['Blast radius', 'small']],
      say: 'A common layout has a modules folder for reusable building blocks and an envs folder with a small root module per environment, and often per layer, like network, cluster and data. Each root has its own state file. Splitting state this way keeps plans fast and limits the blast radius: a mistake in the app layer cannot touch the network.',
      key: '<code>modules/</code> for reuse, <code>envs/&lt;env&gt;/&lt;layer&gt;/</code> roots with <b>separate state</b> to keep the blast radius small.',
      cmd: 'infra/\n├── modules/{network,eks,rds}\n└── envs/\n    ├── dev/{network,eks}\n    └── prod/{network,eks,rds}',
      svg: () =>
        folder(40, 40, 'modules/', 'network · eks · rds', 0.1, true) +
        folder(280, 40, 'envs/dev/', '', 0.4) + folder(510, 40, 'envs/prod/', '', 0.6) +
        ['network', 'eks'].map((l, i) => node(290, 140 + i * 80, 150, 56, l, 'own state', 0.8 + i * 0.15)).join('') +
        ['network', 'eks', 'rds'].map((l, i) => node(520, 140 + i * 70, 150, 54, l, 'own state', 1.1 + i * 0.15, 'var(--cz)')).join('') +
        txt(130, 200, 'reused by all', 's', 0.5),
    },
    {
      tag: 'REGISTRY', n: 'Public modules', t: 'Use registry modules, but read them first',
      stats: [['Popular', 'terraform-aws-modules'], ['VPC module', '~100M downloads'], ['Check', 'inputs, maintainers'], ['Pin', 'always']],
      say: 'The public Terraform Registry has excellent community modules, like terraform aws modules for VPC, EKS and RDS, which encode years of best practice. Use them to move fast, but read the inputs and defaults, check it is actively maintained, pin the version and read the changelog before upgrading. Wrap it in your own thin module if you want to enforce company defaults.',
      key: 'Community modules save weeks. <b>Read the defaults, pin the version, read changelogs</b> before upgrading.',
      cmd: 'module "vpc" {\n  source  = "terraform-aws-modules/vpc/aws"\n  version = "5.16.0"\n  cidr    = "10.0.0.0/16"\n  azs     = ["ap-south-1a", "ap-south-1b"]\n  enable_nat_gateway = true\n}',
      svg: () =>
        node(250, 30, 220, 60, 'registry.terraform.io', '', 0.1, 'var(--cz)') +
        [['vpc', 'subnets, NAT, routes'], ['eks', 'cluster + node groups'], ['rds', 'database + params'], ['s3-bucket', 'secure defaults']].map(([t, s], i) => wire(`M360 90 L${110 + i * 165} 160`, 0.4 + i * 0.1) + node(30 + i * 165, 160, 155, 60, t, s, 0.6 + i * 0.15)).join('') +
        `<g class="pop" ${d(1.4)}><rect x="40" y="270" width="640" height="46" rx="23" fill="var(--c)"/><text x="360" y="299" text-anchor="middle" style="fill:#fff;font-weight:600">read the inputs · pin the version · read the changelog</text></g>`,
    },
  ],
};
