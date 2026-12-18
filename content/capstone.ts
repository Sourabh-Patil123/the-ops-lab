// Capstone project: one small app taken through every tool on the site, from a laptop to a
// monitored Kubernetes deployment on AWS. Each milestone has steps, real files, a "done when"
// checklist (saved in the browser as opslab-capstone) and the lessons to revise.

export type File = { name: string; lang: string; body: string };
export type Milestone = {
  id: string; n: number; tool: string; color: string; title: string; why: string;
  steps: string[]; files: File[]; check: string[]; learn: [track: string, lesson: string, title: string][];
};

export const CAPSTONE_INTRO = {
  app: 'Shopfront',
  pitch: 'A tiny Python web API with a health check and metrics. Small enough to read in two minutes, real enough to take all the way to production.',
  outcome: 'At the end you have a public GitHub repo where every push is tested, scanned and built into an image, Terraform creates the AWS network, cluster and registry, Argo CD deploys the app to Kubernetes, Prometheus and Grafana watch it, and an alert fires when it breaks. That repo, its README and a 3-minute demo are the strongest thing you can show in a DevOps interview.',
  cost: 'Milestones 1 to 4 and 6 cost nothing. Milestones 5, 7 and 8 create an EKS cluster, NAT gateway and load balancer, which cost money every hour they run (roughly USD 0.25 to 0.40 an hour in ap-south-1 at the time of writing). Set an AWS budget alert first, work in one sitting, and run terraform destroy at the end (milestone 9). You can also do milestones 7 and 8 on a free local cluster with kind or minikube.',
  needs: ['A GitHub account', 'Docker Desktop (or Docker on Linux)', 'Python 3.12', 'An AWS account with an admin IAM user for the setup, plus the AWS CLI', 'Terraform 1.10 or newer, kubectl, Helm and Ansible'],
};

