import { Q, type Quiz } from './_q';

// Kubernetes and CI/CD: three questions per lesson, from the lesson's key ideas.
export const PLATFORM: Record<string, Quiz> = {
  // ---------- Kubernetes ----------
  'how-k8s-works': [
    Q('Which component does every kubectl command talk to?', ['The kubelet', 'The API server', 'etcd directly', 'The scheduler'], 1, 'Everything goes through the API server.'),
    Q('What does the scheduler do?', ['Starts containers', 'Picks a node for each new pod', 'Stores cluster state', 'Routes traffic'], 1, 'Filter, score, bind. The kubelet then starts the pod.'),
    Q('A pod dies. Why does a new one appear?', ['Someone restarts it', 'A controller sees fewer pods than desired and creates one', 'Docker restarts it', 'The node reboots'], 1, 'Observe, compare with desired state, act. Forever.'),
  ],
  'k8s-cluster': [
    Q('Where does Kubernetes store the cluster\'s state?', ['In the kubelet', 'In etcd', 'On each node', 'In Docker'], 1, 'etcd is the cluster\'s database; the API server is its front door.'),
    Q('Before changing anything, what should you check?', ['The node count', 'Your current context (which cluster you are talking to)', 'The Docker version', 'Your IP'], 1, 'kubectl config current-context. Many outages are the wrong cluster.'),
    Q('How do you list pods in every namespace?', ['kubectl get pods', 'kubectl get pods -A', 'kubectl get all', 'kubectl pods --all'], 1, '-A means all namespaces; -n shop picks one.'),
  ],
  'k8s-workloads': [
    Q('A bare pod (not in a Deployment) dies. What happens?', ['A new one appears', 'Nothing replaces it', 'The node restarts', 'The Service recreates it'], 1, 'Use a Deployment so a ReplicaSet keeps the count.'),
    Q('A bad release is out. What is the quickest rollback?', ['Delete the Deployment', 'kubectl rollout undo deploy/web', 'Reboot the nodes', 'Edit every pod'], 1, 'It rolls back to the previous ReplicaSet.'),
    Q('Which workload runs exactly one pod on every node?', ['Deployment', 'DaemonSet', 'Job', 'StatefulSet'], 1, 'Used for node agents: logs, metrics, networking.'),
  ],
  deployments: [
    Q('What does a readiness probe decide?', ['Whether to restart the container', 'Whether the pod may receive traffic', 'Which node to use', 'How much memory to give'], 1, 'Liveness decides restarts. Always set readiness.'),
    Q('Which rolling update setting means zero downtime?', ['maxSurge: 0', 'maxUnavailable: 0', 'replicas: 0', 'minReadySeconds: 0'], 1, 'A new pod must be ready before an old one goes.'),
    Q('What must match the Deployment\'s selector.matchLabels?', ['The image name', 'template.metadata.labels', 'The namespace', 'The Service port'], 1, 'If they differ, the Deployment is rejected.'),
  ],
  'k8s-services': [
    Q('Which Service type is reachable only inside the cluster?', ['NodePort', 'ClusterIP', 'LoadBalancer', 'ExternalName'], 1, 'ClusterIP is the default and is internal only.'),
    Q('kubectl get endpoints web is empty. Most likely cause?', ['DNS is down', 'The Service selector does not match the pod labels, or pods are not Ready', 'The image is too big', 'etcd is full'], 1, 'Compare describe svc Selector with get pods --show-labels.'),
    Q('Many HTTP apps need to be public. What is the cheaper setup?', ['A LoadBalancer Service each', 'One Ingress routing by host and path', 'NodePorts for all', 'hostNetwork'], 1, 'One load balancer, many routes.'),
  ],
  'config-secrets': [
    Q('Is a Kubernetes Secret encrypted by default?', ['Yes, with AES', 'No, it is only base64-encoded', 'Yes, by the kubelet', 'Only in YAML'], 1, 'Anyone who can read it can decode it. Encrypt at rest and limit access.'),
    Q('A ConfigMap value is injected as an environment variable. You change it. When does the app see it?', ['Immediately', 'After the pod restarts', 'Never', 'After 1 hour'], 1, 'Mounted files update live; env vars need a restart.'),
    Q('Where should real secret values live?', ['In git', 'In a secret manager, synced into the cluster', 'In the image', 'In a ConfigMap'], 1, 'Git holds references, not values.'),
  ],
  'k8s-storage-scale': [
    Q('A container goes over its memory limit. What happens?', ['It is throttled', 'It is OOMKilled', 'Nothing', 'It moves to another node'], 1, 'Over CPU limit → throttled. Over memory limit → killed.'),
    Q('The HPA shows <unknown> for CPU. What is usually missing?', ['A Service', 'metrics-server or CPU requests', 'A namespace', 'An Ingress'], 1, 'The HPA measures usage against requests.'),
    Q('What does a StatefulSet give each pod?', ['A random name', 'A stable name and its own volume', 'More CPU', 'A public IP'], 1, 'db-0, db-1, each with its own PVC.'),
  ],
  'k8s-scheduling': [
    Q('A node has the taint gpu=true:NoSchedule. Which pods can land there?', ['All pods', 'Only pods with a matching toleration', 'No pods ever', 'Only DaemonSets'], 1, 'A toleration allows it; it does not force it.'),
    Q('When does an init container run?', ['Alongside the app forever', 'To completion, before the app containers start', 'After the app exits', 'Only on failure'], 1, 'Good for waiting on a database or running migrations.'),
    Q('How do you check whether dev-user can delete pods in shop?', ['kubectl get roles', 'kubectl auth can-i delete pods -n shop --as dev-user', 'kubectl describe user', 'kubectl whoami'], 1, 'Test RBAC instead of guessing.'),
  ],
  helm: [
    Q('What is a Helm chart?', ['A dashboard', 'Templates plus default values that render Kubernetes manifests', 'A container image', 'A cluster'], 1, 'One chart, many environments.'),
    Q('How do you preview the YAML a chart will produce?', ['helm install --dry', 'helm template', 'helm status', 'kubectl diff'], 1, 'helm template renders it without installing.'),
    Q('A Helm upgrade broke production. What brings back the previous release?', ['helm delete', 'helm rollback <release> <revision>', 'kubectl apply', 'helm repo update'], 1, 'Every upgrade is a revision you can roll back to.'),
  ],
  'k8s-debug': [
    Q('A pod is in CrashLoopBackOff. Which command shows why the last run died?', ['kubectl get pods', 'kubectl logs <pod> --previous', 'kubectl top', 'kubectl get events -A'], 1, 'The current container may have no logs yet.'),
    Q('A pod is Pending. Where do you look first?', ['kubectl logs', 'The Events in kubectl describe pod', 'The Service', 'The Dockerfile'], 1, 'FailedScheduling says why: requests, taints, selectors or volumes.'),
    Q('What does ImagePullBackOff usually mean?', ['The app crashed', 'Wrong image name or tag, or missing registry credentials', 'Out of memory', 'The node is full'], 1, 'Check the exact name, then imagePullSecrets, then network.'),
  ],
  'k8s-interview': [
    Q('What do resource requests drive?', ['Billing', 'Scheduling decisions', 'Logging', 'Image pulls'], 1, 'Requests decide placement; limits cap usage.'),
    Q('Which workload fits a database with stable identity and storage?', ['Deployment', 'StatefulSet', 'DaemonSet', 'Job'], 1, 'Deployments are for stateless apps.'),
    Q('An Ingress resource exists but nothing routes. What is missing?', ['A namespace', 'An Ingress controller', 'A ConfigMap', 'A PVC'], 1, 'The Ingress is rules; the controller enforces them.'),
  ],
  // ---------- CI/CD ----------
  'devops-toolchain': [
    Q('Which tool turns Java code into a .war or .jar?', ['SonarQube', 'Maven', 'Nexus', 'Grafana'], 1, 'Maven builds; SonarQube checks quality; Nexus stores.'),
    Q('Why store artifacts in Nexus?', ['To make builds faster', 'Build once, deploy the same version everywhere, and roll back', 'To scan code', 'To run tests'], 1, 'Rollback = deploy the previous version.'),
    Q('What can a SonarQube quality gate do?', ['Deploy the app', 'Stop the pipeline when code quality is below the bar', 'Store images', 'Send alerts'], 1, 'A gate that can stop nothing is only a report.'),
  ],
  pipeline: [
    Q('Why tag an artifact with the commit hash?', ['It looks nicer', 'You always know exactly what code is running', 'It is required by Docker', 'It speeds up builds'], 1, 'Build once, deploy many times, trace every version.'),
    Q('What is the difference between continuous delivery and continuous deployment?', ['None', 'Delivery = one click to release; deployment = every green build goes live', 'Deployment needs approval', 'Delivery skips tests'], 1, 'Deployment removes the click.'),
    Q('Which is one of the four DORA metrics?', ['Lines of code', 'Change failure rate', 'Number of developers', 'Test count'], 1, 'Deploy frequency, lead time, change failure rate, time to restore.'),
  ],
  'maven-build': [
    Q('What does mvn package also run first?', ['Nothing', 'validate, compile and test', 'deploy', 'install'], 1, 'Each phase runs every earlier phase.'),
    Q('Where does mvn install put the artifact?', ['target/ only', 'Your local ~/.m2 repository', 'Nexus', 'Tomcat'], 1, 'deploy uploads to Nexus.'),
    Q('What does -SNAPSHOT in a version mean?', ['A release', 'Work in progress that can be re-uploaded', 'A backup', 'A failed build'], 1, 'Releases are immutable; snapshots are not.'),
  ],
  'jenkins-basics': [
    Q('Which trigger starts a build immediately after a push?', ['Poll SCM', 'A webhook', 'Build periodically', 'Manual'], 1, 'Webhooks are instant; polling checks on a schedule.'),
    Q('Which variable holds the build number?', ['$JOB_ID', '$BUILD_NUMBER', '$RUN', '$COUNT'], 1, '$JOB_NAME and $WORKSPACE are other built-ins.'),
    Q('A Jenkins job fails. Where do you look first?', ['The plugin list', 'The Console Output', 'The system log', 'GitHub'], 1, 'The real error is usually near the bottom.'),
  ],
  'jenkins-agents': [
    Q('Why set the controller\'s executors to 0?', ['To save money', 'So builds run on agents, not on the controller', 'To disable Jenkins', 'For backups'], 1, 'The controller schedules; agents build.'),
    Q('A build sits in the queue forever. Likely cause?', ['The code is wrong', 'No online agent has the requested label', 'Disk is full', 'Wrong branch'], 1, 'agent { label \'maven\' } needs an agent with that label.'),
    Q('An agent says mvn: command not found. What is wrong?', ['The controller', 'Maven is not installed on that agent', 'The Jenkinsfile syntax', 'Git'], 1, 'Agents need their own build tools.'),
  ],
  'jenkins-pipeline': [
    Q('Where does the Jenkinsfile live?', ['On the Jenkins server only', 'In the app\'s git repository', 'In Nexus', 'In the Docker image'], 1, 'Versioned and reviewed like code.'),
    Q('How should a pipeline use the Nexus password?', ['Typed in the Jenkinsfile', 'environment { NEXUS = credentials(\'nexus-creds\') }', 'In a comment', 'In the pom'], 1, 'Jenkins credentials keep it out of code and masked in logs.'),
    Q('Which block runs whether the build passes or fails?', ['steps', 'post { always { } }', 'stage', 'agent'], 1, 'Good for test reports and notifications.'),
  ],
  'sonar-nexus-tomcat': [
    Q('Deploying version 1.4.0 to maven-releases a second time fails with 400. Why?', ['Nexus is down', 'Releases are immutable; use a new version', 'Wrong password', 'The war is too big'], 1, 'Bump to 1.4.1, or use -SNAPSHOT while in progress.'),
    Q('What makes the pipeline stop on a failed quality gate?', ['sonar.stop=true', 'waitForQualityGate abortPipeline: true', 'mvn verify', 'post { failure }'], 1, 'Without it, the scan only reports.'),
    Q('Tomcat\'s manager returns 403 during deploy. Likely cause?', ['The war is broken', 'Wrong role (needs manager-script) or IP not allowed', 'Java version', 'Port 8080 closed'], 1, 'Check tomcat-users.xml and context.xml.'),
  ],
  'github-actions': [
    Q('How do you make the deploy job wait for lint and test?', ['Put it last in the file', 'needs: [lint, test]', 'sleep 60', 'A matrix'], 1, 'Jobs run in parallel unless needs orders them.'),
    Q('What is the safest way for Actions to reach AWS?', ['Store access keys as secrets', 'OIDC for temporary credentials', 'Hard-code keys', 'Use the root user'], 1, 'No long-lived keys to leak.'),
    Q('What does a matrix do?', ['Caches files', 'Runs one job for every combination of versions, in parallel', 'Stores secrets', 'Schedules runs'], 1, 'For example Node 20 and 22 on Linux and Windows.'),
  ],
  'deploy-strategies': [
    Q('Which strategy gives an instant switch and instant rollback?', ['Rolling', 'Blue-green', 'Recreate', 'Canary'], 1, 'At the cost of double capacity during the release.'),
    Q('What does a canary release do?', ['Replaces everything at once', 'Sends a small share of real traffic to the new version first', 'Tests in staging only', 'Deploys at night'], 1, 'Small blast radius; promote on good metrics.'),
    Q('What do feature flags separate?', ['Dev and prod', 'Deploying code from releasing it to users', 'Frontend and backend', 'Tests and builds'], 1, 'Turn a feature on gradually, and off instantly.'),
  ],
  gitops: [
    Q('In GitOps, how does a change reach the cluster?', ['CI runs kubectl apply', 'The cluster pulls the desired state from git', 'Someone SSHs in', 'Helm on a laptop'], 1, 'CI never needs cluster admin credentials.'),
    Q('Someone edits a Deployment by hand. What does Argo CD with selfHeal do?', ['Keeps the change', 'Reverts it to what git says', 'Deletes the Deployment', 'Sends an email only'], 1, 'If it is not in git, it does not stay.'),
    Q('How do you roll back in GitOps?', ['kubectl rollout undo', 'git revert in the config repo', 'Delete the namespace', 'Restart Argo CD'], 1, 'Same path as every change, fully recorded.'),
  ],
  'devsecops-eks': [
    Q('What makes a security scan part of DevSecOps rather than just a report?', ['It runs weekly', 'It can fail the build', 'It emails a PDF', 'It runs in production'], 1, 'For example trivy --exit-code 1 on critical findings.'),
    Q('How much access should Jenkins get to the EKS cluster?', ['cluster-admin', 'Edit rights in one namespace only', 'Read-only everywhere', 'The node SSH key'], 1, 'Least privilege, checked with kubectl auth can-i.'),
    Q('Why check that the AWS load balancer is gone before terraform destroy?', ['It is free', 'Kubernetes created it, so it is not in Terraform state', 'Terraform deletes it first', 'It blocks DNS'], 1, 'Delete the namespace first, then destroy.'),
  ],
  'cicd-interview': [
    Q('A test fails randomly. What should you not do?', ['Reproduce it', 'Retry it forever and move on', 'Quarantine it with a ticket', 'Fix the cause'], 1, 'Flaky tests destroy trust in the pipeline.'),
    Q('What is the safe order for a database schema change?', ['Drop, then add', 'Expand → migrate code → backfill → contract', 'Change everything at once', 'Contract first'], 1, 'Each step works with both old and new code.'),
    Q('Should pull requests from forks get your secrets?', ['Yes', 'No', 'Only on weekends', 'Only AWS keys'], 1, 'Anyone can open a fork PR and print the secrets.'),
  ],
};
