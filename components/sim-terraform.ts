// A pretend Terraform project with real-feeling state, workspaces, backends, locks, drift and import.
export type Res = { out: string; err?: boolean; why: string };
type Obj = { type: string; attrs: Record<string, string> };
type Want = { addr: string; type: string; name: string; attrs: Record<string, string> };
type Act = { kind: 'create' | 'update' | 'replace' | 'destroy' | 'import'; addr: string; type: string; name: string; from?: Record<string, string>; to?: Record<string, string>; id?: string };

const VERSIONS = `terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.80" }
  }
}

provider "aws" {
  region = "ap-south-1"
}
`;
const VARIABLES = `variable "instance_count" {
  description = "Number of web servers"
  type = number
  default = 2
}

variable "project" {
    type    = string
  default = "shop"
}
`;
const MAIN = `locals {
  sizes = { default = "t3.micro", dev = "t3.micro", prod = "t3.medium" }
  tags  = { Project = var.project, Env = terraform.workspace, ManagedBy = "terraform" }
}

resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
  tags       = local.tags
}

resource "aws_subnet" "public" {
  for_each          = { a = "10.0.1.0/24", b = "10.0.2.0/24" }
  vpc_id            = aws_vpc.main.id
  cidr_block        = each.value
  availability_zone = "ap-south-1\${each.key}"
}

resource "aws_security_group" "web" {
  name   = "web-sg"
  vpc_id = aws_vpc.main.id
}

resource "aws_instance" "web" {
  count                  = var.instance_count
  ami                    = data.aws_ami.al2023.id
  instance_type          = local.sizes[terraform.workspace]
  subnet_id              = aws_subnet.public["a"].id
  vpc_security_group_ids = [aws_security_group.web.id]
  tags                   = merge(local.tags, { Name = "web-\${count.index}" })
}

resource "aws_s3_bucket" "logs" {
  bucket = "sourabh-\${var.project}-logs-\${terraform.workspace}"
}

data "aws_ami" "al2023" {
  most_recent = true
  owners      = ["amazon"]
  filter {
    name   = "name"
    values = ["al2023-ami-*-x86_64"]
  }
}
`;
const OUTPUTS = `output "vpc_id" {
  value = aws_vpc.main.id
}

output "web_ids" {
  value = aws_instance.web[*].id
}
`;
const BACKEND = `terraform {
  backend "s3" {
    bucket       = "sourabh-tf-state"
    key          = "shop/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
`;
const IMPORT = `# i-0legacy5a1b2c3d4 was created by hand in the console months ago.
import {
  to = aws_instance.legacy
  id = "i-0legacy5a1b2c3d4"
}
`;
const GENERATED = `# __generated__ by Terraform. Review it before you commit it.
resource "aws_instance" "legacy" {
  ami           = "ami-0f58b397bc5c1f2e8"
  instance_type = "t3.small"
  subnet_id     = "subnet-0old1a2b"
  tags = {
    Name = "legacy-reports"
  }
}
`;
const PROD = `instance_count = 3\n`;
const DEV = `instance_count = 1\n`;