export const MILESTONES: Milestone[] = [
  {
    id: 'repo', n: 1, tool: 'Git', color: '#b4232a', title: 'Start the repo the way teams do',
    why: 'Everything that follows (pipelines, infrastructure, deployments) lives in this repo, so set it up cleanly: a clear layout, a protected main branch and changes that arrive through pull requests.',
    steps: [
      'Create a public GitHub repo called shopfront with a README and a Python .gitignore, then clone it.',
      'Create the folder layout below and the app files, then commit on a branch called feat/app and open a pull request.',
      'In Settings → Branches, protect main: require a pull request and require status checks to pass (you will add the check in milestone 4).',
      'Merge the pull request. From now on, every change goes branch → pull request → merge.',
    ],
    files: [
      { name: 'Repository layout', lang: 'text', body: 'shopfront/\n├── app/\n│   ├── main.py\n│   ├── test_main.py\n│   └── requirements.txt\n├── Dockerfile\n├── compose.yaml\n├── .github/workflows/ci.yaml\n├── infra/            # Terraform (milestone 5)\n├── ansible/          # ops box setup (milestone 6)\n├── deploy/           # Kubernetes manifests (milestone 7)\n└── README.md' },
      { name: 'app/main.py', lang: 'python', body: 'import os, time\nfrom flask import Flask, jsonify\nfrom prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST\n\napp = Flask(__name__)\nREQUESTS = Counter("shop_requests_total", "Requests", ["path", "status"])\nLATENCY = Histogram("shop_request_seconds", "Request latency", ["path"])\nPRODUCTS = [{"id": 1, "name": "Mug", "price": 299}, {"id": 2, "name": "T-shirt", "price": 599}]\n\n@app.get("/products")\ndef products():\n    start = time.time()\n    REQUESTS.labels("/products", "200").inc()\n    LATENCY.labels("/products").observe(time.time() - start)\n    return jsonify(PRODUCTS)\n\n@app.get("/healthz")\ndef health():\n    return {"status": "ok", "version": os.getenv("APP_VERSION", "dev")}\n\n@app.get("/metrics")\ndef metrics():\n    return generate_latest(), 200, {"Content-Type": CONTENT_TYPE_LATEST}' },
      { name: 'app/test_main.py', lang: 'python', body: 'from main import app\n\ndef test_health():\n    r = app.test_client().get("/healthz")\n    assert r.status_code == 200 and r.json["status"] == "ok"\n\ndef test_products():\n    r = app.test_client().get("/products")\n    assert len(r.json) == 2' },
      { name: 'app/requirements.txt', lang: 'text', body: 'flask==3.1.*\nprometheus-client==0.21.*\ngunicorn==23.*\npytest==8.*' },
    ],
    check: ['main is protected and needs a pull request', 'The app runs locally: python -m flask --app main run, then curl localhost:5000/healthz', 'pytest passes inside app/'],
    learn: [['git', 'branching', 'Branching, Merging and Rebasing'], ['git', 'pull-requests', 'Pull Requests and Code Review'], ['linux', 'bash', 'Bash Scripting for Ops']],
  },
  {
    id: 'docker', n: 2, tool: 'Docker', color: '#0b6fd1', title: 'Package it as a small, safe image',
    why: 'An image is the one artifact that travels unchanged from your laptop to CI to the cluster. Keep it small, pinned and running as a non-root user.',
    steps: [
      'Add the Dockerfile and compose.yaml below.',
      'Build and run it: docker compose up --build, then curl localhost:8080/healthz and localhost:8080/metrics.',
      'Check the size with docker images shopfront and the user with docker compose exec web id (it must not be root).',
      'Commit on a branch, open a pull request and merge.',
    ],
    files: [
      { name: 'Dockerfile', lang: 'dockerfile', body: '# build stage: install dependencies into a virtual environment\nFROM python:3.12-slim AS build\nWORKDIR /app\nRUN python -m venv /venv\nCOPY app/requirements.txt .\nRUN /venv/bin/pip install --no-cache-dir -r requirements.txt\n\n# run stage: only the venv and the code, as a non-root user\nFROM python:3.12-slim\nRUN useradd --uid 10001 --no-create-home shop\nCOPY --from=build /venv /venv\nCOPY app/ /app/\nWORKDIR /app\nUSER 10001\nENV PATH="/venv/bin:$PATH" PYTHONUNBUFFERED=1\nEXPOSE 8080\nHEALTHCHECK CMD python -c "import urllib.request; urllib.request.urlopen(\'http://localhost:8080/healthz\')"\nCMD ["gunicorn", "-b", "0.0.0.0:8080", "-w", "2", "main:app"]' },
      { name: 'compose.yaml', lang: 'yaml', body: 'services:\n  web:\n    build: .\n    image: shopfront:dev\n    ports: ["8080:8080"]\n    environment:\n      APP_VERSION: local' },
    ],
    check: ['docker compose up --build serves /healthz on port 8080', 'The container runs as UID 10001, not root', 'The image is under about 200 MB'],
    learn: [['docker', 'dockerfile', 'Writing a Dockerfile, building and pushing'], ['docker', 'image-security', 'Smaller, Safer Images'], ['docker', 'compose', 'Multi-container Apps with Compose']],
  },
  {
    id: 'infra', n: 3, tool: 'Terraform', color: '#0f8a63', title: 'Create the AWS foundation with Terraform',
    why: 'Infrastructure written as code can be reviewed, repeated and destroyed with one command. Start with the remote state and the image registry; the cluster comes in milestone 5.',
    steps: [
      'Create an S3 bucket for Terraform state by hand once (versioning on), or with a tiny bootstrap config. The S3 backend can now lock with use_lockfile, so no DynamoDB table is needed.',
      'Add infra/main.tf below and run terraform init, terraform plan and terraform apply.',
      'Note the ECR repository URL from the output; the pipeline pushes there next.',
      'Also create the GitHub OIDC role from the same file, so the pipeline can push without long-lived AWS keys.',
    ],
    files: [
      { name: 'infra/main.tf', lang: 'hcl', body: 'terraform {\n  required_version = ">= 1.10"\n  required_providers { aws = { source = "hashicorp/aws", version = "~> 6.0" } }\n  backend "s3" {\n    bucket       = "YOUR-STATE-BUCKET"\n    key          = "shopfront/terraform.tfstate"\n    region       = "ap-south-1"\n    use_lockfile = true\n  }\n}\nprovider "aws" { region = "ap-south-1" }\n\nresource "aws_ecr_repository" "shop" {\n  name                 = "shopfront"\n  image_tag_mutability = "IMMUTABLE"\n  image_scanning_configuration { scan_on_push = true }\n}\n\n# Let GitHub Actions in YOUR repo assume a role with short-lived credentials (OIDC).\nresource "aws_iam_openid_connect_provider" "github" {\n  url            = "https://token.actions.githubusercontent.com"\n  client_id_list = ["sts.amazonaws.com"]\n}\n\ndata "aws_iam_policy_document" "trust" {\n  statement {\n    actions = ["sts:AssumeRoleWithWebIdentity"]\n    principals {\n      type        = "Federated"\n      identifiers = [aws_iam_openid_connect_provider.github.arn]\n    }\n    condition {\n      test     = "StringLike"\n      variable = "token.actions.githubusercontent.com:sub"\n      values   = ["repo:YOUR-GITHUB-USER/shopfront:*"]\n    }\n  }\n}\n\nresource "aws_iam_role" "ci" {\n  name               = "shopfront-ci"\n  assume_role_policy = data.aws_iam_policy_document.trust.json\n}\n\nresource "aws_iam_role_policy_attachment" "ecr_push" {\n  role       = aws_iam_role.ci.name\n  policy_arn = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPowerUser"\n}\n\noutput "ecr_url"     { value = aws_ecr_repository.shop.repository_url }\noutput "ci_role_arn" { value = aws_iam_role.ci.arn }' },
    ],
    check: ['terraform plan shows no changes after apply', 'State is in S3, not on your laptop', 'You have the ECR URL and the CI role ARN'],
    learn: [['terraform', 'tf-first-project', 'First project done safely'], ['terraform', 'tf-state', 'State'], ['aws', 'ec2-s3-iam', 'EC2, S3 and IAM']],
  },
  {
    id: 'ci', n: 4, tool: 'CI/CD', color: '#7c2d92', title: 'Test, scan and ship on every push',
    why: 'The pipeline is the gate: nothing reaches the registry unless tests pass and the image has no critical vulnerabilities. Images are tagged with the commit SHA so every deployment is traceable.',
    steps: [
      'In the repo settings add two Actions variables: AWS_ROLE_ARN (the ci_role_arn output) and ECR_URL (the ecr_url output).',
      'Add .github/workflows/ci.yaml below. Pull requests run the test and scan; merges to main also push the image.',
      'Open a pull request and watch the checks. Then make the "test" job a required check on main.',
      'Merge, and confirm a new image tagged with the commit SHA appears in ECR.',
    ],
    files: [
      { name: '.github/workflows/ci.yaml', lang: 'yaml', body: 'name: ci\non:\n  pull_request:\n  push:\n    branches: [main]\n\npermissions:\n  contents: read\n  id-token: write   # needed for AWS OIDC\n\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-python@v5\n        with: { python-version: "3.12" }\n      - run: pip install -r app/requirements.txt\n      - run: cd app && pytest -q\n\n  image:\n    needs: test\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: docker build -t shopfront:${{ github.sha }} .\n      - name: Scan for critical vulnerabilities\n        uses: aquasecurity/trivy-action@master   # pin a release tag in real projects\n        with:\n          image-ref: shopfront:${{ github.sha }}\n          severity: CRITICAL\n          exit-code: "1"\n          ignore-unfixed: true\n      - if: github.ref == \'refs/heads/main\'\n        uses: aws-actions/configure-aws-credentials@v4\n        with:\n          role-to-assume: ${{ vars.AWS_ROLE_ARN }}\n          aws-region: ap-south-1\n      - if: github.ref == \'refs/heads/main\'\n        name: Push to ECR\n        run: |\n          aws ecr get-login-password | docker login --username AWS --password-stdin ${{ vars.ECR_URL }}\n          docker tag shopfront:${{ github.sha }} ${{ vars.ECR_URL }}:${{ github.sha }}\n          docker push ${{ vars.ECR_URL }}:${{ github.sha }}' },
    ],
    check: ['Pull requests show a green test check before merge', 'A critical CVE would fail the build', 'Merges to main push an image tagged with the commit SHA'],
    learn: [['cicd', 'github-actions', 'GitHub Actions'], ['cicd', 'devsecops-eks', 'DevSecOps pipeline to EKS'], ['cicd', 'pipeline', 'How a pipeline works']],
  },
  {
    id: 'cluster', n: 5, tool: 'Terraform + AWS', color: '#c77700', title: 'Add the network and the Kubernetes cluster',
    why: 'Use the community modules for the VPC and EKS: they encode years of AWS best practice, and reading their inputs teaches you what a production cluster needs.',
    steps: [
      'Add infra/cluster.tf below, then terraform init -upgrade and terraform apply (EKS takes about 15 minutes).',
      'Point kubectl at it: aws eks update-kubeconfig --name shopfront --region ap-south-1, then kubectl get nodes.',
      'Install the AWS Load Balancer Controller with Helm so Ingress objects become real load balancers (follow its install guide for the IAM role).',
      'Commit infra/ through a pull request, like application code.',
    ],
    files: [
      { name: 'infra/cluster.tf', lang: 'hcl', body: 'module "vpc" {\n  source  = "terraform-aws-modules/vpc/aws"\n  version = "~> 6.0"\n  name    = "shopfront"\n  cidr    = "10.0.0.0/16"\n  azs             = ["ap-south-1a", "ap-south-1b"]\n  private_subnets = ["10.0.1.0/24", "10.0.2.0/24"]\n  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24"]\n  enable_nat_gateway = true\n  single_nat_gateway = true   # one NAT keeps the bill down; use one per AZ in production\n  public_subnet_tags  = { "kubernetes.io/role/elb" = 1 }\n  private_subnet_tags = { "kubernetes.io/role/internal-elb" = 1 }\n}\n\nmodule "eks" {\n  source  = "terraform-aws-modules/eks/aws"\n  version = "~> 21.0"\n  name               = "shopfront"\n  kubernetes_version = "1.36"\n  vpc_id          = module.vpc.vpc_id\n  subnet_ids      = module.vpc.private_subnets\n  endpoint_public_access                   = true\n  enable_cluster_creator_admin_permissions = true\n  eks_managed_node_groups = {\n    default = { instance_types = ["t3.medium"], min_size = 2, max_size = 3, desired_size = 2 }\n  }\n}' },
    ],
    check: ['kubectl get nodes shows 2 Ready nodes', 'Nodes are in private subnets; only the load balancer is public', 'The Load Balancer Controller pods are Running in kube-system'],
    learn: [['terraform', 'tf-modules', 'Modules'], ['terraform', 'tf-vpc-project', 'VPC + ALB project'], ['aws', 'eks-ecs', 'EKS and ECS']],
  },
  {
    id: 'ansible', n: 6, tool: 'Ansible', color: '#b4232a', title: 'Set up an ops box with Ansible',
    why: 'Not everything runs in Kubernetes. A small EC2 "ops box" (or any Linux VM) with your tools installed the same way every time is a classic Ansible job, and it shows you can manage plain servers too.',
    steps: [
      'Start one small Ubuntu VM (an EC2 t3.micro or a local VM) you can SSH into with a key.',
      'Add ansible/inventory.ini and ansible/opsbox.yaml below, then run ansible-playbook -i ansible/inventory.ini ansible/opsbox.yaml.',
      'Run it a second time: every task should report ok, not changed. That is idempotence.',
      'SSH in and check kubectl, helm and terraform versions.',
    ],
    files: [
      { name: 'ansible/inventory.ini', lang: 'ini', body: '[ops]\nopsbox ansible_host=YOUR.VM.IP ansible_user=ubuntu' },
      { name: 'ansible/opsbox.yaml', lang: 'yaml', body: '- name: Ops box with the DevOps tool kit\n  hosts: ops\n  become: true\n  vars:\n    kubectl_version: "v1.36.0"\n  tasks:\n    - name: Base packages\n      ansible.builtin.apt:\n        name: [git, curl, unzip, jq, python3-pip]\n        update_cache: true\n\n    - name: kubectl\n      ansible.builtin.get_url:\n        url: "https://dl.k8s.io/release/{{ kubectl_version }}/bin/linux/amd64/kubectl"\n        dest: /usr/local/bin/kubectl\n        mode: "0755"\n\n    - name: Helm install script\n      ansible.builtin.shell: curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash\n      args:\n        creates: /usr/local/bin/helm   # skip when already installed\n\n    - name: Ops user can read logs\n      ansible.builtin.user:\n        name: ubuntu\n        groups: adm\n        append: true' },
    ],
    check: ['The playbook runs with no failures', 'The second run reports changed=0', 'kubectl version --client works on the box'],
    learn: [['ansible', 'ansible-playbooks', 'Playbooks'], ['ansible', 'ansible-logic', 'Variables, loops, handlers'], ['linux', 'ssh-servers', 'SSH between servers']],
  },
  {
    id: 'deploy', n: 7, tool: 'Kubernetes', color: '#4f46e5', title: 'Deploy with GitOps (Argo CD)',
    why: 'With GitOps the cluster pulls its desired state from Git, so a deployment is just a merged pull request that changes an image tag, and a rollback is a revert.',
    steps: [
      'Add the manifests in deploy/ below, replacing ECR_URL and TAG with your registry and a real commit SHA.',
      'Install Argo CD: kubectl create namespace argocd, then kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml.',
      'Apply deploy/argocd-app.yaml. Argo CD syncs the Deployment, Service, Ingress and HPA into the shop namespace.',
      'Get the address with kubectl get ingress -n shop and open /products. Then change the tag in a pull request and watch Argo CD roll it out.',
    ],
    files: [
      { name: 'deploy/app.yaml', lang: 'yaml', body: 'apiVersion: apps/v1\nkind: Deployment\nmetadata: { name: shopfront, namespace: shop, labels: { app: shopfront } }\nspec:\n  replicas: 2\n  selector: { matchLabels: { app: shopfront } }\n  template:\n    metadata: { labels: { app: shopfront } }\n    spec:\n      securityContext: { runAsNonRoot: true }\n      containers:\n        - name: web\n          image: ECR_URL:TAG\n          ports: [{ containerPort: 8080, name: http }]\n          env: [{ name: APP_VERSION, value: TAG }]\n          resources:\n            requests: { cpu: 100m, memory: 128Mi }\n            limits: { memory: 256Mi }\n          readinessProbe: { httpGet: { path: /healthz, port: http }, periodSeconds: 5 }\n          livenessProbe: { httpGet: { path: /healthz, port: http }, initialDelaySeconds: 10 }\n---\napiVersion: v1\nkind: Service\nmetadata: { name: shopfront, namespace: shop, labels: { app: shopfront } }\nspec:\n  selector: { app: shopfront }\n  ports: [{ name: http, port: 80, targetPort: http }]\n---\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  name: shopfront\n  namespace: shop\n  annotations:\n    alb.ingress.kubernetes.io/scheme: internet-facing\n    alb.ingress.kubernetes.io/target-type: ip\nspec:\n  ingressClassName: alb\n  rules:\n    - http:\n        paths: [{ path: /, pathType: Prefix, backend: { service: { name: shopfront, port: { number: 80 } } } }]\n---\napiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nmetadata: { name: shopfront, namespace: shop }\nspec:\n  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: shopfront }\n  minReplicas: 2\n  maxReplicas: 6\n  metrics: [{ type: Resource, resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } } }]' },
      { name: 'deploy/argocd-app.yaml', lang: 'yaml', body: 'apiVersion: argoproj.io/v1alpha1\nkind: Application\nmetadata: { name: shopfront, namespace: argocd }\nspec:\n  project: default\n  source:\n    repoURL: https://github.com/YOUR-GITHUB-USER/shopfront\n    targetRevision: main\n    path: deploy\n    directory: { exclude: argocd-app.yaml }\n  destination: { server: https://kubernetes.default.svc, namespace: shop }\n  syncPolicy:\n    automated: { prune: true, selfHeal: true }\n    syncOptions: [CreateNamespace=true]' },
    ],
    check: ['Argo CD shows the app Synced and Healthy', 'The Ingress address serves /products', 'Changing the tag in Git rolls out a new version with no downtime'],
    learn: [['cicd', 'gitops', 'GitOps'], ['kubernetes', 'deployments', 'Deployments'], ['kubernetes', 'k8s-services', 'Services and Ingress']],
  },
  {
    id: 'observe', n: 8, tool: 'Prometheus & Grafana', color: '#d6336c', title: 'Watch it: metrics, a dashboard and an alert',
    why: 'You do not own a service until you can see it. The app already exposes /metrics; now collect them, graph the golden signals and get paged when errors climb.',
    steps: [
      'Install the monitoring stack: helm repo add prometheus-community https://prometheus-community.github.io/helm-charts, then helm install mon prometheus-community/kube-prometheus-stack -n monitoring --create-namespace.',
      'Add deploy/monitoring.yaml below so Prometheus scrapes the app and loads the alert rule. Set release: mon to match your Helm release name.',
      'Port-forward Grafana (kubectl -n monitoring port-forward svc/mon-grafana 3000:80) and build a dashboard with request rate, p95 latency and pod restarts.',
      'Generate traffic with a loop of curl calls and watch the graphs move.',
    ],
    files: [
      { name: 'deploy/monitoring.yaml', lang: 'yaml', body: 'apiVersion: monitoring.coreos.com/v1\nkind: ServiceMonitor\nmetadata: { name: shopfront, namespace: shop, labels: { release: mon } }\nspec:\n  selector: { matchLabels: { app: shopfront } }\n  endpoints: [{ port: http, path: /metrics, interval: 15s }]\n---\napiVersion: monitoring.coreos.com/v1\nkind: PrometheusRule\nmetadata: { name: shopfront, namespace: shop, labels: { release: mon } }\nspec:\n  groups:\n    - name: shopfront\n      rules:\n        - alert: ShopfrontDown\n          expr: sum(up{job="shopfront"}) == 0\n          for: 2m\n          labels: { severity: critical }\n          annotations: { summary: "No healthy shopfront pods for 2 minutes" }\n        - alert: ShopfrontSlow\n          expr: histogram_quantile(0.95, sum by (le) (rate(shop_request_seconds_bucket[5m]))) > 0.5\n          for: 10m\n          labels: { severity: warning }\n          annotations: { summary: "p95 latency above 500 ms" }' },
      { name: 'Useful PromQL for the dashboard', lang: 'promql', body: '# requests per second\nsum(rate(shop_requests_total[5m]))\n\n# p95 latency\nhistogram_quantile(0.95, sum by (le) (rate(shop_request_seconds_bucket[5m])))\n\n# pod restarts in the last hour\nsum(increase(kube_pod_container_status_restarts_total{namespace="shop"}[1h]))' },
    ],
    check: ['The shopfront target is UP in Prometheus', 'A Grafana dashboard shows rate, latency and restarts', 'The two alert rules appear in Prometheus → Alerts'],
    learn: [['observability', 'prometheus', 'How Prometheus scrapes metrics'], ['observability', 'grafana', 'Grafana'], ['observability', 'alerting', 'Alerting']],
  },
  {
    id: 'drill', n: 9, tool: 'All of it', color: '#e8692f', title: 'Break it on purpose, write it up, tear it down',
    why: 'Interviewers ask "tell me about an incident". Cause a safe one, follow your own alerts to the cause, and write a short postmortem. Then destroy everything so the bill stops.',
    steps: [
      'Incident: in a pull request, change the readinessProbe path to /wrong and merge. Watch the rollout stall, the old pods keep serving, and Argo CD report Degraded.',
      'Find it with kubectl -n shop describe pod and kubectl -n shop get events, then revert the pull request and watch Argo CD heal it.',
      'Second drill: scale to zero with kubectl -n shop scale deploy shopfront --replicas=0 and confirm ShopfrontDown fires after 2 minutes (Argo CD selfHeal will put it back, which is also worth noting).',
      'Write POSTMORTEM.md in the repo: timeline, impact, root cause, what detected it, and two actions to prevent it.',
      'Tear down: delete the Argo CD app and the Ingress first (so the load balancer is removed), then terraform destroy in infra/. Check the AWS console for leftover load balancers and EBS volumes.',
      'Finish the README: an architecture diagram, how to run it, the pipeline, a link to the postmortem, and a 3-minute demo video or GIF.',
    ],
    files: [
      { name: 'POSTMORTEM.md (template)', lang: 'markdown', body: '# Shopfront rollout stalled (drill)\n\n**Date:** YYYY-MM-DD   **Duration:** 14 min   **Impact:** none (old pods kept serving)\n\n## Timeline\n- 10:02 PR #12 merged: readiness path changed to /wrong\n- 10:03 Argo CD synced; new pods never became Ready\n- 10:09 Noticed Degraded in Argo CD\n- 10:12 `kubectl get events` showed readiness probe 404\n- 10:16 Reverted PR #12; rollout completed\n\n## Root cause\nA wrong probe path. The pipeline does not test manifests.\n\n## What went well\nRolling update kept the old ReplicaSet serving, so users saw no errors.\n\n## Actions\n1. Validate manifests in CI with kubeconform.\n2. Alert when a Deployment has unavailable replicas for 5 minutes.' },
    ],
    check: ['You found the cause from events, not by guessing', 'POSTMORTEM.md is in the repo', 'terraform destroy finished and no load balancers are left', 'The README explains the whole project with a diagram'],
    learn: [['kubernetes', 'k8s-debug', 'Debugging Pods'], ['cicd', 'deploy-strategies', 'Deployment strategies'], ['aws', 'aws-cost', 'AWS cost']],
  },
];
