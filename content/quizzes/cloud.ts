import { Q, type Quiz } from './_q';

// AWS, Terraform, Ansible and Observability: three questions per lesson, from the lesson's key ideas.
export const CLOUD: Record<string, Quiz> = {
  // ---------- AWS ----------
  'regions-vpc': [
    Q('Why spread servers across at least two Availability Zones?', ['It is cheaper', 'One AZ is a single point of failure', 'AWS requires it', 'For faster DNS'], 1, 'If one data centre fails, the other keeps serving.'),
    Q('What makes a subnet public?', ['Its name', 'Its route table sends 0.0.0.0/0 to an internet gateway', 'A public IP on the VPC', 'A security group'], 1, 'Private subnets reach out through a NAT gateway instead.'),
    Q('How should the app tier\'s security group allow traffic from the load balancer?', ['By the load balancer\'s IP', 'By the load balancer\'s security group', 'From 0.0.0.0/0', 'It does not need to'], 1, 'Rules by group follow your servers as IPs change.'),
  ],
  'ec2-s3-iam': [
    Q('What is EC2 user data?', ['A billing report', 'A script that runs at first boot', 'The disk image', 'An IAM policy'], 1, 'The AMI is the starting disk; user data sets it up.'),
    Q('In IAM, an Allow and an explicit Deny both match. What wins?', ['Allow', 'The explicit Deny', 'The newest one', 'Neither'], 1, 'Default deny; explicit deny always wins.'),
    Q('How should an app on EC2 get AWS credentials?', ['Access keys in the code', 'An IAM role (instance profile)', 'The root account', 'Keys in user data'], 1, 'Roles give temporary credentials that rotate themselves.'),
  ],
  'eks-ecs': [
    Q('What does Fargate remove?', ['Containers', 'Managing the servers that run your containers', 'Load balancers', 'Images'], 1, 'Pay per task; AWS runs the hosts.'),
    Q('In ECS, what is closest to a Kubernetes pod spec?', ['A service', 'A task definition', 'A cluster', 'A target group'], 1, 'Task definition ≈ pod spec; task ≈ pod.'),
    Q('How do EKS pods get their own AWS permissions?', ['Use the node\'s role', 'Map an IAM role to the pod\'s service account', 'Store keys in a ConfigMap', 'They cannot'], 1, 'Each pod gets only its own permissions.'),
  ],
  'aws-codepipeline': [
    Q('In AWS terms, what replaces a Jenkins build agent?', ['CodeDeploy', 'CodeBuild', 'CodeCommit', 'CloudFormation'], 1, 'CodePipeline ≈ Jenkins; CodeBuild ≈ agent; CodeDeploy deploys.'),
    Q('Which appspec.yml hook stops a bad release from finishing?', ['BeforeInstall', 'ValidateService', 'ApplicationStop', 'AfterInstall'], 1, 'A failing check triggers the rollback.'),
    Q('Where should the app get its database password?', ['Baked into the build artifact', 'From Secrets Manager at start, using its own role', 'From buildspec.yml', 'From the AMI'], 1, 'Never bake secrets into artifacts.'),
  ],
  'ecs-fargate-cicd': [
    Q('What is the difference between the execution role and the task role?', ['None', 'Execution role lets ECS start the task; task role is for your code\'s AWS calls', 'Task role pulls images', 'Execution role is for humans'], 1, 'Two roles, two jobs.'),
    Q('A Fargate target group must use which target type?', ['instance', 'ip', 'lambda', 'alb'], 1, 'Fargate tasks have their own IPs, not instances.'),
    Q('A task fails with CannotPullContainer. Where do you look?', ['The task role', 'Image tag, execution role, or NAT / VPC endpoint', 'The load balancer', 'Route 53'], 1, 'The task cannot reach or authenticate to ECR.'),
  ],
  'secrets-mgmt': [
    Q('A secret was pushed to GitHub. What is the first step?', ['Delete the file', 'Revoke and rotate the secret', 'Rewrite history', 'Make the repo private'], 1, 'Assume it is already copied. Then check logs, then purge history.'),
    Q('What is special about Vault dynamic secrets?', ['They never change', 'Each request gets a fresh login that expires by itself', 'They are stored in git', 'They are public'], 1, 'Nothing long-lived to leak.'),
    Q('What should you commit to git for a Kubernetes secret?', ['The secret value', 'An ExternalSecret pointer', 'A base64 Secret', 'Nothing ever'], 1, 'The operator fetches the real value from the secret manager.'),
  ],
  'aws-cost': [
    Q('Which purchase option fits interruptible batch work?', ['Reserved', 'Spot', 'Dedicated hosts', 'On-demand'], 1, 'Spot is much cheaper but can be taken back.'),
    Q('Which is a common hidden cost?', ['IAM users', 'Data transfer through NAT gateways and across AZs', 'Security groups', 'Tags'], 1, 'Use VPC endpoints and a CDN.'),
    Q('What helps you catch a surprise bill early?', ['More servers', 'Budgets and anomaly alerts', 'Deleting tags', 'Bigger instances'], 1, 'Tags then show who spends what.'),
  ],
  'cost-hunt': [
    Q('describe-volumes with status=available shows what?', ['Healthy disks', 'Disks attached to nothing, still billed', 'Free disks', 'Snapshots'], 1, 'Snapshot if needed, then delete.'),
    Q('Kubernetes nodes are paid for by what?', ['Actual CPU use', 'Pod resource requests', 'Number of Services', 'Log volume'], 1, 'Requests near real usage let the autoscaler shrink nodes.'),
    Q('Dev runs about 50 of 168 hours a week. What saves the most?', ['Bigger instances', 'Scheduling it off at nights and weekends', 'More replicas', 'A new region'], 1, 'About two thirds less.'),
  ],
  'aws-interview': [
    Q('Security groups are stateful. What does that mean?', ['They keep logs', 'Return traffic is allowed automatically', 'They need a database', 'They apply to subnets'], 1, 'NACLs are stateless: you allow both directions.'),
    Q('Multi-AZ RDS or a read replica: which gives automatic failover?', ['Read replica', 'Multi-AZ', 'Both equally', 'Neither'], 1, 'Read replicas add read capacity.'),
    Q('You cannot SSH to an instance. What is often a better way in?', ['Reboot it', 'SSM Session Manager', 'Open port 22 to the world', 'Detach the disk'], 1, 'No open ports, no keys, and it is logged.'),
  ],
  // ---------- Terraform ----------
  'tf-plan': [
    Q('In a plan, what does -/+ mean?', ['Update in place', 'Destroy and recreate (replace)', 'Ignore', 'Import'], 1, '+ create, ~ update, - destroy.'),
    Q('Why apply a saved plan file?', ['It is faster', 'What runs is exactly what was reviewed', 'It skips state', 'It is required'], 1, 'terraform plan -out=tfplan, then terraform apply tfplan.'),
    Q('Which file should you commit after terraform init?', ['terraform.tfstate', '.terraform.lock.hcl', '.terraform/', 'tfplan'], 1, 'The lock file pins provider versions.'),
  ],
  'tf-first-project': [
    Q('Losing the state file does what to your resources?', ['Deletes them', 'Nothing, but Terraform stops tracking them', 'Stops them', 'Doubles them'], 1, 'Protect and back up state; never commit it.'),
    Q('Which command checks which AWS account you are using?', ['aws s3 ls', 'aws sts get-caller-identity', 'terraform show', 'aws whoami'], 1, 'Check before every apply.'),
    Q('When do you need terraform init again?', ['Never', 'After a clone, a new provider or module, or a backend change', 'Before every plan', 'Only on Mondays'], 1, 'init -upgrade upgrades on purpose.'),
  ],
  'tf-variables': [
    Q('Which value wins: terraform.tfvars or -var on the command line?', ['terraform.tfvars', '-var on the command line', 'The default', 'TF_VAR_x'], 1, 'Command-line flags are the strongest.'),
    Q('How do you refer to a local value named prefix?', ['locals.prefix', 'local.prefix', 'var.prefix', '${prefix}'], 1, 'Block is locals, reference is local (no s).'),
    Q('What does sensitive = true on an output do?', ['Encrypts state', 'Hides it on screen; state still holds it', 'Deletes it', 'Sends it to Vault'], 1, 'Protect the state file itself.'),
  ],
  'tf-meta-arguments': [
    Q('You remove one server from the middle of a count list. What can happen?', ['Nothing', 'Its neighbours are re-indexed and rebuilt', 'Only that one is deleted', 'Terraform errors'], 1, 'Use for_each for things with names.'),
    Q('Which lifecycle setting makes a deleting plan fail?', ['create_before_destroy', 'prevent_destroy', 'ignore_changes', 'replace_triggered_by'], 1, 'Only while the block is in the code.'),
    Q('When do you need depends_on?', ['Always', 'Only for a hidden dependency that no reference shows', 'Never', 'For every module'], 1, 'References already set the order.'),
  ],
  'tf-state': [
    Q('What does state locking prevent?', ['Reading state', 'Two applies at the same time', 'Drift', 'Imports'], 1, 'Only one apply runs at a time.'),
    Q('How do you rename a resource without destroying it?', ['Delete and re-add', 'A moved block', 'terraform taint', 'Edit the state file'], 1, 'moved {} tells Terraform it is the same thing.'),
    Q('What is drift?', ['A slow apply', 'Reality changed outside Terraform', 'A provider upgrade', 'A missing variable'], 1, 'terraform plan reveals it.'),
  ],
  'tf-environments': [
    Q('What does a workspace give you?', ['New code', 'The same code with a separate state', 'A new account', 'A new provider'], 1, 'Long-lived prod usually gets its own folder instead.'),
    Q('How does Terraform 1.11+ lock S3 state without DynamoDB?', ['It cannot', 'use_lockfile = true', 'lock = s3', 'dynamodb_table = ""'], 1, 'dynamodb_table is deprecated.'),
    Q('Moving state to a new backend: which command?', ['terraform init -reconfigure', 'terraform init -migrate-state', 'terraform apply', 'terraform state push'], 1, '-reconfigure starts with an empty state.'),
  ],
  'tf-modules': [
    Q('How do you use a module\'s output called vpc_id?', ['var.vpc_id', 'module.network.vpc_id', 'output.vpc_id', 'local.vpc_id'], 1, 'module.<name>.<output>.'),
    Q('Why pin a module version?', ['It is faster', 'So installs are repeatable and upgrades are deliberate', 'Modules require it', 'For security scans'], 1, 'Promote new versions env by env.'),
    Q('What is a module, in one line?', ['A provider', 'A reusable folder of Terraform with inputs and outputs', 'A state file', 'A workspace'], 1, 'Think function: inputs in, outputs out.'),
  ],
  'tf-vpc-project': [
    Q('Which resource is most often forgotten when making a public subnet?', ['aws_vpc', 'aws_route_table_association', 'aws_instance', 'aws_lb'], 1, 'Without it the subnet uses the main route table.'),
    Q('How do you reach private servers without port 22?', ['Open 22 to your IP', 'aws ssm start-session', 'A bastion with a password', 'Telnet'], 1, 'Session Manager needs no open ports.'),
    Q('Why must you destroy the project when you finish?', ['Terraform requires it', 'The NAT gateway and load balancer are billed by the hour', 'To free IP addresses', 'It is optional'], 1, 'plan -destroy, read, apply.'),
  ],
  'tf-existing': [
    Q('What does a data block do?', ['Creates a resource', 'Reads something that already exists, never changing it', 'Deletes resources', 'Imports state'], 1, 'Read-only lookups.'),
    Q('How do you stop managing a resource without deleting it?', ['Delete its code', 'A removed block with destroy = false', 'terraform destroy', 'terraform taint'], 1, 'Deleting the code means destroy.'),
    Q('Which command rebuilds just one broken server?', ['terraform taint', 'terraform plan -replace="aws_instance.web[1]"', 'terraform destroy', 'terraform refresh'], 1, 'taint is deprecated.'),
  ],
  'tf-interview': [
    Q('Terraform vs Ansible, in one line?', ['They are the same', 'Terraform provisions cloud resources; Ansible configures servers', 'Ansible is for AWS only', 'Terraform runs on servers'], 1, 'Typical: Terraform builds, Ansible configures.'),
    Q('Why prefer for_each over count?', ['It is newer', 'Stable keys: removing one item does not re-index the rest', 'It is faster', 'count is deprecated'], 1, 'count re-indexes and can destroy neighbours.'),
    Q('Where should applies run in a team?', ['On laptops', 'In CI after review, using OIDC', 'On the database server', 'Anywhere'], 1, 'No applies from laptops.'),
  ],
  // ---------- Ansible ----------
  'ansible-intro': [
    Q('What do managed nodes need for Ansible to work?', ['An Ansible agent', 'SSH and Python', 'Docker', 'A web server'], 1, 'Ansible is agentless; only the control node has it installed.'),
    Q('What does idempotent mean?', ['It runs fast', 'Running it again changes nothing if everything is already right', 'It runs in parallel', 'It needs root'], 1, 'Safe to re-run.'),
    Q('Which command shows the inventory as groups?', ['ansible --version', 'ansible-inventory --graph', 'ansible all -m ping', 'ansible-galaxy list'], 1, 'Check the groups before running anything.'),
  ],
  'ansible-adhoc': [
    Q('A host shows UNREACHABLE. What kind of problem is it?', ['A task error', 'SSH or login: keys, user or port 22', 'A YAML error', 'A missing package'], 1, 'Failed means the task ran and errored.'),
    Q('Which module is safest for running a command?', ['shell', 'command', 'raw', 'script'], 1, 'command uses no shell, so no surprises with pipes or variables.'),
    Q('Second run of the same task shows ok instead of changed. Why?', ['It failed', 'It was already in the right state', 'It skipped the host', 'It is a bug'], 1, 'That is idempotence.'),
  ],
  'ansible-playbooks': [
    Q('How do you dry-run a playbook and see what would change?', ['--syntax-check', '--check --diff', '--list-hosts', '-vvv'], 1, 'Then run it for real and read PLAY RECAP.'),
    Q('What causes most YAML errors in playbooks?', ['Wrong module names', 'Indentation', 'Too many tasks', 'Comments'], 1, 'Two spaces, never tabs.'),
    Q('How do you run a playbook on web1 only?', ['--host web1', '-l web1', '-h web1', '--only web1'], 1, '-l limits the hosts.'),
  ],
  'ansible-logic': [
    Q('When does a handler run?', ['After every task', 'Once, at the end of the play, only if a notifying task changed', 'Before the play', 'Only on failure'], 1, 'Restart nginx only when its config changed.'),
    Q('Which variable source has the highest priority?', ['group_vars', '-e on the command line', 'Role defaults', 'Inventory'], 1, 'Extra vars always win.'),
    Q('How do you write a condition in when:?', ['when: "{{ os == \'RedHat\' }}"', 'when: ansible_os_family == "RedHat"', 'if: RedHat', 'when RedHat'], 1, 'No {{ }} inside when.'),
  ],
  'ansible-roles': [
    Q('Which module renders a Jinja2 .j2 file onto servers?', ['copy', 'template', 'file', 'lineinfile'], 1, 'Variables and loops are filled in per server.'),
    Q('How do you keep passwords in git safely with Ansible?', ['Plain text in vars', 'Encrypt them with Ansible Vault', 'Base64', 'In comments'], 1, 'Never commit the vault password itself.'),
    Q('Which setting updates two servers at a time in a rolling update?', ['forks: 2', 'serial: 2', 'async: 2', 'strategy: 2'], 1, 'forks sets parallel connections overall.'),
  ],
  'ansible-project': [
    Q('Why use serial: 1 when deploying to Tomcat servers?', ['It is faster', 'One server at a time keeps the app up during a release', 'Tomcat requires it', 'To save memory'], 1, 'Pair it with a health check using the uri module.'),
    Q('How does the Jenkins pipeline give Ansible the SSH key?', ['In the Jenkinsfile as text', 'withCredentials with sshUserPrivateKey', 'Committed to git', 'In the inventory'], 1, 'The key stays in Jenkins credentials.'),
    Q('Typical split between Terraform and Ansible?', ['Ansible builds, Terraform configures', 'Terraform creates cloud resources, Ansible configures them', 'Only one is needed', 'Both do the same'], 1, 'Each tool for its strength.'),
  ],
  // ---------- Observability ----------
  prometheus: [
    Q('Which PromQL function do you use with a counter?', ['max()', 'rate()', 'abs()', 'sort()'], 1, 'A counter only grows; rate() turns it into per-second change.'),
    Q('How does Prometheus get metrics from targets?', ['Targets push them', 'It pulls (scrapes) them on a schedule', 'Through email', 'From logs'], 1, 'A failed scrape sets up == 0.'),
    Q('Which metric type gives you percentiles like p95?', ['Counter', 'Histogram', 'Gauge', 'Label'], 1, 'Use histogram_quantile(0.95, ...).'),
  ],
  grafana: [
    Q('What does RED stand for?', ['Read, Edit, Delete', 'Rate, Errors, Duration', 'Requests, Events, Disks', 'Redis, Elastic, Docker'], 1, 'Three panels at the top of every service dashboard.'),
    Q('Which panel fits "what is the value right now"?', ['Time series', 'Stat', 'Table', 'Heatmap'], 1, 'Trend → time series; now → stat.'),
    Q('What turns one dashboard into one per service?', ['Copying it', 'Dashboard variables like $service', 'Folders', 'Alerts'], 1, 'One dashboard, every service.'),
  ],
  alerting: [
    Q('What should wake someone up at night?', ['High CPU', 'Symptoms users feel: errors, latency, downtime', 'Every warning', 'Disk at 50%'], 1, 'Causes go to dashboards or tickets.'),
    Q('Your SLO is 99.9%. What is the error budget?', ['99.9%', '0.1%', '1%', '0%'], 1, 'Error budget = 100% − SLO.'),
    Q('What does for: 5m on an alert rule do?', ['Repeats it every 5 minutes', 'Fires only if the condition holds for 5 minutes', 'Silences it', 'Deletes it after 5 minutes'], 1, 'It stops flapping alerts.'),
  ],
  'logs-traces': [
    Q('Which question does a trace answer best?', ['Is it broken?', 'Where in the chain of services is it slow?', 'How much disk is left?', 'Who logged in?'], 1, 'Metrics: is it broken. Logs: what happened. Traces: where.'),
    Q('Why log as JSON?', ['It is smaller', 'Fields can be searched and filtered reliably', 'It is required', 'It is encrypted'], 1, 'Add a trace_id to every line.'),
    Q('What does Loki index?', ['Every word', 'Only labels', 'Nothing', 'Only errors'], 1, 'That is why it is cheap to run.'),
  ],
  'monitoring-setup': [
    Q('Which tool replaces Promtail for shipping logs to Loki?', ['Fluentd', 'Grafana Alloy', 'Filebeat', 'node_exporter'], 1, 'Promtail is end of life.'),
    Q('A target shows "context deadline exceeded". Most likely cause?', ['Exporter not running', 'A security group blocking the port', 'Wrong dashboard', 'Disk full'], 1, '"connection refused" usually means the exporter is not running.'),
    Q('How should you open Grafana for a quick test?', ['A public load balancer', 'kubectl port-forward or a tunnel', 'Open port 3000 to everyone', 'adminPassword=123456'], 1, 'Keep it private until it has HTTPS and login.'),
  ],
  'obs-interview': [
    Q('Why use p95 or p99 instead of the average for latency?', ['They are smaller', 'Averages hide the slow requests users complain about', 'Prometheus needs them', 'They are cheaper'], 1, 'p50 for typical, p95/p99 for the tail.'),
    Q('SLA vs SLO: which should be stricter?', ['SLA', 'SLO', 'Equal', 'Neither'], 1, 'Meet your own target before you break the promise to customers.'),
    Q('During an incident, what comes first?', ['Find the root cause', 'Mitigate and restore service', 'Write the postmortem', 'Blame someone'], 1, 'Mitigate first, investigate after.'),
  ],
};