const tokens = (c: string) => (c.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => x.replace(/^(["'])(.*)\1$/, '$2'));
let seq = 0;
const hex = (n: number) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
const newId = (type: string, attrs: Record<string, string>) => type === 'aws_vpc' ? 'vpc-0' + hex(9) : type === 'aws_subnet' ? 'subnet-0' + hex(9) : type === 'aws_security_group' ? 'sg-0' + hex(9) : type === 'aws_instance' ? 'i-0' + hex(9) : type === 'aws_s3_bucket' ? attrs.bucket : 'id-' + (++seq);
const resName = (addr: string) => addr.split('.')[1].replace(/\[.*$/, '');

export function makeTerraform() {
  const files: Record<string, string> = {
    'versions.tf': VERSIONS, 'variables.tf': VARIABLES, 'main.tf': MAIN, 'outputs.tf': OUTPUTS,
    'backend.tf.example': BACKEND, 'import.tf.example': IMPORT, 'dev.tfvars': DEV, 'prod.tfvars': PROD,
    'console-change.sh': '#!/bin/bash\n# Simulates a teammate changing web-0 to t3.large in the AWS console.\n',
    'crashed-apply.sh': '#!/bin/bash\n# Simulates a Jenkins apply that crashed halfway and left the state locked.\n',
    '.gitignore': '.terraform/\n*.tfstate\n*.tfstate.*\ntfplan\n',
  };
  const cloud: Record<string, Obj> = { 'i-0legacy5a1b2c3d4': { type: 'aws_instance', attrs: { instance_type: 't3.small', Name: 'legacy-reports' } } };
  const states: Record<string, Record<string, { id: string; attrs: Record<string, string> }>> = { default: {} };
  let ws = 'default';
  let inited = false; let backendInited: 'local' | 's3' = 'local';
  let lock: { id: string; who: string } | null = null;
  let serial = 0; let saved: { serial: number; ws: string; vars: Record<string, string>; target?: string; replace?: string; destroy?: boolean } | null = null;
  let fmtDone = false;

  const st = () => (states[ws] = states[ws] || {});
  const backendWanted = () => ('backend.tf' in files ? 's3' : 'local');
  const sizes: Record<string, string> = { default: 't3.micro', dev: 't3.micro', prod: 't3.medium' };

  const varsFrom = (t: string[]) => {
    const v: Record<string, string> = {}; const dm = files['variables.tf']?.match(/instance_count"[\s\S]*?default\s*=\s*(\d+)/); v.instance_count = dm ? dm[1] : '2';
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      const vf = x.startsWith('-var-file=') ? x.slice(10) : x === '-var-file' ? t[++i] : '';
      if (vf) { if (!files[vf]) return { error: `Error: Failed to read variables file\n\nGiven variables file ${vf} does not exist.` }; const m = files[vf].match(/instance_count\s*=\s*(\d+)/); if (m) v.instance_count = m[1]; }
      const vv = x.startsWith('-var=') ? x.slice(5) : x === '-var' ? t[++i] : '';
      if (vv) { const m = vv.match(/^(\w+)=(.*)$/); if (!m) return { error: 'Error: Invalid -var option' }; if (m[1] !== 'instance_count' && m[1] !== 'project') return { error: `Error: Value for undeclared variable\n\nA variable named "${m[1]}" was assigned on the command line, but the root module does not declare a variable of that name.` }; v[m[1]] = m[2]; }
    }
    return { v };
  };

  const desired = (v: Record<string, string>): Want[] => {
    const type = sizes[ws] || 't3.micro'; const n = Math.max(0, parseInt(v.instance_count || '2', 10) || 0);
    const W: Want[] = [
      { addr: 'aws_vpc.main', type: 'aws_vpc', name: 'main', attrs: { cidr_block: '10.0.0.0/16' } },
      { addr: 'aws_subnet.public["a"]', type: 'aws_subnet', name: 'public', attrs: { cidr_block: '10.0.1.0/24', availability_zone: 'ap-south-1a' } },
      { addr: 'aws_subnet.public["b"]', type: 'aws_subnet', name: 'public', attrs: { cidr_block: '10.0.2.0/24', availability_zone: 'ap-south-1b' } },
      { addr: 'aws_security_group.web', type: 'aws_security_group', name: 'web', attrs: { name: 'web-sg' } },
      ...Array.from({ length: n }, (_, i) => ({ addr: `aws_instance.web[${i}]`, type: 'aws_instance', name: 'web', attrs: { instance_type: type, Name: `web-${i}` } })),
      { addr: 'aws_s3_bucket.logs', type: 'aws_s3_bucket', name: 'logs', attrs: { bucket: `sourabh-${v.project || 'shop'}-logs-${ws}` } },
    ];
    if (files['generated.tf'] && ws === 'default') W.push({ addr: 'aws_instance.legacy', type: 'aws_instance', name: 'legacy', attrs: { instance_type: 't3.small', Name: 'legacy-reports' } });
    return W;
  };

  const compute = (v: Record<string, string>, o: { target?: string; replace?: string; destroy?: boolean; refreshOnly?: boolean }) => {
    const S = st(); const acts: Act[] = []; const drift: string[] = [];
    for (const [addr, r] of Object.entries(S)) { const c = cloud[r.id]; if (!c) { drift.push(`  # ${addr} has been deleted\n  - resource "${addr.split('.')[0]}" "${resName(addr)}" {\n      - id = "${r.id}" -> null\n    }`); continue; } for (const k of Object.keys(c.attrs)) if (c.attrs[k] !== r.attrs[k]) drift.push(`  # ${addr} has changed\n  ~ resource "${addr.split('.')[0]}" "${resName(addr)}" {\n        id            = "${r.id}"\n      ~ ${k} = "${r.attrs[k]}" -> "${c.attrs[k]}"\n    }`); }
    if (o.refreshOnly) return { acts, drift };
    const W = o.destroy ? [] : desired(v); const wantA = new Set(W.map((w) => w.addr));
    const imports = files['import.tf'] && ws === 'default' && !o.destroy && !S['aws_instance.legacy'] ? ['aws_instance.legacy'] : [];
    for (const w of W) {
      const cur = S[w.addr];
      if (!cur) { if (imports.includes(w.addr)) acts.push({ kind: 'import', addr: w.addr, type: w.type, name: w.name, to: w.attrs, id: 'i-0legacy5a1b2c3d4' }); else acts.push({ kind: 'create', addr: w.addr, type: w.type, name: w.name, to: w.attrs }); continue; }
      const real = cloud[cur.id]; if (!real) { acts.push({ kind: 'create', addr: w.addr, type: w.type, name: w.name, to: w.attrs }); continue; }
      if (o.replace === w.addr) { acts.push({ kind: 'replace', addr: w.addr, type: w.type, name: w.name, from: real.attrs, to: w.attrs, id: cur.id }); continue; }
      const diff = Object.keys(w.attrs).filter((k) => real.attrs[k] !== w.attrs[k]);
      if (diff.length) acts.push({ kind: 'update', addr: w.addr, type: w.type, name: w.name, from: real.attrs, to: w.attrs, id: cur.id });
    }
    for (const [addr, r] of Object.entries(S)) if (!wantA.has(addr) && cloud[r.id]) acts.push({ kind: 'destroy', addr, type: addr.split('.')[0], name: resName(addr), from: cloud[r.id].attrs, id: r.id });
    const tgt = o.target; const filt = tgt ? acts.filter((a) => a.addr === tgt || a.addr.startsWith(tgt + '[') || (tgt.startsWith('aws_instance.web') && false)) : acts;
    return { acts: filt, drift };
  };

  const render = (acts: Act[], drift: string[], o: { refreshOnly?: boolean; target?: string }) => {
    const L: string[] = [];
    if (drift.length) L.push('Note: Objects have changed outside of Terraform\n\nTerraform detected the following changes made outside of Terraform since the\nlast "terraform apply":\n', ...drift, '');
    if (o.refreshOnly) { L.push(drift.length ? 'This is a refresh-only plan, so Terraform will not take any actions to undo\nthese. If you were expecting these changes then you can apply this plan to\nrecord the updated values in the Terraform state without changing any remote\nobjects.' : 'No changes. Your infrastructure still matches the configuration.'); return L.join('\n'); }
    if (!acts.length) { L.push('No changes. Your infrastructure matches the configuration.\n\nTerraform has compared your real infrastructure against your configuration\nand found no differences, so no changes are needed.'); return L.join('\n'); }
    L.push('Terraform will perform the following actions:\n');
    for (const a of acts) {
      const head = `resource "${a.type}" "${a.name}"`;
      if (a.kind === 'create') L.push(`  # ${a.addr} will be created\n  + ${head} {\n${Object.entries(a.to!).map(([k, v]) => `      + ${k.padEnd(17)} = "${v}"`).join('\n')}\n      + id            = (known after apply)\n    }`);
      if (a.kind === 'update') L.push(`  # ${a.addr} will be updated in-place\n  ~ ${head} {\n        id            = "${a.id}"\n${Object.keys(a.to!).filter((k) => a.from![k] !== a.to![k]).map((k) => `      ~ ${k.padEnd(17)} = "${a.from![k]}" -> "${a.to![k]}"`).join('\n')}\n    }`);
      if (a.kind === 'replace') L.push(`  # ${a.addr} will be replaced, as requested\n-/+ ${head} {\n      ~ id            = "${a.id}" -> (known after apply)\n    }`);
      if (a.kind === 'destroy') L.push(`  # ${a.addr} will be destroyed\n  # (because ${a.addr.includes('[') ? 'index ' + a.addr.match(/\[(.*)\]/)![1] + ' is out of range for count' : 'it is not in configuration'})\n  - ${head} {\n      - id            = "${a.id}" -> null\n    }`);
      if (a.kind === 'import') L.push(`  # ${a.addr} will be imported\n    ${head} {\n        id            = "${a.id}"\n        instance_type = "t3.small"\n    }`);
    }
    const c = (k: Act['kind']) => acts.filter((a) => a.kind === k).length;
    const imp = c('import');
    L.push('', `Plan: ${imp ? imp + ' to import, ' : ''}${c('create') + c('replace')} to add, ${c('update')} to change, ${c('destroy') + c('replace')} to destroy.`);
    if (o.target) L.push('', '╷\n│ Warning: Resource targeting is in effect\n│\n│ You are creating a plan with the -target option, which means that the result\n│ of this plan may not represent all of the changes requested by the current\n│ configuration.\n╵');
    return L.join('\n');
  };

  const applyActs = (acts: Act[], drift: boolean, refreshOnly: boolean) => {
    const S = st(); const out: string[] = []; let add = 0, ch = 0, des = 0, imp = 0;
    // refresh state from cloud
    for (const [addr, r] of Object.entries(S)) { const c = cloud[r.id]; if (!c) { delete S[addr]; continue; } r.attrs = { ...c.attrs }; }
    if (refreshOnly) { serial++; return `\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.${drift ? '' : ''}`; }
    for (const a of acts) {
      if (a.kind === 'import') { S[a.addr] = { id: a.id!, attrs: { ...cloud[a.id!].attrs } }; out.push(`${a.addr}: Importing... [id=${a.id}]`, `${a.addr}: Import complete [id=${a.id}]`); imp++; }
      if (a.kind === 'create') { const id = newId(a.type, a.to!); cloud[id] = { type: a.type, attrs: { ...a.to! } }; S[a.addr] = { id, attrs: { ...a.to! } }; out.push(`${a.addr}: Creating...`, `${a.addr}: Creation complete after ${a.type === 'aws_instance' ? '13s' : '2s'} [id=${id}]`); add++; }
      if (a.kind === 'update') { cloud[a.id!].attrs = { ...cloud[a.id!].attrs, ...a.to! }; S[a.addr].attrs = { ...cloud[a.id!].attrs }; out.push(`${a.addr}: Modifying... [id=${a.id}]`, `${a.addr}: Modifications complete after 31s [id=${a.id}]`); ch++; }
      if (a.kind === 'replace') { delete cloud[a.id!]; const id = newId(a.type, a.to!); cloud[id] = { type: a.type, attrs: { ...a.to! } }; S[a.addr] = { id, attrs: { ...a.to! } }; out.push(`${a.addr}: Destroying... [id=${a.id}]`, `${a.addr}: Destruction complete after 41s`, `${a.addr}: Creating...`, `${a.addr}: Creation complete after 13s [id=${id}]`); add++; des++; }
      if (a.kind === 'destroy') { delete cloud[a.id!]; delete S[a.addr]; out.push(`${a.addr}: Destroying... [id=${a.id}]`, `${a.addr}: Destruction complete after 2s`); des++; }
    }
    serial++;
    const outs = S['aws_vpc.main'] ? `\n\nOutputs:\n\nvpc_id = "${S['aws_vpc.main'].id}"\nweb_ids = [\n${Object.keys(S).filter((k) => k.startsWith('aws_instance.web[')).sort().map((k) => `  "${S[k].id}",`).join('\n')}\n]` : '';
    return `${out.join('\n')}\n\nApply complete! Resources: ${imp ? imp + ' imported, ' : ''}${add} added, ${ch} changed, ${des} destroyed.${outs}`;
  };

  const preflight = (): Res | null => {
    if (!inited) return { out: '╷\n│ Error: Inconsistent dependency lock file\n│\n│ The following dependency selections recorded in the lock file are\n│ inconsistent with the current configuration:\n│   - provider registry.terraform.io/hashicorp/aws: required by this configuration but no version is selected\n│\n│ To make the initial dependency selections that will initialize the\n│ dependency lock file, run:\n│   terraform init\n╵', err: true, why: 'Nothing is initialised yet. terraform init downloads the AWS provider and writes .terraform.lock.hcl.' };
    if (backendWanted() !== backendInited) return { out: '╷\n│ Error: Backend initialization required, please run "terraform init"\n│\n│ Reason: Initial configuration of the requested backend "s3"\n╵', err: true, why: 'backend.tf changed where state lives. Run terraform init again; with existing local state, use terraform init -migrate-state to copy it into S3.' };
    if (lock) return { out: `╷\n│ Error: Error acquiring the state lock\n│\n│ Error message: operation error S3: PutObject, https response error\n│ StatusCode: 412, api error PreconditionFailed: At least one of the\n│ pre-conditions you specified did not hold\n│ Lock Info:\n│   ID:        ${lock.id}\n│   Path:      sourabh-tf-state/shop/terraform.tfstate\n│   Operation: OperationTypeApply\n│   Who:       ${lock.who}\n│   Version:   1.10.5\n│   Created:   2026-12-17 22:41:07 UTC\n│\n│ Terraform acquires a state lock to protect the state from being written\n│ by multiple users at the same time. Please resolve the issue above and try\n│ again. For most commands, you can disable locking with the "-lock=false"\n│ flag, but this is not recommended.\n╵`, err: true, why: `Someone else's run holds the lock (${lock.who}). First check it is really dead: is that Jenkins job still running? Only then: terraform force-unlock ${lock.id}. Never use -lock=false to get around it.` };
    return null;
  };

  const opts = (t: string[]) => {
    const o: { target?: string; replace?: string; destroy?: boolean; refreshOnly?: boolean; out?: string; auto?: boolean; gen?: string; planFile?: string } = {};
    for (let i = 0; i < t.length; i++) { const x = t[i];
      if (x.startsWith('-target=')) o.target = x.slice(8); else if (x === '-target') o.target = t[++i];
      else if (x.startsWith('-replace=')) o.replace = x.slice(9); else if (x === '-replace') o.replace = t[++i];
      else if (x === '-destroy') o.destroy = true; else if (x === '-refresh-only') o.refreshOnly = true;
      else if (x.startsWith('-out=')) o.out = x.slice(5); else if (x === '-out') o.out = t[++i];
      else if (x === '-auto-approve' || x === '--auto-approve') o.auto = true;
      else if (x.startsWith('-generate-config-out=')) o.gen = x.slice(21);
      else if (!x.startsWith('-') && i > 0 && files[x] === undefined && /plan$|\.tfplan$/.test(x)) o.planFile = x;
    }
    const norm = (x: string) => x.replace(/^['"]|['"]$/g, '').replace(/'/g, '"');
    if (o.target) o.target = norm(o.target);
    if (o.replace) o.replace = norm(o.replace);
    return o;
  };
  const known = (addr: string) => desired({ instance_count: '9' }).some((w) => w.addr === addr || addr === w.addr.replace(/\[.*$/, '')) || addr in st();

  const plan = (t: string[]): Res => {
    const pf = preflight(); if (pf) return pf;
    const vr = varsFrom(t); if ('error' in vr) return { out: vr.error!, err: true, why: 'Check the file name or variable name: ls shows the tfvars files; variables.tf lists the variables.' };
    const o = opts(t);
    if (files['import.tf'] && ws === 'default' && !files['generated.tf'] && !st()['aws_instance.legacy']) {
      if (o.gen) { files[o.gen] = GENERATED; return { out: `aws_instance.legacy: Preparing import... [id=i-0legacy5a1b2c3d4]\naws_instance.legacy: Refreshing state... [id=i-0legacy5a1b2c3d4]\n\nTerraform will perform the following actions:\n\n  # aws_instance.legacy will be imported\n  # (config will be generated)\n    resource "aws_instance" "legacy" {\n        id            = "i-0legacy5a1b2c3d4"\n        instance_type = "t3.small"\n    }\n\nPlan: 1 to import, 0 to add, 0 to change, 0 to destroy.\n╷\n│ Warning: Config generation is experimental\n│\n│ Generating configuration during import is currently experimental, and the\n│ generated configuration format may change in future versions.\n╵\n\nTerraform has generated configuration and written it to ${o.gen}. Please review\nthe configuration and edit it as necessary before adding it to version control.`, why: `Terraform read the real instance and wrote matching code to ${o.gen}. Review it (cat ${o.gen}), then plan and apply to finish the import. Nothing in AWS changes.` }; }
      return { out: '╷\n│ Error: Configuration for import target does not exist\n│\n│   on import.tf line 2:\n│    2: import {\n│\n│ The configuration for the given import target aws_instance.legacy does not\n│ exist. If you wish to automatically generate config for this resource, use\n│ the -generate-config-out option within terraform plan. Otherwise, make sure\n│ the target resource exists within your configuration.\n╵', err: true, why: 'An import block needs a matching resource block. Let Terraform draft it: terraform plan -generate-config-out=generated.tf' };
    }
    if (o.target && !known(o.target)) return { out: `╷\n│ Error: Invalid target address\n│\n│ No resource "${o.target}" in the configuration or state.\n╵`, err: true, why: 'terraform state list shows real addresses. Quote addresses with brackets: -target=\'aws_subnet.public["a"]\'' };
    if (o.replace && !st()[o.replace]) return { out: `╷\n│ Error: Invalid replace address\n│\n│ ${o.replace} is not in the state, so it cannot be replaced.\n╵`, err: true, why: 'Only resources that already exist can be replaced. terraform state list shows them.' };
    const { acts, drift } = compute(vr.v, o); const out = render(acts, drift, o);
    let saveNote = '';
    if (o.out) { saved = { serial, ws, vars: vr.v, target: o.target, replace: o.replace, destroy: o.destroy }; files[o.out] = '(binary plan file)'; saveNote = `\n\n─────────────────────────────────────────────────────────────────────────────\n\nSaved the plan to: ${o.out}\n\nTo perform exactly these actions, run the following command to apply:\n    terraform apply "${o.out}"`; }
    else if (acts.length) saveNote = '\n\n─────────────────────────────────────────────────────────────────────────────\n\nNote: You didn\'t use the -out option to save this plan, so Terraform can\'t\nguarantee to take exactly these actions if you run "terraform apply" now.';
    const kinds = new Set(acts.map((a) => a.kind));
    let why = '';
    if (o.refreshOnly) why = drift.length ? 'refresh-only shows what changed outside Terraform without proposing any fixes. terraform apply -refresh-only would record the console change in state; a normal plan would change it back to what the code says. Decide which is right.' : 'No drift: AWS matches the state.';
    else if (!acts.length) why = drift.length ? 'Someone changed things outside Terraform, but the code already agrees with reality.' : 'Code, state and AWS all agree: nothing to do. Running plan twice and getting "No changes" is what idempotent looks like.';
    else if (drift.length && kinds.has('update')) why = 'Drift: someone changed web-0 in the console. A normal apply puts it back to what the code says (t3.micro). If the change was intended, update the code instead. -refresh-only shows the drift without fixing it.';
    else if (acts.some((x) => x.kind === 'create' && x.type === 'aws_s3_bucket' && Object.values(cloud).some((c) => c.attrs.bucket === x.to!.bucket))) why = 'Terraform no longer knows about the logs bucket (state rm), so it plans to create it again. That apply would fail: BucketAlreadyOwnedByYou. To bring it back, import it instead: an import block with id = the bucket name.';
    else if (kinds.has('import')) why = 'The plan imports the hand-made instance into state; nothing in AWS is created or changed. Apply to finish.';
    else if (o.replace) why = '-replace destroys and recreates one resource (the modern replacement for terraform taint). Everything else stays as it is.';
    else if (o.destroy) why = 'A destroy plan: everything in state for this workspace would be deleted. Read it very carefully before applying.';
    else if (o.target) why = '-target plans only that resource and skips everything else, so other changes stay pending. Use it to recover from problems, then run a full plan.';
    else if (kinds.has('destroy') && !kinds.has('create')) why = 'Lowering the count destroys the highest indexes. With count, removing an item from the middle of a list would shift indexes and replace servers: for_each with names avoids that.';
    else why = `+ create, ~ update, - destroy. Workspace "${ws}" builds ${vr.v.instance_count} × ${sizes[ws] || 't3.micro'}. ${o.out ? 'The saved plan can be applied exactly with terraform apply ' + o.out + '.' : 'Save it with -out=tfplan so what you review is exactly what gets applied.'}`;
    return { out, why: why };
  };

  const apply = (t: string[], isDestroy = false): Res => {
    const pf = preflight(); if (pf) return pf;
    const o = opts(t);
    const fileArg = t.find((x) => !x.startsWith('-') && x in files && files[x] === '(binary plan file)');
    if (fileArg) {
      if (!saved || saved.serial !== serial || saved.ws !== ws) return { out: '╷\n│ Error: Saved plan is stale\n│\n│ The given plan file can no longer be applied because the state was changed\n│ by another operation after the plan was created.\n╵', err: true, why: 'Something changed the state after that plan was made. Make a fresh plan, review it again, then apply it.' };
      const { acts, drift } = compute(saved.vars, { target: saved.target, replace: saved.replace, destroy: saved.destroy });
      const res = applyActs(acts, drift.length > 0, false); delete files[fileArg]; saved = null;
      return { out: res, why: 'Applying a saved plan runs exactly what was reviewed, with no new prompt. This is how pipelines should apply: plan -out on the pull request, apply the file after approval.' };
    }
    const vr = varsFrom(t); if ('error' in vr) return { out: vr.error!, err: true, why: 'Check the tfvars file or variable name.' };
    if (files['import.tf'] && ws === 'default' && !files['generated.tf'] && !st()['aws_instance.legacy']) return plan(t);
    if (o.replace && !st()[o.replace]) return { out: `╷\n│ Error: Invalid replace address\n│\n│ ${o.replace} is not in the state, so it cannot be replaced.\n╵`, err: true, why: 'terraform state list shows the addresses that exist.' };
    if (o.target && !known(o.target)) return { out: `╷\n│ Error: Invalid target address\n│\n│ No resource "${o.target}" in the configuration or state.\n╵`, err: true, why: 'terraform state list shows the real addresses.' };
    const { acts, drift } = compute(vr.v, { ...o, destroy: isDestroy || o.destroy });
    const shown = render(acts, drift, o);
    if (o.refreshOnly) { const r = applyActs([], drift.length > 0, true); return { out: shown + (drift.length ? '\n\nDo you want to update the Terraform state to reflect these detected changes?\n  Enter a value: yes\n' : '') + r, why: drift.length ? 'State now records t3.large for web-0. Nothing in AWS changed. If the console change should stay, also change the code; otherwise the next normal apply reverts it.' : 'No drift found.' }; }
    if (!acts.length) return isDestroy ? { out: 'No changes. No objects need to be destroyed.\n\nEither you have not created any objects yet or the existing objects were\nalready deleted outside of Terraform.\n\nDestroy complete! Resources: 0 destroyed.', why: `Nothing in workspace "${ws}" to destroy.` } : { out: shown + '\n\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.', why: 'Nothing to do: everything already matches.' };
    const prompt = o.auto ? '' : `\n\nDo you really want to ${isDestroy ? 'destroy all resources in workspace "' + ws + '"' : 'perform these actions'}?\n  Terraform will perform the actions described above.\n  Only 'yes' will be accepted to approve.\n\n  Enter a value: yes\n\n`;
    const res = applyActs(acts, drift.length > 0, false);
    let why = isDestroy ? `Everything in workspace "${ws}" is gone from AWS and from state. destroy is irreversible: double-check the workspace and directory first.` : 'apply showed the plan, asked for yes (typed for you here), made the changes and recorded every ID in state.';
    if (o.auto) why += ' -auto-approve skipped the yes prompt: only acceptable in a pipeline applying a plan that was already reviewed.';
    if (o.replace) why = `-replace rebuilt ${o.replace}: destroyed and created again, shown in the plan first. This replaces the old terraform taint command.` + (o.auto ? ' -auto-approve skipped the prompt.' : '');
    if (o.target) why += ' -target applied only that resource; run a full plan afterwards to see what is still pending.';
    if (backendInited === 's3') why += ' State was written to S3 with a lock held during the run.';
    return { out: (isDestroy ? shown.replace('Terraform will perform the following actions:', 'Terraform will perform the following actions:') : shown) + prompt + res, why };
  };

  const stateCmd = (t: string[]): Res => {
    const [sub, ...r] = t; const S = st();
    if (!inited) return preflight()!;
    if (sub === 'list') { const ks = Object.keys(S).sort(); return { out: ks.length ? ks.join('\n') : '', why: ks.length ? `Everything Terraform manages in workspace "${ws}". Addresses with [n] come from count, ["key"] from for_each.` : `State for workspace "${ws}" is empty: nothing applied here yet.` }; }
    if (sub === 'show') { const a = (r[0] || '').replace(/'/g, '"'); const x = S[a]; if (!x) return { out: `No instance found for the given address!\n\nThis command requires that the address references one specific instance.\nTo view the available instances, use "terraform state list".`, err: true, why: 'Copy the exact address from terraform state list. Quote addresses that contain [" "].' }; return { out: `# ${a}:\nresource "${a.split('.')[0]}" "${resName(a)}" {\n    id${' '.repeat(12)}= "${x.id}"\n${Object.entries(x.attrs).map(([k, v]) => `    ${k.padEnd(14)}= "${v}"`).join('\n')}\n}`, why: 'Attributes as recorded in state. Never edit the state file by hand; use state mv / rm or moved and import blocks.' }; }
    if (sub === 'rm') { const pf = preflight(); if (pf) return pf; const a = (r[0] || '').replace(/'/g, '"'); if (!S[a]) return { out: `Error: Invalid target address\n\nNo matching objects found. To view the available instances, use "terraform state list".`, err: true, why: '' }; delete S[a]; serial++; return { out: `Removed ${a}\nSuccessfully removed 1 resource instance(s).`, why: `Terraform forgot ${a}, but it still exists in AWS. Because the code still declares it, the next plan will try to CREATE another one. state rm is for handing a resource to other code (then delete its block here too).` }; }
    if (sub === 'mv') { const pf = preflight(); if (pf) return pf; const [from, to] = r.map((x) => x.replace(/'/g, '"')); if (!S[from]) return { out: `Error: Invalid source address\n\nCannot move ${from}: does not match anything in the current state.`, err: true, why: '' }; S[to] = S[from]; delete S[from]; serial++; return { out: `Move "${from}" to "${to}"\nSuccessfully moved 1 object(s).`, why: 'state mv renames an address without touching AWS. In code, a moved { from, to } block does the same and is reviewed in a pull request.' }; }
    if (sub === 'pull') return { out: JSON.stringify({ version: 4, terraform_version: '1.10.5', serial, lineage: 'b2e1c0de-5a1f-4d8a-9c0e-1f2a3b4c5d6e', resources: Object.keys(S).length }, null, 2), why: 'state pull prints the raw state JSON. It can contain secrets: never paste it anywhere public.' };
    return { out: 'Usage: terraform state <list|show|mv|rm|pull> [options]', err: true, why: '' };
  };

  const workspace = (t: string[]): Res => {
    const [sub, name] = t;
    if (sub === 'show') return { out: ws, why: 'The workspace every plan and apply will use right now.' };
    if (sub === 'list') return { out: Object.keys(states).sort((a, b) => (a === 'default' ? -1 : b === 'default' ? 1 : a.localeCompare(b))).map((w) => (w === ws ? '* ' : '  ') + w).join('\n'), why: '* marks the current workspace. Each has its own state file.' };
    if (sub === 'new') { if (!name) return { out: 'Expected a single argument: NAME.', err: true, why: '' }; if (states[name]) return { out: `Workspace "${name}" already exists`, err: true, why: `Switch with: terraform workspace select ${name}` }; states[name] = {}; ws = name; return { out: `Created and switched to workspace "${name}"!\n\nYou're now on a new, empty workspace. Workspaces isolate their state,\nso if you run "terraform plan" Terraform will not see any existing state\nfor this configuration.`, why: `A fresh, empty state for ${name}. The code picks sizes with terraform.workspace, so ${name} gets ${sizes[name] || 't3.micro'}.` }; }
    if (sub === 'select') { if (!states[name]) return { out: `╷\n│ Error: Workspace "${name}" doesn't exist.\n│\n│ You can create this workspace with the "new" subcommand\n│ or include the "-or-create" flag with the "select" subcommand.\n╵`, err: true, why: `Create it first: terraform workspace new ${name}` }; ws = name; return { out: `Switched to workspace "${name}".`, why: `Plans now use the ${name} state. Always check terraform workspace show before apply: applying to the wrong one is a classic incident.` }; }
    if (sub === 'delete') { if (name === ws) return { out: `Workspace "${name}" is your active workspace.\n\nYou cannot delete the currently active workspace. Please switch\nto another workspace and try again.`, err: true, why: '' }; if (!states[name]) return { out: `Workspace "${name}" doesn't exist.`, err: true, why: '' }; if (Object.keys(states[name]).length) return { out: `╷\n│ Error: Workspace is not empty\n│\n│ Workspace "${name}" is currently tracking the following resource instances:\n${Object.keys(states[name]).map((k) => '│   - ' + k).join('\n')}\n│\n│ Deleting this workspace would cause Terraform to lose track of any associated\n│ remote objects, which would then require you to delete them manually outside\n│ of Terraform. You should destroy these objects with Terraform before deleting\n│ the workspace.\n╵`, err: true, why: `Destroy its resources first (select it, terraform destroy), then delete it.` }; delete states[name]; return { out: `Deleted workspace "${name}"!`, why: '' }; }
    return { out: 'Usage: terraform workspace <list|show|new|select|delete> [NAME]', err: true, why: '' };
  };

  const terraform = (t: string[]): Res => {
    const [sub, ...r] = t;
    switch (sub) {
      case undefined: case 'help': case '-help': return HELP;
      case 'version': case '-version': case '--version': return { out: 'Terraform v1.10.5\non linux_amd64' + (inited ? '\n+ provider registry.terraform.io/hashicorp/aws v5.80.0' : ''), why: 'Pin it in versions.tf (required_version) so everyone and the pipeline use a compatible version.' };
      case 'init': {
        const want = backendWanted(); const hasState = Object.values(states).some((s) => Object.keys(s).length);
        if (inited && want !== backendInited && hasState && !r.includes('-migrate-state') && !r.includes('-reconfigure')) return { out: '╷\n│ Error: Backend configuration changed\n│\n│ A change in the backend configuration has been detected, which may require\n│ migrating existing state.\n│\n│ If you wish to attempt automatic migration of the state, use "terraform init\n│ -migrate-state".\n│ If you wish to store the current configuration with no changes to the\n│ state, use "terraform init -reconfigure".\n╵', err: true, why: 'Your existing state is still local. -migrate-state copies it into the S3 bucket. (-reconfigure would ignore it and start empty: wrong here.)' };
        const msg = want === 's3' ? (backendInited === 'local' && hasState ? 'Initializing the backend...\nDo you want to copy existing state to the new backend?\n  Pre-existing state was found while migrating the previous "local" backend to the\n  newly configured "s3" backend. No existing state was found in the newly\n  configured "s3" backend. Do you want to copy this state to the new "s3"\n  backend? Enter "yes" to copy and "no" to start with an empty state.\n\n  Enter a value: yes\n\nSuccessfully configured the backend "s3"! Terraform will automatically\nuse this backend unless the backend configuration changes.' : 'Initializing the backend...\n\nSuccessfully configured the backend "s3"! Terraform will automatically\nuse this backend unless the backend configuration changes.') : 'Initializing the backend...';
        const first = !inited; inited = true; backendInited = want;
        return { out: `${msg}\nInitializing provider plugins...\n- Finding hashicorp/aws versions matching "~> 5.80"...\n- ${first ? 'Installing' : 'Using previously-installed'} hashicorp/aws v5.80.0${first ? '...\n- Installed hashicorp/aws v5.80.0 (signed by HashiCorp)\nTerraform has created a lock file .terraform.lock.hcl to record the provider\nselections it made above. Include this file in your version control repository\nso that Terraform can guarantee to make the same selections by default when\nyou run "terraform init" in the future.' : ''}\n\nTerraform has been successfully initialized!`, why: want === 's3' ? (r.includes('-migrate-state') ? 'State now lives in s3://sourabh-tf-state, encrypted, with S3-native locking (use_lockfile). Delete the leftover local terraform.tfstate once you have checked the remote copy.' : 'Backend is S3 now. Every plan and apply takes a lock in the bucket, so two runs cannot collide.') : 'init downloaded the AWS provider into .terraform/ and wrote .terraform.lock.hcl. Commit the lock file; .terraform/ and *.tfstate stay out of Git (see .gitignore).' };
      }
      case 'fmt': { const check = r.includes('-check'); if (fmtDone) return { out: '', why: 'All files already use the standard style.' }; if (check) return { out: 'variables.tf', err: true, why: 'fmt -check lists badly formatted files and fails (exit code 3) without changing them. CI runs this on every pull request. Fix it with terraform fmt.' }; fmtDone = true; files['variables.tf'] = files['variables.tf'].replace('  type = number\n  default = 2', '  type        = number\n  default     = 2').replace('    type    = string', '  type    = string'); return { out: 'variables.tf', why: 'fmt rewrote variables.tf to the standard layout (aligned =, two-space indents) and printed its name. Run it before every commit.' }; }
      case 'validate': { if (!inited) return preflight()!; return { out: 'Success! The configuration is valid.', why: 'validate checks syntax, types and references without contacting AWS. It does not prove the plan is what you want: that is plan\'s job.' }; }
      case 'plan': return plan(r);
      case 'apply': return apply(r);
      case 'destroy': return apply(r, true);
      case 'show': { const S = st(); if (!inited) return preflight()!; if (r[0] && files[r[0]] === '(binary plan file)') return { out: '(the saved plan, shown the same way as terraform plan)', why: 'show PLANFILE lets reviewers read exactly what will be applied.' }; const ks = Object.keys(S).sort(); return { out: ks.length ? ks.map((a) => `# ${a}:\nresource "${a.split('.')[0]}" "${resName(a)}" {\n    id = "${S[a].id}"\n${Object.entries(S[a].attrs).map(([k, v]) => `    ${k} = "${v}"`).join('\n')}\n}`).join('\n\n') : 'The state file is empty. No resources are represented.', why: 'show prints the whole state in readable form.' }; }
      case 'output': { const S = st(); if (!S['aws_vpc.main']) return { out: '╷\n│ Warning: No outputs found\n│\n│ The state file either has no outputs defined, or all the defined outputs\n│ are empty. Please define an output in your configuration with the `output`\n│ keyword and run `terraform refresh` for it to become available.\n╵', why: 'Outputs exist only after apply.' }; const ids = Object.keys(S).filter((k) => k.startsWith('aws_instance.web[')).sort().map((k) => S[k].id); if (r.includes('-json')) return { out: JSON.stringify({ vpc_id: { sensitive: false, type: 'string', value: S['aws_vpc.main'].id }, web_ids: { sensitive: false, type: ['list', 'string'], value: ids } }, null, 2), why: '-json is for scripts and pipelines, e.g. passing IPs to Ansible.' }; if (r[0] === 'vpc_id') return { out: `"${S['aws_vpc.main'].id}"`, why: '' }; return { out: `vpc_id = "${S['aws_vpc.main'].id}"\nweb_ids = [\n${ids.map((i) => `  "${i}",`).join('\n')}\n]`, why: 'web_ids uses the splat expression aws_instance.web[*].id, so it lists every copy count created.' }; }
      case 'state': return stateCmd(r);
      case 'workspace': return workspace(r);
      case 'import': { const pf = preflight(); if (pf) return pf; const [addr, id] = r; if (!addr || !id) return { out: 'Usage: terraform import [options] ADDR ID', err: true, why: '' }; if (addr !== 'aws_instance.legacy' || !files['generated.tf']) return { out: `╷\n│ Error: resource address "${addr}" does not exist in the configuration.\n│\n│ Before importing this resource, please create its configuration in the root\n│ module. For example:\n│\n│ resource "aws_instance" "legacy" {\n│   # (resource arguments)\n│ }\n╵`, err: true, why: 'Import needs a resource block first. The modern way: rename import.tf.example to import.tf and run terraform plan -generate-config-out=generated.tf.' }; if (!cloud[id]) return { out: `Error: Cannot import non-existent remote object\n\nWhile attempting to import an existing object to "${addr}", the provider detected that no object exists with the given id.`, err: true, why: 'Check the instance ID in the console or with the AWS CLI.' }; st()[addr] = { id, attrs: { ...cloud[id].attrs } }; serial++; return { out: `${addr}: Importing from ID "${id}"...\n${addr}: Import prepared!\n  Prepared aws_instance for import\n${addr}: Refreshing state... [id=${id}]\n\nImport successful!\n\nThe resources that were imported are shown above. These resources are now in\nyour Terraform state and will henceforth be managed by Terraform.`, why: 'The CLI import works one resource at a time and is not reviewed in a pull request. Import blocks (import.tf) are the preferred way.' }; }
      case 'force-unlock': { const id = r.find((x) => !x.startsWith('-')); if (!lock) return { out: '╷\n│ Error: Failed to unlock state: no lock found\n╵', err: true, why: 'There is no lock to remove.' }; if (id !== lock.id) return { out: `╷\n│ Error: Failed to unlock state\n│\n│ lock ID "${id ?? ''}" does not match existing lock ID "${lock.id}"\n╵`, err: true, why: 'Copy the exact ID from the lock error message.' }; lock = null; return { out: `Do you really want to force-unlock?\n  Terraform will remove the lock on the remote state.\n  This will allow local Terraform commands to modify this state, even though it\n  may still be in use. Only 'yes' will be accepted to confirm.\n\n  Enter a value: yes\n\nTerraform state has been successfully unlocked!\n\nThe state has been unlocked, and Terraform commands should now be able to\nobtain a new lock on the remote state.`, why: 'Unlocked. Only safe because you confirmed the crashed job is really gone. Run a plan next: a half-finished apply may have left changes to review.' }; }
      case 'providers': return { out: inited ? 'Providers required by configuration:\n.\n└── provider[registry.terraform.io/hashicorp/aws] ~> 5.80' : 'Providers required by configuration:\n.\n└── provider[registry.terraform.io/hashicorp/aws] ~> 5.80\n\n(not installed: run terraform init)', why: 'The providers this code needs and the version constraints from versions.tf.' };
      case 'taint': return { out: `Warning: The "terraform taint" command is deprecated.\n\nUse terraform apply -replace="${r[0] || 'ADDRESS'}" instead.`, err: true, why: 'taint is deprecated: -replace shows the replacement in the plan before it happens, so it can be reviewed.' };
      case 'refresh': return { out: 'Warning: The "terraform refresh" command is deprecated.\n\nUse terraform apply -refresh-only instead, which shows the changes and asks\nbefore updating the state.', err: true, why: 'refresh silently overwrote state. plan -refresh-only shows the drift first.' };
      case 'console': return { out: '> length(["a", "b", "c"])\n3\n> local.sizes["prod"]\n"t3.medium"\n> upper(var.project)\n"SHOP"', why: 'terraform console evaluates expressions against your code and state: the fastest way to test a function or a lookup.' };
      default: return { out: `Terraform has no command named "${sub}". Did you mean one of: init, plan, apply, destroy, state, workspace, import?`, err: true, why: 'Type terraform help for the commands supported here.' };
    }
  };

  const exec = (raw: string): Res => {
    const c = raw.trim(); const a = tokens(c); const head = a[0];
    if (head === 'terraform' || head === 'tf') return terraform(a.slice(1));
    if (head === 'help') return HELP;
    if (head === 'pwd') return { out: '/home/ec2-user/shop-infra', why: '' };
    if (head === 'ls') { const all = a.includes('-a') || a.includes('-la') || a.includes('-al'); const names = Object.keys(files).filter((f) => all || !f.startsWith('.')); if (all && inited) names.push('.terraform/', '.terraform.lock.hcl'); if (inited && backendInited === 'local' && Object.values(states).some((s) => Object.keys(s).length)) names.push('terraform.tfstate'); if (Object.keys(states).length > 1) names.push('terraform.tfstate.d/'); return { out: [...new Set(names)].sort().join('  '), why: 'The project: versions, variables, main, outputs; two tfvars files; examples to rename (backend.tf.example, import.tf.example); and two scripts that simulate a teammate. Start with: cat main.tf' }; }
    if (head === 'cat') { const f = a[1] || ''; if (f === 'terraform.tfstate') return { out: JSON.stringify({ version: 4, serial, resources: Object.keys(st()) }, null, 2), why: 'The local state file (JSON). It can contain secrets, which is why .gitignore excludes it and teams keep it in an encrypted S3 backend.' }; if (f === '.terraform.lock.hcl') return { out: 'provider "registry.terraform.io/hashicorp/aws" {\n  version     = "5.80.0"\n  constraints = "~> 5.80"\n  hashes = [\n    "h1:q4x9…",\n  ]\n}', why: 'The lock file pins the exact provider version and checksums. Commit it.' }; if (!(f in files)) return { out: `cat: ${f}: No such file or directory`, err: true, why: 'ls shows the files.' }; const w: Record<string, string> = { 'main.tf': 'locals pick the instance size per workspace; subnets use for_each (stable keys); web servers use count; the AMI comes from a data source, not a hard-coded ID.', 'variables.tf': 'Typed input variables. Its spacing is messy on purpose: try terraform fmt -check, then terraform fmt.', 'backend.tf.example': 'An S3 backend with encryption and S3-native locking (use_lockfile). Rename it to backend.tf to switch: mv backend.tf.example backend.tf', 'import.tf.example': 'An import block for an instance created by hand. Rename it to import.tf to adopt it: mv import.tf.example import.tf', 'prod.tfvars': 'Values for production: terraform plan -var-file=prod.tfvars', 'dev.tfvars': 'Values for dev.', '.gitignore': 'State files and .terraform/ never go into Git. The lock file does.', 'generated.tf': 'Code Terraform wrote from the real instance. Review and tidy it before committing.', 'console-change.sh': 'Run it with ./console-change.sh to simulate drift.', 'crashed-apply.sh': 'Run it with ./crashed-apply.sh to simulate a stuck lock.' }; return { out: files[f].replace(/\n$/, ''), why: w[f] || '' }; }
    if (head === 'mv') { const [from, to] = [a[1], a[2]]; if (!from || !(from in files)) return { out: `mv: cannot stat '${from ?? ''}': No such file or directory`, err: true, why: '' }; files[to] = files[from]; delete files[from]; const w = to === 'backend.tf' ? 'backend.tf now asks for an S3 backend. Terraform needs terraform init again, and existing local state must be migrated: terraform init -migrate-state' : to === 'import.tf' ? 'import.tf asks Terraform to adopt i-0legacy5a1b2c3d4. Next: terraform plan -generate-config-out=generated.tf' : `Renamed ${from} to ${to}.`; return { out: '', why: w }; }
    if (head === 'rm') { const f = a.find((x, i) => i > 0 && !x.startsWith('-')) || ''; if (!(f in files)) return { out: `rm: cannot remove '${f}': No such file or directory`, err: true, why: '' }; delete files[f]; return { out: '', why: `Deleted ${f}.` }; }
    if (head === './console-change.sh' || (head === 'bash' && a[1] === 'console-change.sh') || (head === 'sh' && a[1] === 'console-change.sh')) { const S = st(); const w0 = S['aws_instance.web[0]']; if (!w0 || !cloud[w0.id]) return { out: '(nothing to change yet: web-0 does not exist. Apply first.)', err: true, why: '' }; cloud[w0.id].attrs.instance_type = 't3.large'; return { out: `[console] ${w0.id} (web-0): instance type changed t3.micro → t3.large by priya@ops`, why: 'Someone changed a Terraform-managed server by hand. State still says t3.micro. Try terraform plan -refresh-only to see the drift.' }; }
    if (head === './crashed-apply.sh' || ((head === 'bash' || head === 'sh') && a[1] === 'crashed-apply.sh')) { lock = { id: '6f2b9c1e-4d3a-8e7f-a1b2-c3d4e5f60718', who: 'jenkins@ci-agent-2' }; return { out: '[jenkins] shop-infra #142: terraform apply … agent lost connection (killed)\n(the lock in s3://sourabh-tf-state/shop/terraform.tfstate.tflock was never released)', why: 'A pipeline run died mid-apply and left its lock behind. Now try terraform plan.' }; }
    if (head === 'git' && a[1] === 'status') return { out: 'On branch main\nChanges not staged for commit:\n\tmodified:   variables.tf\n\nUntracked files:\n\t.terraform.lock.hcl', why: 'Notice terraform.tfstate and .terraform/ are not listed: .gitignore keeps them out. The lock file should be committed.' };
    return { out: `bash: ${head}: command not found`, err: true, why: 'This is a Terraform project folder. Type help to see what works here.' };
  };
  return { exec };
}

export const HELP: Res = {
  out: 'ls [-a] | cat FILE | mv A B | rm FILE | ./console-change.sh | ./crashed-apply.sh\nterraform version | init [-migrate-state] | fmt [-check] | validate | providers | console\nterraform plan [-out=tfplan] [-var-file=prod.tfvars] [-var instance_count=3] [-target=ADDR] [-replace=ADDR] [-refresh-only] [-destroy] [-generate-config-out=FILE]\nterraform apply [tfplan] [-auto-approve] [-refresh-only] | destroy | show | output [-json]\nterraform state list | show ADDR | mv FROM TO | rm ADDR | pull\nterraform workspace list | show | new NAME | select NAME | delete NAME\nterraform import ADDR ID | force-unlock LOCK_ID',
  why: 'A pretend Terraform project (VPC, 2 subnets, security group, web servers, S3 bucket) with real state, workspaces, an S3 backend to switch to, a hand-made instance to import, and scripts that cause drift and a stuck lock.',
};
