// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const task = (x, y, t, del, fill = 'var(--c)') =>
  `<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="70" height="40" rx="8" fill="${fill}"/><text x="${x + 35}" y="${y + 25}" text-anchor="middle" style="fill:#fff;font-size:12px;font-weight:600">${t}</text></g>`;

export const eksEcs: Lesson = {
  id: 'eks-ecs', t: 'Containers on AWS: ECS and EKS', min: 10, lvl: 'Intermediate',
  will: ['Know the AWS container options', 'Understand ECS tasks and services', 'Compare EC2 and Fargate capacity', 'See what EKS manages for you', 'Connect pods to AWS with IAM roles', 'Choose between ECS and EKS'],
  scenes: [
    {
      tag: 'SETUP', n: 'Options', t: 'Three ways to run containers on AWS',
      stats: [['ECS', 'AWS-native orchestrator'], ['EKS', 'managed Kubernetes'], ['App Runner', 'simplest'], ['Registry', 'ECR']],
      say: 'AWS offers several ways to run containers. App Runner is the simplest: give it an image and get a URL. ECS is AWS\'s own orchestrator, simple and deeply integrated. EKS is managed Kubernetes, the same Kubernetes you already know, with AWS running the control plane. All of them pull images from ECR, AWS\'s private container registry.',
      key: 'Images live in <b>ECR</b>. Run them with <b>App Runner</b> (simplest), <b>ECS</b> (AWS-native) or <b>EKS</b> (Kubernetes).',
      cmd: '$ aws ecr get-login-password | docker login --username AWS --password-stdin 123456789012.dkr.ecr.ap-south-1.amazonaws.com\n$ docker push 123456789012.dkr.ecr.ap-south-1.amazonaws.com/web:1.6',
      svg: () =>
        node(250, 30, 220, 60, 'ECR', 'web:1.6', 0.1, 'var(--cz)') +
        [['App Runner', 'image → URL', 'least control'], ['ECS', 'tasks + services', 'AWS-native'], ['EKS', 'Kubernetes', 'most portable']].map(([t, s, n], i) => wire(`M360 90 L${130 + i * 230} 170`, 0.4 + i * 0.15) + node(40 + i * 230, 170, 180, 80, t, s, 0.6 + i * 0.2) + txt(130 + i * 230, 280, n, 's', 0.9 + i * 0.2)).join(''),
    },
    {
      tag: 'ECS', n: 'ECS basics', t: 'ECS: task definitions, tasks and services',
      stats: [['Task definition', 'web:12'], ['Service', 'desired 3'], ['Running tasks', '3'], ['LB', 'ALB target group']],
      say: 'In ECS, a task definition describes your containers: image, CPU, memory, ports, environment and IAM role. A task is a running copy of it. A service keeps the desired number of tasks running, replaces failed ones, registers them with a load balancer and handles rolling deploys. If you know Kubernetes: task is like a pod, service like a deployment.',
      key: '<b>Task definition</b> ≈ pod spec, <b>task</b> ≈ pod, <b>service</b> ≈ deployment + service.',
      cmd: '$ aws ecs update-service --cluster prod --service web \\\n    --task-definition web:12 --desired-count 3',
      svg: () =>
        node(30, 40, 200, 70, 'task definition web:12', 'image · cpu · mem · role', 0.1, 'var(--cz)') + wire('M130 110 L130 160', 0.5) +
        node(30, 160, 200, 70, 'service: web', 'desired 3', 0.7) + wire('M230 195 L330 195', 1) +
        zone(330, 40, 370, 300, 'ECS CLUSTER  prod', 0.9) + [0, 1, 2].map((i) => task(360 + i * 110, 120, 'task', 1.2 + i * 0.2)).join('') +
        node(390, 230, 250, 56, 'ALB target group', 'tasks registered', 1.9) + wire('M515 160 L515 230', 2.1),
    },
    {
      tag: 'CAPACITY', n: 'Fargate', t: 'Who runs the servers: EC2 or Fargate',
      stats: [['Fargate', 'no servers to manage'], ['EC2 launch type', 'your instances'], ['Fargate pricing', 'per vCPU-second'], ['Spot', 'up to 70% off']],
      say: 'Containers still need machines. With the EC2 launch type, you run and patch a group of instances and ECS packs tasks onto them, which is cheaper at steady scale. With Fargate, AWS provides the compute for each task and you never see a server; you pay per vCPU and memory per second. Fargate Spot runs interruptible work much cheaper.',
      key: '<b>Fargate</b> = no servers, pay per task. <b>EC2</b> = you manage instances, cheaper at scale.',
      cmd: '"requiresCompatibilities": ["FARGATE"],\n"cpu": "512",\n"memory": "1024"',
      svg: () =>
        zone(20, 40, 330, 300, 'EC2 LAUNCH TYPE', 0.1) + [0, 1].map((i) => `<g class="pop" ${d(0.3 + i * 0.2)}><rect x="${40 + i * 155}" y="90" width="140" height="150" rx="10" fill="var(--card)" stroke="var(--line)"/><text class="s" x="${110 + i * 155}" y="110" text-anchor="middle">EC2 · you patch</text></g>` + task(75 + i * 155, 130, 'task', 0.6 + i * 0.2) + task(75 + i * 155, 180, 'task', 0.7 + i * 0.2)).join('') + txt(185, 290, 'cheaper at steady scale', 's', 1.1) +
        zone(370, 40, 330, 300, 'FARGATE', 1.3) + [0, 1, 2, 3].map((i) => task(395 + (i % 2) * 150, 110 + Math.floor(i / 2) * 80, 'task', 1.5 + i * 0.15)).join('') + txt(535, 290, 'no servers · pay per task', 's', 2.1),
    },
    {
      tag: 'EKS', n: 'EKS', t: 'EKS: AWS runs the Kubernetes control plane',
      stats: [['Control plane', 'managed by AWS'], ['Cost', '$0.10/hour/cluster'], ['Nodes', 'managed node groups'], ['Autoscaler', 'Karpenter']],
      say: 'With EKS, AWS runs and patches the Kubernetes control plane across multiple zones: the API server, etcd and controllers. You provide the worker nodes, usually managed node groups or Karpenter, which launches the right size instance for pending pods. Everything else is standard Kubernetes, so your manifests, Helm charts and kubectl skills carry over.',
      key: 'EKS = <b>managed control plane</b> + your nodes. Standard Kubernetes, so everything you learned still applies.',
      cmd: '$ eksctl create cluster --name prod --region ap-south-1 --nodes 3\n$ aws eks update-kubeconfig --name prod\n$ kubectl get nodes',
      svg: () =>
        zone(20, 30, 680, 120, 'CONTROL PLANE · managed by AWS', 0.1) + ['API server', 'etcd', 'scheduler', 'controllers'].map((t, i) => node(40 + i * 165, 65, 150, 56, t, 'multi-AZ', 0.3 + i * 0.12, 'var(--cz)')).join('') +
        [0, 1, 2].map((i) => zone(20 + i * 230, 180, 220, 160, `node · ap-south-1${'abc'[i]}`, 0.9 + i * 0.2) + task(45 + i * 230, 230, 'pod', 1.1 + i * 0.2) + task(125 + i * 230, 230, 'pod', 1.2 + i * 0.2) + txt(130 + i * 230, 310, 'you / Karpenter', 's', 1.3 + i * 0.2)).join(''),
    },
    {
      tag: 'IAM', n: 'Pod identity', t: 'Give pods AWS permissions with IAM roles',
      stats: [['Feature', 'EKS Pod Identity / IRSA'], ['Bound to', 'service account'], ['Scope', 'one app'], ['Node role', 'stays minimal']],
      say: 'Pods often need AWS access, for example to read from S3. Do not give the whole node a powerful role, because every pod on it would get that power. With EKS Pod Identity, or the older IRSA, you link an IAM role to a Kubernetes service account. Only pods using that service account get those temporary credentials. ECS has the same idea with task roles.',
      key: 'Map <b>one IAM role → one service account</b>. Pods get only their own permissions, not the node\'s.',
      cmd: '$ aws eks create-pod-identity-association --cluster-name prod \\\n    --namespace web --service-account web-sa \\\n    --role-arn arn:aws:iam::123456789012:role/web-s3-read',
      svg: () =>
        node(30, 60, 200, 64, 'IAM role', 'web-s3-read', 0.1, 'var(--cz)') + wire('M230 92 L310 92', 0.5) + node(310, 60, 200, 64, 'service account', 'web-sa', 0.7) + wire('M410 124 L410 180', 1) +
        task(340, 180, 'web pod', 1.2) + task(430, 180, 'web pod', 1.3) + wire('M410 220 L410 270', 1.5) + node(320, 270, 180, 60, 'S3', 'read allowed', 1.7, 'var(--cz)') +
        task(580, 180, 'other pod', 1.4, 'var(--mute)') + cross(615, 250, 1.9) + txt(615, 290, 'no S3 access', 's', 2),
    },
    {
      tag: 'CHOOSE', n: 'ECS or EKS', t: 'ECS or EKS?',
      stats: [['Small team, AWS only', 'ECS'], ['Kubernetes skills', 'EKS'], ['Multi-cloud', 'EKS'], ['Ops effort', 'ECS lower']],
      say: 'Choose ECS if you are all in on AWS, want the least operational work and do not need the Kubernetes ecosystem. Choose EKS if your team knows Kubernetes, wants tools like Helm, Argo CD and operators, or needs to stay portable across clouds. Both are production grade; the difference is mostly ecosystem versus simplicity.',
      key: '<b>ECS</b> = simpler, AWS-native. <b>EKS</b> = Kubernetes ecosystem and portability, more to run.',
      cmd: '# Rule of thumb\n< 20 services, AWS only        → ECS on Fargate\nk8s skills, Helm/Argo, portable → EKS + Karpenter',
      svg: () =>
        zone(20, 40, 330, 300, 'ECS', 0.1) + ['simplest to operate', 'deep AWS integration', 'no control plane fee', 'AWS only'].map((s, i) => txt(40, 90 + i * 40, '• ' + s, 's', 0.3 + i * 0.15, 'start')).join('') +
        zone(370, 40, 330, 300, 'EKS', 0.6) + ['standard Kubernetes', 'Helm, Argo CD, operators', 'portable across clouds', 'more to learn and run'].map((s, i) => txt(390, 90 + i * 40, '• ' + s, 's', 0.8 + i * 0.15, 'start')).join(''),
    },
  ],
};
