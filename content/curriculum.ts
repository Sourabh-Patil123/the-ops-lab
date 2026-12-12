import type { Track, Lesson } from './types';
import { howLinuxWorks } from './lessons/how-linux-works';
import { howContainersWork } from './lessons/how-containers-work';
import { howK8sWorks } from './lessons/how-k8s-works';
import { requestJourney } from './lessons/request-journey';
import { gitInternals } from './lessons/git-internals';
import { pipeline } from './lessons/pipeline';
import { regionsVpc } from './lessons/regions-vpc';
import { systemdLesson } from './lessons/systemd';
import { usersPermissions } from './lessons/users-permissions';
import { bash } from './lessons/bash';
import { linuxInterview } from './lessons/linux-interview';

const soon = (id: string, t: string, min: number, lvl: Lesson['lvl'] = 'Beginner'): Lesson => ({ id, t, min, lvl });

// The Ops Lab curriculum, in learning order. Add a lesson by writing a file in content/lessons
// and replacing its soon(...) entry below.
export const TRACKS: Track[] = [
  { id: 'linux', name: 'Linux', blurb: 'The operating system under everything.', color: '#c2410c', tint: ['#fff1e8', '#2a1608'], lessons: [
    howLinuxWorks,
    systemdLesson,
    usersPermissions,
    bash,
    linuxInterview,
  ] },
  { id: 'networking', name: 'Networking', blurb: 'How a request finds your server.', color: '#0e7490', tint: ['#e3f6fa', '#082128'], lessons: [
    requestJourney,
    soon('ip-cidr', 'IP Addresses, Subnets and CIDR', 9),
    soon('load-balancers', 'Load Balancers and Reverse Proxies', 9, 'Intermediate'),
    soon('tls', 'How HTTPS and TLS Work', 9, 'Intermediate'),
    soon('net-interview', 'Networking Interview Questions', 10, 'Interview prep'),
  ] },
  { id: 'git', name: 'Git', blurb: 'Version control for code and config.', color: '#b4232a', tint: ['#fdecec', '#2a0c0e'], lessons: [
    gitInternals,
    soon('branching', 'Branching, Merging and Rebasing', 10),
    soon('pull-requests', 'Pull Requests and Code Review', 8),
    soon('git-interview', 'Git Interview Questions', 8, 'Interview prep'),
  ] },
  { id: 'docker', name: 'Docker', blurb: 'Package an app once, run it anywhere.', color: '#0b6fd1', tint: ['#e7f2ff', '#0b1d33'], lessons: [
    howContainersWork,
    soon('compose', 'Multi-container Apps with Compose', 10),
    soon('docker-net', 'Container Networking and Volumes', 9, 'Intermediate'),
    soon('image-security', 'Smaller, Safer Images', 9, 'Intermediate'),
    soon('docker-interview', 'Docker Interview Questions', 10, 'Interview prep'),
  ] },
  { id: 'kubernetes', name: 'Kubernetes', blurb: 'Run containers at scale.', color: '#4f46e5', tint: ['#eef0ff', '#16163a'], lessons: [
    howK8sWorks,
    soon('deployments', 'Deployments and Rolling Updates', 10, 'Intermediate'),
    soon('config-secrets', 'ConfigMaps and Secrets', 8, 'Intermediate'),
    soon('helm', 'Packaging with Helm', 9, 'Intermediate'),
    soon('k8s-debug', 'Debugging Pods', 11, 'Intermediate'),
    soon('k8s-interview', 'Kubernetes Interview Questions', 12, 'Interview prep'),
  ] },
  { id: 'cicd', name: 'CI/CD', blurb: 'From git push to production, automatically.', color: '#7c2d92', tint: ['#f7ecfa', '#22102a'], lessons: [
    pipeline,
    soon('github-actions', 'GitHub Actions in Practice', 10),
    soon('deploy-strategies', 'Blue-Green and Canary Deploys', 9, 'Intermediate'),
    soon('gitops', 'GitOps with Argo CD', 10, 'Intermediate'),
    soon('cicd-interview', 'CI/CD Interview Questions', 10, 'Interview prep'),
  ] },
  { id: 'aws', name: 'AWS Cloud Basics', blurb: 'The cloud most teams run on.', color: '#c77700', tint: ['#fff5e0', '#2a1c04'], lessons: [
    regionsVpc,
    soon('ec2-s3-iam', 'EC2, S3 and IAM', 11),
    soon('eks-ecs', 'Containers on AWS: ECS and EKS', 10, 'Intermediate'),
    soon('aws-cost', 'Cloud Cost Basics', 8),
    soon('aws-interview', 'AWS Interview Questions', 10, 'Interview prep'),
  ] },
  { id: 'terraform', name: 'Terraform', blurb: 'Infrastructure written as code.', color: '#0f8a63', tint: ['#e6f7f0', '#08261c'], lessons: [
    soon('tf-plan', 'How Terraform Plan and Apply Work', 9),
    soon('tf-state', 'State, Locking and Drift', 10, 'Intermediate'),
    soon('tf-modules', 'Writing Reusable Modules', 10, 'Intermediate'),
    soon('tf-interview', 'Terraform Interview Questions', 10, 'Interview prep'),
  ] },
  { id: 'observability', name: 'Prometheus & Grafana', blurb: 'See what your systems are doing.', color: '#d6336c', tint: ['#fdeaf1', '#2e0d1a'], lessons: [
    soon('prometheus', 'How Prometheus Scrapes Metrics', 9),
    soon('grafana', 'Building a Grafana Dashboard', 10),
    soon('alerting', 'Alerts that Matter', 8, 'Intermediate'),
    soon('logs-traces', 'Logs and Traces with Loki and Tempo', 10, 'Intermediate'),
    soon('obs-interview', 'Observability Interview Questions', 10, 'Interview prep'),
  ] },
];

export const READY = TRACKS.flatMap((t) => t.lessons.filter((l) => l.scenes).map((l) => ({ track: t, lesson: l })));
export const ALL_LESSONS = TRACKS.reduce((a, t) => a + t.lessons.length, 0);
export const findLesson = (tid: string, lid: string) => {
  const track = TRACKS.find((t) => t.id === tid);
  return { track, lesson: track?.lessons.find((l) => l.id === lid) };
};
