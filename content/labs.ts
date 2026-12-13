// Guided labs. Each step passes when the typed command matches `match` and did not error.
export type LabStep = { task: string; hint: string; match: RegExp };
export type Lab = { id: string; title: string; mode: 'linux' | 'docker' | 'k8s' | 'git' | 'tf'; track: string; level: 'Beginner' | 'Intermediate'; story: string; steps: LabStep[] };

export const LABS: Lab[] = [
  {
    id: 'find-errors', title: 'Find the errors in the logs', mode: 'linux', track: 'Linux', level: 'Beginner',
    story: 'Users report failed payments. Find the application log and count how many errors it contains.',
    steps: [
      { task: 'Go to the folder where logs live', hint: 'cd /var/log', match: /^cd\s+\/var\/log\/?$/ },
      { task: 'List the files there', hint: 'ls', match: /^ls\b/ },
      { task: 'Read the application log', hint: 'cat app.log', match: /^cat\s+(\/var\/log\/)?app\.log$/ },
      { task: 'Show only the ERROR lines', hint: 'grep ERROR app.log', match: /^grep\s+ERROR\s+(\/var\/log\/)?app\.log$/ },
      { task: 'Count the errors with a pipe', hint: 'cat app.log | grep ERROR | wc -l', match: /grep\s+ERROR.*\|\s*wc\s+-l$/ },
    ],
  },
  {
    id: 'script-setup', title: 'Set up a backup script', mode: 'linux', track: 'Linux', level: 'Beginner',
    story: 'You need a place for ops scripts and an executable backup script inside it.',
    steps: [
      { task: 'Create a scripts folder', hint: 'mkdir scripts', match: /^mkdir\s+(\S+\/)?scripts$/ },
      { task: 'Create an empty backup.sh inside it', hint: 'touch scripts/backup.sh', match: /^touch\s+\S*scripts\/backup\.sh$/ },
      { task: 'Make it executable for the owner, readable by others', hint: 'chmod 755 scripts/backup.sh', match: /^chmod\s+755\s+\S*backup\.sh$/ },
      { task: 'Check the result with a long listing', hint: 'ls -l scripts', match: /^ls\s+-l\s+\S*scripts\/?$/ },
    ],
  },
  {
    id: 'docker-web', title: 'Run and debug a web container', mode: 'docker', track: 'Docker', level: 'Beginner',
    story: 'Start an nginx web server on port 8080, check it, look inside it, then clean up.',
    steps: [
      { task: 'Run nginx in the background named web, host port 8080 → 80', hint: 'docker run -d --name web -p 8080:80 nginx', match: /^docker\s+run\b(?=.*-d)(?=.*--name\s+web)(?=.*-p\s+8080:80).*nginx/ },
      { task: 'Confirm it is running', hint: 'docker ps', match: /^docker\s+ps$/ },
      { task: 'Read its logs', hint: 'docker logs web', match: /^docker\s+logs\s+web$/ },
      { task: 'Run a command inside it: its hostname', hint: 'docker exec web hostname', match: /^docker\s+exec\s+(-\S+\s+)*web\s+hostname$/ },
      { task: 'Stop the container', hint: 'docker stop web', match: /^docker\s+stop\s+web$/ },
      { task: 'Remove it', hint: 'docker rm web', match: /^docker\s+rm\s+web$/ },
    ],
  },
  {
    id: 'k8s-heal', title: 'Watch Kubernetes heal itself', mode: 'k8s', track: 'Kubernetes', level: 'Intermediate',
    story: 'A Deployment runs 3 web pods. Break one on purpose, watch it come back, then scale up for a traffic spike.',
    steps: [
      { task: 'List the pods', hint: 'kubectl get pods', match: /^(kubectl|k)\s+get\s+(pods|pod|po)$/ },
      { task: 'Delete one of them (copy a name from the list)', hint: 'kubectl delete pod <name from the list>', match: /^(kubectl|k)\s+delete\s+(pod\s+\S+|pod\/\S+)$/ },
      { task: 'List the pods again: a replacement appears', hint: 'kubectl get pods', match: /^(kubectl|k)\s+get\s+(pods|pod|po)$/ },
      { task: 'Scale the deployment to 5 replicas', hint: 'kubectl scale deploy/web --replicas=5', match: /^(kubectl|k)\s+scale\s+\S+\s+--replicas[= ]5$/ },
      { task: 'Check the deployment', hint: 'kubectl get deploy', match: /^(kubectl|k)\s+get\s+(deploy|deployment|deployments)$/ },
      { task: 'Check recent cluster events', hint: 'kubectl get events', match: /^(kubectl|k)\s+get\s+(events|event|ev)$/ },
    ],
  },
  {
    id: 'git-feature', title: 'Ship a feature branch', mode: 'git', track: 'Git', level: 'Beginner',
    story: 'Create a branch, commit your change, merge it into main and push.',
    steps: [
      { task: 'Create and switch to feature/search', hint: 'git switch -c feature/search', match: /^git\s+(switch\s+-c|checkout\s+-b)\s+feature\/search$/ },
      { task: 'Check what changed', hint: 'git status', match: /^git\s+status$/ },
      { task: 'Stage all changes', hint: 'git add .', match: /^git\s+add\s+(\.|-A|--all)$/ },
      { task: 'Commit with a message', hint: 'git commit -m "Add search"', match: /^git\s+commit\s+-m\s+.+/ },
      { task: 'Go back to main', hint: 'git switch main', match: /^git\s+(switch|checkout)\s+main$/ },
      { task: 'Merge the feature branch', hint: 'git merge feature/search', match: /^git\s+merge\s+feature\/search$/ },
      { task: 'Push main', hint: 'git push origin main', match: /^git\s+push\b/ },
    ],
  },
  {
    id: 'tf-lifecycle', title: 'Build and tear down infrastructure', mode: 'tf', track: 'Terraform', level: 'Beginner',
    story: 'Use the full Terraform workflow to create a VPC and S3 bucket, inspect them, then remove them.',
    steps: [
      { task: 'Initialise the project', hint: 'terraform init', match: /^(terraform|tf)\s+init$/ },
      { task: 'Check the configuration is valid', hint: 'terraform validate', match: /^(terraform|tf)\s+validate$/ },
      { task: 'Preview the changes', hint: 'terraform plan', match: /^(terraform|tf)\s+plan$/ },
      { task: 'Apply them', hint: 'terraform apply', match: /^(terraform|tf)\s+apply$/ },
      { task: 'List what Terraform now manages', hint: 'terraform state list', match: /^(terraform|tf)\s+state\s+list$/ },
      { task: 'Destroy everything', hint: 'terraform destroy', match: /^(terraform|tf)\s+destroy$/ },
    ],
  },
];
