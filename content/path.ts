// The 8-week guided path: a week-by-week order through lessons, labs, incident scenarios and exams.
// Ids must exist (the build fails otherwise, see app/path/page.tsx).
export type Week = {
  n: number; title: string; goal: string;
  lessons: [track: string, lesson: string][];
  labs: string[]; scenarios: string[]; exams: string[];
  extra?: { label: string; href: string }[];
};

const L = (track: string, ...ids: string[]) => ids.map((id) => [track, id] as [string, string]);

export const PATH: Week[] = [
  { n: 1, title: 'Linux basics', goal: 'Move around a server with confidence: files, text, users, permissions and processes.',
    lessons: L('linux', 'what-is-linux', 'how-linux-works', 'first-hour', 'vi-editor', 'text-tools', 'users-permissions', 'processes-health', 'packages-web'),
    labs: ['lx-first-hour', 'lx-text-tools', 'find-errors', 'lx-web-server'], scenarios: ['disk-full'], exams: [],
    extra: [{ label: 'Linux command flashcards', href: '/commands/?topic=linux&view=cards' }] },
  { n: 2, title: 'Servers, scripting and networking', goal: 'Run services, automate with scripts and YAML, and follow a request across the network.',
    lessons: [...L('linux', 'systemd', 'env-vars', 'ssh-servers', 'bash', 'python-ops', 'yaml-json', 'linux-interview'), ...L('networking', 'request-journey', 'ip-cidr', 'load-balancers', 'tls', 'net-interview')],
    labs: ['lx-java-switch', 'lx-passwordless-ssh', 'script-setup', 'net-debug'], scenarios: ['https-redirect', 'svc-timeout'], exams: ['linux', 'networking'] },
  { n: 3, title: 'Git and the DevOps tool chain', goal: 'Version everything, fix mistakes safely and work through pull requests.',
    lessons: [...L('cicd', 'devops-toolchain'), ...L('git', 'git-basics', 'git-internals', 'git-history', 'git-fix', 'branching', 'git-github', 'pull-requests', 'git-interview')],
    labs: ['git-first-repo', 'git-history', 'git-feature', 'git-cleanup', 'git-stash-hotfix', 'git-conflict'], scenarios: ['force-push'], exams: ['git'],
    extra: [{ label: 'Git command flashcards', href: '/commands/?topic=git&view=cards' }] },
  { n: 4, title: 'Docker', goal: 'Package an app as an image, run it, wire containers together and ship it to a registry.',
    lessons: L('docker', 'docker-why', 'how-containers-work', 'docker-run', 'dockerfile', 'compose', 'docker-net', 'image-security', 'docker-swarm', 'docker-interview'),
    labs: ['docker-web', 'docker-ship', 'docker-swarm-roll'], scenarios: ['oom-loop', 'jenkins-docker-socket'], exams: ['docker'],
    extra: [{ label: 'Docker command flashcards', href: '/commands/?topic=docker&view=cards' }] },
  { n: 5, title: 'Kubernetes', goal: 'Deploy, expose, configure, scale and debug apps on a cluster.',
    lessons: L('kubernetes', 'how-k8s-works', 'k8s-cluster', 'k8s-workloads', 'deployments', 'k8s-services', 'config-secrets', 'k8s-storage-scale', 'k8s-scheduling', 'helm', 'k8s-debug', 'k8s-interview'),
    labs: ['k8s-heal', 'k8s-rollout', 'k8s-fix-shop'], scenarios: ['checkout-502', 'svc-no-endpoints', 'pending-sale'], exams: ['kubernetes'],
    extra: [{ label: 'kubectl flashcards', href: '/commands/?topic=k8s&view=cards' }] },
  { n: 6, title: 'CI/CD pipelines', goal: 'Build, test, scan and deploy on every push with Jenkins, GitHub Actions and GitOps.',
    lessons: L('cicd', 'pipeline', 'maven-build', 'jenkins-basics', 'jenkins-agents', 'jenkins-pipeline', 'sonar-nexus-tomcat', 'github-actions', 'deploy-strategies', 'gitops', 'devsecops-eks', 'cicd-interview'),
    labs: ['ci-fix'], scenarios: ['ci-red', 'mvn-not-found', 'nexus-400', 'tomcat-403'], exams: ['cicd'] },
  { n: 7, title: 'AWS, secrets and Ansible', goal: 'Run on the cloud, keep secrets and costs under control, and configure many servers at once.',
    lessons: [...L('aws', 'regions-vpc', 'ec2-s3-iam', 'eks-ecs', 'aws-codepipeline', 'ecs-fargate-cicd', 'secrets-mgmt', 'aws-cost', 'cost-basics', 'aws-interview'), ...L('ansible', 'ansible-intro', 'ansible-adhoc', 'ansible-playbooks', 'ansible-logic', 'ansible-roles', 'ansible-project')],
    labs: ['aws-backup', 'ans-first-contact', 'ans-web-playbook', 'ans-safe-deploy'], scenarios: ['alb-503', 'asg-unhealthy', 'ecs-deploy-fail', 'ansible-unreachable'], exams: ['aws', 'ansible'] },
  { n: 8, title: 'Terraform, monitoring and the capstone', goal: 'Build infrastructure as code, watch it in production, then put every tool together in one project.',
    lessons: [...L('terraform', 'tf-plan', 'tf-first-project', 'tf-variables', 'tf-meta-arguments', 'tf-state', 'tf-environments', 'tf-modules', 'tf-vpc-project', 'tf-existing', 'tf-interview'), ...L('observability', 'prometheus', 'grafana', 'alerting', 'logs-traces', 'monitoring-setup', 'obs-interview')],
    labs: ['tf-safe-apply', 'tf-lifecycle', 'tf-drift', 'tf-import', 'tf-backend-lock', 'obs-investigate'], scenarios: ['tf-destroy', 'tf-stuck-lock', 'tf-wrong-workspace', 'tf-count-shift', 'slow-search'], exams: ['terraform', 'observability'],
    extra: [{ label: 'Capstone project: one app through every tool', href: '/capstone/' }, { label: 'Mock interview', href: '/interview/' }] },
];
