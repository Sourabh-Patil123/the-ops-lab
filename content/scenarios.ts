// Interactive incident stories. Each stage has one best move; other moves show what they reveal and cost minutes.
export type Choice = { label: string; out: string; note: string; cost: number; best?: boolean };
export type Stage = { situation: string; choices: Choice[] };
export type Scenario = { id: string; topic: string; title: string; level: 'Beginner' | 'Intermediate' | 'Advanced'; time: string; alert: string; stages: Stage[]; root: string; fix: string; prevent: string[]; lesson?: [string, string] };

export const SCENARIOS: Scenario[] = [
  {
    id: 'disk-full', topic: 'linux', title: 'The server that ran out of space', level: 'Beginner', time: '03:10',
    alert: 'PAGE: orders-api returning 500s. App log: "No space left on device".',
    stages: [
      { situation: 'You SSH into the server. Where do you look first?', choices: [
        { label: 'df -h', best: true, cost: 1, out: 'Filesystem  Size  Used Avail Use% Mounted on\n/dev/xvda1   50G   50G     0 100% /\n/dev/xvdb   200G   12G  188G   6% /data', note: 'Right: the root filesystem is 100% full. Now find what filled it.' },
        { label: 'Restart the app', cost: 6, out: 'systemctl restart orders-api\n… orders-api started, then failed: write /tmp/session: no space left on device', note: 'A restart cannot fix a full disk. Measure before you act.' },
        { label: 'top', cost: 3, out: 'load average: 0.42  %Cpu: 3.1 us  MiB Mem: 7821 total, 5210 free', note: 'CPU and memory are fine. The error message already pointed at disk.' },
      ] },
      { situation: '/ is full. How do you find what is using the space?', choices: [
        { label: 'sudo du -xh / --max-depth=1 | sort -h | tail', best: true, cost: 2, out: '1.1G  /usr\n2.3G  /home\n44G   /var\n50G   /', note: '/var holds 44G. Drill down: /var/log is the usual suspect.' },
        { label: 'ls -la /', cost: 2, out: 'drwxr-xr-x  bin  boot  dev  etc  home  var …', note: 'ls does not show directory sizes. Use du.' },
        { label: 'Delete /tmp/*', cost: 4, out: 'freed 180M … disk 99% again within a minute', note: 'Tiny win, wrong place. Find the real consumer.' },
      ] },
      { situation: 'du shows /var/log/orders/app.log is 41G. You run rm on it, but df still says 100%. Why?', choices: [
        { label: 'sudo lsof +L1', best: true, cost: 2, out: 'COMMAND   PID  USER  FD  SIZE/OFF  NLINK NAME\norders-ap 812  app   3w  44023M    0     /var/log/orders/app.log (deleted)', note: 'The running app still holds the deleted file open, so the space is not freed until the process lets go.' },
        { label: 'Reboot the server', cost: 10, out: 'Server rebooting… back after 8 minutes. Disk 12%.', note: 'It works but costs a full outage. There is a gentler way.' },
        { label: 'Run rm again', cost: 2, out: 'rm: cannot remove: No such file or directory', note: 'The name is already gone; the open file handle is the problem.' },
      ] },
      { situation: 'The app (PID 812) still holds the 41G deleted file. How do you free the space safely?', choices: [
        { label: 'Truncate it via the process: : > /proc/812/fd/3', best: true, cost: 1, out: 'df -h /\n/dev/xvda1  50G  9.1G  41G  19% /', note: 'Space freed with no restart. Next time truncate (: > app.log) instead of rm.' },
        { label: 'systemctl restart orders-api', cost: 2, out: 'orders-api restarted. df: 19% used.', note: 'Also fine: restarting releases the handle, with a few seconds of blip.' },
        { label: 'kill -9 812', cost: 5, out: 'Killed. In-flight orders lost; systemd restarted it 10s later.', note: 'Works, but a hard kill drops in-flight requests. Prefer a clean restart.' },
      ] },
    ],
    root: 'Debug logging was left on after a release, and app.log had no rotation, so it grew to 41G and filled the root disk.',
    fix: 'Freed the space by truncating the open file, then turned debug logging off.',
    prevent: ['Add a logrotate rule (daily, rotate 7, compress, copytruncate).', 'Alert on disk usage above 80%.', 'Put logs on their own volume, not /.'],
    lesson: ['linux', 'linux-interview'],
  },
  {
    id: 'svc-timeout', topic: 'networking', title: 'The service that could not reach the database', level: 'Intermediate', time: '11:40',
    alert: 'New payments service is up but every request fails: "dial tcp 10.0.3.25:5432: i/o timeout".',
    stages: [
      { situation: 'A timeout to 10.0.3.25:5432. What do you check first?', choices: [
        { label: 'nc -zv 10.0.3.25 5432 (from the app host)', best: true, cost: 2, out: 'nc: connect to 10.0.3.25 port 5432 (tcp) timed out', note: 'Reproduced from the app host. A timeout (not "refused") usually means packets are being dropped by a firewall or route.' },
        { label: 'dig db.internal', cost: 2, out: 'db.internal.  60  IN  A  10.0.3.25', note: 'DNS is fine: the error already shows the IP. Test the connection itself.' },
        { label: 'Restart the database', cost: 8, out: 'Database restarted. Other services had 2 minutes of errors. Payments still times out.', note: 'Risky and unrelated: other services were reaching the database fine.' },
      ] },
      { situation: 'Timed out, not refused. Other services reach the database fine. What differs about the payments service?', choices: [
        { label: 'Check the database security group inbound rules', best: true, cost: 2, out: 'sg-db inbound:\n  5432  from sg-orders\n  5432  from sg-users', note: 'There it is: the payments service security group is not allowed in.' },
        { label: 'ping 10.0.3.25', cost: 2, out: '100% packet loss', note: 'ICMP is often blocked anyway, so this proves little. Check the firewall rules for port 5432.' },
        { label: 'traceroute 10.0.3.25', cost: 3, out: '1 10.0.1.1  0.4ms\n2 * * *\n3 * * *', note: 'Shows traffic dies after the router, which hints at a filter. The security group is the direct check.' },
      ] },
      { situation: 'sg-db does not allow sg-payments. What is the right fix?', choices: [
        { label: 'Add inbound 5432 from sg-payments to sg-db', best: true, cost: 2, out: 'nc -zv 10.0.3.25 5432\nConnection to 10.0.3.25 5432 port [tcp/postgresql] succeeded!', note: 'Least privilege: only the payments service on only the database port.' },
        { label: 'Allow 0.0.0.0/0 on all ports', cost: 6, out: 'Works… and the security review flags the database as open to the whole network.', note: 'Never open a database broadly. Reference the client security group instead.' },
      ] },
    ],
    root: 'The payments service was deployed with a new security group that was never added to the database security group, so its packets were silently dropped.',
    fix: 'Added an inbound rule for port 5432 from sg-payments to sg-db.',
    prevent: ['Define security group rules in Terraform alongside the service.', 'Add a connectivity check to the deploy smoke test.', 'Remember: timeout = dropped (firewall), refused = nothing listening.'],
    lesson: ['networking', 'net-interview'],
  },
  {
    id: 'force-push', topic: 'git', title: 'The release branch that lost a day of work', level: 'Intermediate', time: '16:25',
    alert: 'Slack: "Where did my commits go?? main is missing everything since yesterday. Release is at 18:00."',
    stages: [
      { situation: 'Commits vanished from main. What do you check first?', choices: [
        { label: 'git fetch && git log --oneline origin/main -5', best: true, cost: 2, out: 'a91c2e0 (origin/main) fix typo in readme\n3b77d1f release 2.3\n…', note: 'origin/main jumped back to an old history plus one new commit: classic accidental force push.' },
        { label: 'Ask everyone to push again', cost: 6, out: 'Three people push… two get conflicts, one overwrites another fix.', note: 'Chaos. Find out what happened first.' },
        { label: 'Revert the latest commit', cost: 4, out: 'Reverted "fix typo". Missing commits are still missing.', note: 'Revert undoes a commit; it does not bring back commits that were removed from history.' },
      ] },
      { situation: 'Someone force-pushed main from an old local copy. Where can you find the lost commits?', choices: [
        { label: 'git reflog (on a machine that had the latest main)', best: true, cost: 2, out: 'e4f09ab HEAD@{2}: pull: Fast-forward\n…\ne4f09ab = the last good main with all 14 commits', note: 'The reflog records where your branches pointed. Any teammate who pulled recently has the good commit.' },
        { label: 'Restore from yesterday\'s backup', cost: 8, out: 'Backup restore requested… ETA 2 hours.', note: 'Too slow. Git is distributed: the commits still exist on other clones.' },
      ] },
      { situation: 'e4f09ab is the last good main. How do you restore it safely?', choices: [
        { label: 'git push --force-with-lease origin e4f09ab:main, then cherry-pick a91c2e0', best: true, cost: 2, out: 'main restored (14 commits back) + the readme fix re-applied. CI green.', note: 'force-with-lease refuses if someone pushed in between, so you do not clobber new work.' },
        { label: 'git push --force origin e4f09ab:main', cost: 3, out: 'Restored, but a teammate\'s push from a minute ago is now lost too.', note: 'Plain --force can repeat the same accident. Use --force-with-lease.' },
      ] },
    ],
    root: 'A developer ran git push --force from an outdated local main, which replaced the remote history.',
    fix: 'Found the last good commit in a teammate\'s reflog and restored main with --force-with-lease.',
    prevent: ['Protect main: block force pushes and require pull requests.', 'Use --force-with-lease, never plain --force.', 'Alias git push --force to the safe version.'],
    lesson: ['git', 'git-interview'],
  },
  {
    id: 'oom-loop', topic: 'docker', title: 'The container that kept dying', level: 'Beginner', time: '09:05',
    alert: 'Monitoring: "report-worker restarted 23 times in the last hour".',
    stages: [
      { situation: 'The container keeps restarting. First move?', choices: [
        { label: 'docker ps -a --filter name=report-worker', best: true, cost: 1, out: 'CONTAINER ID  IMAGE           STATUS\n7c1e…         report:1.8      Exited (137) 4 seconds ago', note: 'Exit code 137 = killed by SIGKILL (128 + 9). Very often that means out of memory.' },
        { label: 'docker rm -f and run it again', cost: 4, out: 'Fresh container… exits again after 90 seconds.', note: 'Recreating hides the evidence. Look at why it exits.' },
        { label: 'docker images', cost: 2, out: 'report  1.8  …  412MB', note: 'The image is fine. Look at the container\'s exit status.' },
      ] },
      { situation: 'Exit code 137. How do you confirm the cause?', choices: [
        { label: 'docker inspect -f "{{.State.OOMKilled}}" report-worker', best: true, cost: 1, out: 'true', note: 'Confirmed: the kernel killed it for exceeding its memory limit.' },
        { label: 'docker logs report-worker', cost: 2, out: '…loading 1,200,000 rows into memory\n(no error, output just stops)', note: 'Useful clue, but an OOM kill leaves no error in the app log. inspect says it for sure.' },
      ] },
      { situation: 'It is OOMKilled. What do you look at next?', choices: [
        { label: 'docker stats report-worker', best: true, cost: 2, out: 'NAME           MEM USAGE / LIMIT    MEM %\nreport-worker  498MiB / 512MiB      97%', note: 'It climbs to the 512MiB limit loading the whole report into memory.' },
        { label: 'Remove the memory limit', cost: 5, out: 'Worker now eats 3.4GB and the host starts swapping; the API slows down.', note: 'Removing limits moves the problem to every other container on the host.' },
      ] },
      { situation: 'Version 1.8 loads all 1.2M rows at once. Best fix?', choices: [
        { label: 'Roll back to 1.7 now, fix 1.8 to stream rows in batches', best: true, cost: 2, out: 'report:1.7 running, memory steady at 180MiB. Patch 1.8.1 streams in 10k batches.', note: 'Stop the bleeding first, then fix the real cause.' },
        { label: 'Raise the limit to 2g and move on', cost: 3, out: 'Stable today… until the data doubles next month.', note: 'Buys time but leaves the unbounded memory growth in place.' },
      ] },
    ],
    root: 'Release 1.8 loaded the whole dataset into memory, exceeding the 512MiB container limit, so the kernel OOM-killed it (exit 137) and the restart policy looped.',
    fix: 'Rolled back to 1.7, then shipped 1.8.1 which streams rows in batches.',
    prevent: ['Alert on container restarts and memory near its limit.', 'Load-test with production-sized data.', 'Know your exit codes: 137 = SIGKILL/OOM, 143 = SIGTERM.'],
    lesson: ['docker', 'docker-interview'],
  },
  {
    id: 'checkout-502', topic: 'kubernetes', title: '2 AM: checkout returns 502s', level: 'Intermediate', time: '02:04',
    alert: 'PAGE: checkout error rate 38%. Ingress returning 502 Bad Gateway. A deploy went out at 01:52.',
    stages: [
      { situation: 'Ingress says 502: the backend is not answering. What do you check first?', choices: [
        { label: 'kubectl get pods -l app=checkout', best: true, cost: 1, out: 'NAME                        READY  STATUS             RESTARTS\ncheckout-7d9f8-2xkq9        0/1    CrashLoopBackOff   6\ncheckout-7d9f8-h4m1z        0/1    CrashLoopBackOff   6\ncheckout-5c4b1-q8wpl        1/1    Running            0', note: 'New pods (7d9f8) crash; one old pod (5c4b1) is still serving, which is why it is 38% and not 100%.' },
        { label: 'Restart the ingress controller', cost: 7, out: 'All sites blip for 30 seconds. Checkout still 502.', note: 'The ingress is the messenger. Check the backend pods.' },
        { label: 'kubectl get nodes', cost: 2, out: 'All 4 nodes Ready.', note: 'Nodes are fine. Look at the checkout pods.' },
      ] },
      { situation: 'New pods are in CrashLoopBackOff. How do you see why they crash?', choices: [
        { label: 'kubectl logs checkout-7d9f8-2xkq9 --previous', best: true, cost: 2, out: 'config: required env PAYMENT_API_URL is not set\npanic: invalid configuration', note: '--previous shows the log of the crashed run. The app needs PAYMENT_API_URL.' },
        { label: 'kubectl logs checkout-7d9f8-2xkq9', cost: 2, out: '(empty: container is waiting to restart)', note: 'The current container has not started yet. Use --previous for the crashed one.' },
        { label: 'kubectl delete pod checkout-7d9f8-2xkq9', cost: 3, out: 'New pod created… CrashLoopBackOff again.', note: 'Deleting a pod just recreates the same broken pod.' },
      ] },
      { situation: 'The new release needs PAYMENT_API_URL, which is not in the ConfigMap yet. Users are failing now. What do you do?', choices: [
        { label: 'kubectl rollout undo deployment/checkout', best: true, cost: 2, out: 'deployment.apps/checkout rolled back\nAll 3 pods Running (5c4b1). Error rate 0.2%.', note: 'Mitigate first: roll back to the working version, then fix the config calmly.' },
        { label: 'kubectl edit configmap and add the value by hand', cost: 5, out: 'Value added, but pods do not pick up ConfigMap env changes until restarted… 6 more minutes of errors.', note: 'A rushed hand edit at 2 AM is risky and not in git. Roll back first.' },
      ] },
      { situation: 'Service is healthy again. How do you ship the release properly?', choices: [
        { label: 'Add PAYMENT_API_URL to the ConfigMap in git, then redeploy', best: true, cost: 2, out: 'PR merged → ConfigMap updated → rollout 3/3 Ready. Error rate normal.', note: 'Config and code ship together through the pipeline.' },
        { label: 'Redeploy the same release and hope', cost: 6, out: 'CrashLoopBackOff again. Rolling back… again.', note: 'Nothing changed, so the result does not change.' },
      ] },
    ],
    root: 'Release 2.4 required a new env var, PAYMENT_API_URL, but the ConfigMap change was never merged, so new pods crashed at startup.',
    fix: 'Rolled back with kubectl rollout undo, then shipped the ConfigMap and the release together.',
    prevent: ['Validate required config in CI before deploy.', 'Readiness probes plus maxUnavailable: 0 so broken pods never take traffic.', 'Canary deploys with automatic rollback on error rate.'],
    lesson: ['kubernetes', 'k8s-debug'],
  },
  {
    id: 'ci-red', topic: 'cicd', title: 'Main is red and nobody can merge', level: 'Beginner', time: '10:30',
    alert: 'Every pull request fails CI since this morning with "npm ERR! code ERESOLVE". It works on everyone\'s laptop.',
    stages: [
      { situation: 'CI fails at install, laptops are fine. What do you look at first?', choices: [
        { label: 'Open the failing CI log and compare with the last green run', best: true, cost: 2, out: 'Last green: installed chart-lib@4.2.1\nToday:      resolving chart-lib@5.0.0 … ERESOLVE peer react@19 required', note: 'CI resolved a new major version of chart-lib that laptops do not have.' },
        { label: 'Re-run the job', cost: 3, out: 'Same failure.', note: 'Not flaky: it fails every time. Read the log.' },
        { label: 'Disable the install step cache', cost: 3, out: 'Same failure, and now slower.', note: 'The cache is not the cause; dependency resolution is.' },
      ] },
      { situation: 'Why does CI pick 5.0.0 but laptops have 4.2.1?', choices: [
        { label: 'Check whether package-lock.json is committed', best: true, cost: 2, out: 'git ls-files package-lock.json\n(nothing)\n.gitignore: package-lock.json', note: 'The lockfile is ignored, so CI resolves "^latest compatible" fresh every time while laptops keep their old lock.' },
        { label: 'Upgrade everyone\'s laptops to chart-lib 5', cost: 5, out: 'Laptops now fail too. React 19 upgrade needed first.', note: 'That spreads the break instead of fixing it.' },
      ] },
      { situation: 'The lockfile is not in git. Best fix?', choices: [
        { label: 'Commit package-lock.json, pin chart-lib ^4, use npm ci in CI', best: true, cost: 2, out: 'CI: npm ci → installed chart-lib@4.2.1 → tests pass. Main is green.', note: 'npm ci installs exactly what the lockfile says, so CI and laptops match.' },
        { label: 'Add --legacy-peer-deps to CI only', cost: 4, out: 'Green… with a chart library that crashes at runtime against React 18.', note: 'Silencing the resolver hides a real incompatibility.' },
      ] },
    ],
    root: 'package-lock.json was git-ignored, so CI resolved a new major release (chart-lib 5) that needs React 19, while laptops kept the old locked version.',
    fix: 'Committed the lockfile, pinned the major version and switched CI to npm ci.',
    prevent: ['Always commit lockfiles.', 'Use npm ci (not npm install) in CI.', 'Let Renovate/Dependabot open PRs for upgrades instead of surprise drift.'],
    lesson: ['cicd', 'pipeline'],
  },
  {
    id: 'alb-503', topic: 'aws', title: 'The website that went down after the AMI update', level: 'Intermediate', time: '14:15',
    alert: 'Uptime check: shop.example.com returns 503 Service Unavailable. The Auto Scaling group finished an instance refresh at 14:02.',
    stages: [
      { situation: '503 from the load balancer. Where do you look first?', choices: [
        { label: 'Target group → Targets tab', best: true, cost: 2, out: 'i-0a1…  unhealthy  Health checks failed with these codes: [404]\ni-0b7…  unhealthy  Health checks failed with these codes: [404]\ni-0c3…  unhealthy  Health checks failed with these codes: [404]', note: '503 = no healthy targets. The instances answer, but the health check path returns 404.' },
        { label: 'Reboot the instances', cost: 6, out: 'Rebooted. Still unhealthy, now with 3 extra minutes of downtime.', note: 'They are running fine; the health check itself fails.' },
        { label: 'Check the Route 53 record', cost: 2, out: 'shop.example.com  ALIAS  → shop-alb-…elb.amazonaws.com', note: 'DNS correctly points at the load balancer, which is the one returning 503.' },
      ] },
      { situation: 'Health checks get 404. What do you check?', choices: [
        { label: 'Compare the health check path with what the new app serves', best: true, cost: 2, out: 'Target group health check: GET /health\ncurl localhost/health → 404\ncurl localhost/healthz → 200 {"ok":true}', note: 'The new build renamed /health to /healthz.' },
        { label: 'Open port 80 to 0.0.0.0/0 on the instances', cost: 4, out: 'No change: the ALB already reaches the instances (it gets 404s back).', note: 'A 404 proves the network path works. The problem is the path, not the port.' },
      ] },
      { situation: 'The new image serves /healthz. Fastest safe fix?', choices: [
        { label: 'Update the target group health check to /healthz', best: true, cost: 2, out: 'Targets: healthy, healthy, healthy. shop.example.com → 200.', note: 'Then also add /health back as an alias in the app so both work.' },
        { label: 'Roll the ASG back to the old AMI', cost: 5, out: 'Instance refresh back… 9 minutes until healthy.', note: 'Valid, but slower than a one-line health check change.' },
      ] },
    ],
    root: 'The new AMI shipped an app version that moved the health endpoint from /health to /healthz, so every target failed the ALB health check and the ALB had nothing healthy to send traffic to.',
    fix: 'Pointed the target group health check at /healthz and added /health back in the app.',
    prevent: ['Keep health check paths stable and covered by a test.', 'Instance refresh with a minimum healthy percentage of 100% and checkpoints.', 'Alarm on UnHealthyHostCount > 0.'],
    lesson: ['networking', 'load-balancers'],
  },
  {
    id: 'tf-destroy', topic: 'terraform', title: 'The plan that wanted to delete production', level: 'Advanced', time: '15:50',
    alert: 'PR review: "Refactor: move database into modules/db". The CI plan output says: Plan: 1 to add, 0 to change, 1 to destroy.',
    stages: [
      { situation: 'A pure refactor should change nothing, but the plan destroys something. What do you do first?', choices: [
        { label: 'Read which resource is destroyed and why', best: true, cost: 2, out: '# aws_db_instance.main will be destroyed\n  (because aws_db_instance.main is not in configuration)\n# module.db.aws_db_instance.this will be created', note: 'Terraform sees a new address, not a move. It would delete the production database and create an empty one.' },
        { label: 'Approve: it is just a refactor', cost: 20, out: 'Production database deleted. Restoring from snapshot… 47 minutes of downtime.', note: 'Always read destroys in a plan. This is the incident everyone fears.' },
      ] },
      { situation: 'The database moved from aws_db_instance.main to module.db.aws_db_instance.this. How do you tell Terraform?', choices: [
        { label: 'Add a moved block', best: true, cost: 2, out: 'moved {\n  from = aws_db_instance.main\n  to   = module.db.aws_db_instance.this\n}\n\nPlan: 0 to add, 0 to change, 0 to destroy.', note: 'moved tells Terraform it is the same object at a new address. Reviewed in the PR, no manual state surgery.' },
        { label: 'terraform state rm then import', cost: 5, out: 'Works, but done by hand outside the PR, and a typo here can orphan the database.', note: 'Possible, but moved blocks are safer and reviewable.' },
      ] },
      { situation: 'Plan is now clean. How do you make sure this can never delete the database by accident?', choices: [
        { label: 'Add lifecycle { prevent_destroy = true } and deletion_protection', best: true, cost: 2, out: 'Any plan that would destroy module.db now errors out before apply.', note: 'Two safety nets: one in Terraform, one in AWS itself.' },
        { label: 'Tell the team to be careful', cost: 3, out: 'Noted… until next time.', note: 'Hope is not a control. Encode the guardrail.' },
      ] },
    ],
    root: 'Moving a resource into a module changes its address. Without a moved block Terraform plans to destroy the old address and create a new resource, which for a database means data loss.',
    fix: 'Added a moved block (plan: 0 changes) and prevent_destroy plus deletion protection.',
    prevent: ['Fail CI if a plan destroys protected resources.', 'prevent_destroy on stateful resources.', 'Use moved blocks for every rename or module refactor.'],
    lesson: ['terraform', 'tf-state'],
  },
  {
    id: 'slow-search', topic: 'observability', title: 'Fast on average, slow for real users', level: 'Advanced', time: '19:20',
    alert: 'SLO burn-rate alert: shop-api latency SLO (95% of requests < 300ms) burning 14x. Average latency looks normal at 120ms.',
    stages: [
      { situation: 'Averages look fine but the SLO burns. What do you open first?', choices: [
        { label: 'p99 latency broken down by route', best: true, cost: 2, out: 'route            p50     p99\n/products        80ms    190ms\n/cart            60ms    150ms\n/search          110ms   4.8s   ← since 18:40', note: 'Averages hid it: /search has a terrible tail since 18:40.' },
        { label: 'CPU dashboard for all pods', cost: 3, out: 'CPU 35% across pods, flat.', note: 'Resource use is normal. Look at the symptom by route.' },
        { label: 'Scale the API to 20 pods', cost: 5, out: '20 pods… /search p99 still 4.8s.', note: 'Scaling does not help when each request waits on something slow.' },
      ] },
      { situation: '/search p99 jumped at 18:40. How do you see where the time goes?', choices: [
        { label: 'Open a slow trace (exemplar) for /search', best: true, cost: 2, out: 'GET /search  4.71s\n├─ auth            6ms\n├─ cache.get       2ms (miss)\n└─ db.query products_search  4.66s', note: 'Almost all the time is one database query.' },
        { label: 'grep the logs for "error"', cost: 3, out: '0 errors on /search.', note: 'Slow is not an error, so error logs stay quiet. Traces show time.' },
      ] },
      { situation: 'The products_search query takes 4.6s since 18:40. What happened at 18:40?', choices: [
        { label: 'Check deploy and migration history around 18:40', best: true, cost: 2, out: '18:38  migration 0142: rebuild products table (dropped and recreated indexes)\nEXPLAIN: Seq Scan on products (rows=2.1M)', note: 'The migration recreated the table but forgot the index on name, so every search scans 2.1M rows.' },
        { label: 'Restart the database', cost: 6, out: 'Restarted. Queries still 4.6s, plus 1 minute of full outage.', note: 'The query plan is the problem, not the server state.' },
      ] },
      { situation: 'The name index is missing. Fix?', choices: [
        { label: 'CREATE INDEX CONCURRENTLY on products(name)', best: true, cost: 3, out: 'Index built in 2m10s without locking writes.\n/search p99: 210ms. Burn rate back under 1.', note: 'CONCURRENTLY avoids locking the table while the index builds.' },
        { label: 'CREATE INDEX (plain)', cost: 6, out: 'Table locked for writes for 2 minutes: checkout fails meanwhile.', note: 'Fixes it, but blocks writes on a busy table. Use CONCURRENTLY.' },
      ] },
    ],
    root: 'Migration 0142 rebuilt the products table without its name index, so /search did a full table scan. Averages stayed low because other routes are fast; only p99 per route showed it.',
    fix: 'Recreated the index concurrently; /search p99 dropped from 4.8s to 210ms.',
    prevent: ['Alert on per-route p99 and SLO burn rate, not averages.', 'Run EXPLAIN checks on critical queries in CI after migrations.', 'Annotate deploys and migrations on Grafana dashboards.'],
    lesson: ['observability', 'logs-traces'],
  },
  {
    id: 'https-redirect', topic: 'linux', title: 'The nginx config that broke every page', level: 'Beginner', time: '18:05',
    alert: 'Users report "This site can\'t be reached" right after you copied a new nginx.conf onto the web servers and restarted nginx. Plain http:// links now jump to https:// and fail.',
    stages: [
      { situation: 'The site was fine before the new config. What do you check first?', choices: [
        { label: 'curl -I http://localhost', best: true, cost: 1, out: 'HTTP/1.1 301 Moved Permanently\nServer: nginx\nLocation: https://shop.example.com/', note: 'nginx answers, but every request is redirected to https://. Now check whether HTTPS actually works.' },
        { label: 'Reboot the server', cost: 6, out: 'Server back after 4 minutes. Same error.', note: 'The config is the same after a reboot, so the problem is the same too.' },
        { label: 'yum reinstall -y nginx', cost: 4, out: 'Reinstalled. Your custom nginx.conf is still in place. Same error.', note: 'Reinstalling does not replace your config file. Look at what nginx is actually doing.' },
      ] },
      { situation: 'Everything is redirected to https://. Does HTTPS work?', choices: [
        { label: 'curl -I https://localhost', best: true, cost: 1, out: 'curl: (7) Failed to connect to localhost port 443: Connection refused', note: 'Nothing is listening on 443. There is no certificate or HTTPS server block, so the redirect sends everyone to a dead end.' },
        { label: 'Open port 443 in the security group', cost: 3, out: 'Port 443 open. Still "Connection refused".', note: 'Opening the firewall does not help when no program is listening on 443.' },
      ] },
      { situation: 'The new config redirects to HTTPS, but HTTPS is not set up. What is the right fix now?', choices: [
        { label: 'Remove the redirect block, then nginx -t and reload', best: true, cost: 2, out: '$ sudo vi /etc/nginx/nginx.conf   (delete: return 301 https://$host$request_uri;)\n$ sudo nginx -t\nsyntax is ok\n$ sudo systemctl reload nginx\n$ curl -I http://localhost\nHTTP/1.1 200 OK', note: 'The site works over HTTP again. Add the redirect back only after a certificate is installed and https:// works.' },
        { label: 'Restore nginx.conf.bak', cost: 2, out: '$ sudo cp nginx.conf.bak nginx.conf && sudo systemctl reload nginx\nHTTP/1.1 200 OK', note: 'Also fine: that is exactly why you back up before editing. Then fix the new config properly.' },
        { label: 'Edit and restart without testing', cost: 5, out: 'Job for nginx.service failed: a missing } from your edit. Site fully down.', note: 'Always run nginx -t before restarting or reloading.' },
      ] },
      { situation: 'HTTP works again. How do you add HTTPS properly?', choices: [
        { label: 'Get a certificate, add a 443 server block, test, then add the redirect', best: true, cost: 2, out: '1. Certificate: ACM on the load balancer, or certbot on the server\n2. server { listen 443 ssl; ssl_certificate ... }\n3. curl -I https://shop.example.com  → 200\n4. Only now: redirect http → https', note: 'Order matters: HTTPS first, redirect last. On AWS the easiest path is an ACM certificate on the load balancer.' },
        { label: 'Add the redirect back and hope', cost: 6, out: 'Site broken again.', note: 'Nothing changed, so the result does not change.' },
      ] },
    ],
    root: 'The copied nginx.conf contained an HTTP-to-HTTPS redirect (return 301 https://...), but the server had no certificate and nothing listening on port 443, so every visitor was redirected to a page that could not load.',
    fix: 'Removed the redirect (or restored the .bak), tested with nginx -t and reloaded. HTTPS will be added before the redirect returns.',
    prevent: ['Back up configs before editing (cp nginx.conf nginx.conf.bak).', 'Run nginx -t before every restart or reload.', 'Only redirect to HTTPS after https:// works end to end.'],
    lesson: ['linux', 'packages-web'],
  },
  {
    id: 'asg-unhealthy', topic: 'aws', title: 'Auto scaling keeps replacing new servers', level: 'Intermediate', time: '20:40',
    alert: 'You built the app tier: AMI → launch template → Auto Scaling group (app subnets 1 and 2) behind the internal load balancer, scaling at 70% CPU. The group launches instances, marks them unhealthy and terminates them, again and again. The site returns 503.',
    stages: [
      { situation: 'Instances launch and then get terminated. Where do you look first?', choices: [
        { label: 'ASG → Activity history', best: true, cost: 2, out: 'Terminating EC2 instance i-0c3…: an Elastic Load Balancing health check failed.\nLaunching a new EC2 instance: i-0d9…', note: 'The ASG replaces instances because the LOAD BALANCER says they are unhealthy, not because EC2 failed.' },
        { label: 'Raise the max capacity to 10', cost: 4, out: 'Now 10 instances get launched and terminated in a loop. Bill going up.', note: 'More copies of a broken server is still broken.' },
        { label: 'Delete and recreate the ASG', cost: 6, out: 'Same loop with the new group.', note: 'The group is doing its job. Find out why the health check fails.' },
      ] },
      { situation: 'The load balancer health check fails. What do you check?', choices: [
        { label: 'Target group → Targets → health status reason', best: true, cost: 2, out: 'i-0d9…  unhealthy  Health checks failed: Request timed out', note: '"Timed out" (not a 404) means the check never reached the app: a network or security group problem, or the app is not running.' },
        { label: 'Check CloudWatch CPU', cost: 2, out: 'CPU 2%.', note: 'CPU is not the issue; the instances barely live long enough to do anything.' },
      ] },
      { situation: 'Health checks time out. What is most likely wrong?', choices: [
        { label: 'Compare the app security group with the load balancer\'s', best: true, cost: 2, out: 'App SG inbound: 22 from bastion-sg\n(no rule for 8080 from the internal LB security group)', note: 'The launch template uses the app security group, which never allowed the load balancer in on the app port.' },
        { label: 'SSH in and run systemctl status', cost: 3, out: 'app.service active (running), listening on 8080. curl localhost:8080/health → 200', note: 'Useful: the app itself is fine. So the problem is between the load balancer and the instance.' },
      ] },
      { situation: 'The app security group does not allow the load balancer. Fix it?', choices: [
        { label: 'Allow port 8080 from the internal LB\'s security group', best: true, cost: 2, out: 'Targets: healthy, healthy. ASG activity: no more terminations. Site returns 200.', note: 'Reference the LB security group instead of IP ranges: it stays correct when the LB\'s IPs change.' },
        { label: 'Allow all traffic from 0.0.0.0/0', cost: 4, out: 'Healthy… and the app tier is now open to the whole internet path.', note: 'It works, but private app servers should only accept the load balancer.' },
      ] },
    ],
    root: 'The launch template attached the app security group, which only allowed SSH. The internal load balancer could not reach port 8080, so every health check timed out and the Auto Scaling group kept terminating "unhealthy" instances and launching new ones.',
    fix: 'Added an inbound rule on the app security group: port 8080 from the internal load balancer\'s security group.',
    prevent: ['Before building the ASG, launch one instance from the AMI and check it behind the target group.', 'Set a health check grace period so new instances have time to boot.', 'Alarm on UnHealthyHostCount and on ASG launch/terminate loops.'],
    lesson: ['aws', 'ec2-s3-iam'],
  },
  {
    id: 'mvn-not-found', topic: 'cicd', title: 'The pipeline that worked yesterday', level: 'Beginner', time: '09:40',
    alert: 'Every build fails at the first Maven stage since a new Jenkins agent was added last night: "mvn: command not found". Builds on the old agent still pass.',
    stages: [
      { situation: 'Only some builds fail. What do you check first?', choices: [
        { label: 'Open the failed build\'s console log and see which agent it ran on', best: true, cost: 2, out: 'Running on agent-linux-3 in /home/jenkins/agent/workspace/shop\n+ mvn compile\n/home/jenkins/agent/workspace/shop@tmp/script.sh: line 1: mvn: command not found', note: 'Every failed build ran on the new agent-linux-3. The passing ones ran on agent-linux-1.' },
        { label: 'Reinstall Maven on the Jenkins controller', cost: 4, out: 'Maven reinstalled on the controller. Builds still fail.', note: 'Builds run on agents, not the controller. The tools must be on the agent that runs the stage.' },
        { label: 'Restart Jenkins', cost: 5, out: 'Jenkins restarted, queue lost, same failure.', note: 'Nothing about the agent changed. Read the log first.' },
      ] },
      { situation: 'The new agent has the same label "maven" but fails. What do you check on it?', choices: [
        { label: 'SSH in as the jenkins user: which mvn; java -version', best: true, cost: 2, out: '[jenkins@agent-linux-3 ~]$ which mvn\n/usr/bin/which: no mvn in (/usr/local/bin:/usr/bin)\n[jenkins@agent-linux-3 ~]$ java -version\nopenjdk version "17.0.13"', note: 'Java is there (that is why it connected), but Maven was never installed on this agent.' },
        { label: 'Remove the label from all agents', cost: 4, out: 'Now no agent matches and builds wait forever in the queue.', note: 'The label is right; the machine behind it is incomplete.' },
      ] },
      { situation: 'Maven is missing on agent-linux-3. Best fix?', choices: [
        { label: 'Install Maven on it (ideally from the same Ansible role or AMI as the other agents)', best: true, cost: 2, out: '$ sudo yum install -y maven\n$ mvn -v\nApache Maven 3.9.9\nRebuild #58 on agent-linux-3: SUCCESS', note: 'Fixed. Building every agent from the same automation stops this happening again.' },
        { label: 'Hard-code /opt/maven/bin/mvn into the Jenkinsfile', cost: 4, out: 'Works on agent-3, breaks on agents where Maven lives elsewhere.', note: 'Agent paths do not belong in pipelines. Use the Jenkins Tools config or consistent agents.' },
      ] },
    ],
    root: 'A new agent was added with the "maven" label but without Maven installed, so every stage scheduled onto it failed with "mvn: command not found".',
    fix: 'Installed Maven on the agent and rebuilt; going forward, agents come from one Ansible role or AMI.',
    prevent: ['Build every agent from the same automation (Ansible role, AMI or container image).', 'Use Jenkins Global Tool Configuration (tools { maven ... }) so the pipeline declares what it needs.', 'Run a smoke job on each new agent before giving it a production label.'],
    lesson: ['cicd', 'jenkins-agents'],
  },
  {
    id: 'nexus-400', topic: 'cicd', title: 'Nexus refuses the release', level: 'Intermediate', time: '16:20',
    alert: 'The release pipeline fails at the last stage: "Failed to deploy artifacts: status code: 400, reason phrase: Repository does not allow updating assets: maven-releases". It passed an hour ago.',
    stages: [
      { situation: 'Deploy to Nexus fails with HTTP 400. What do you look at first?', choices: [
        { label: 'The version in pom.xml and what Nexus already has', best: true, cost: 2, out: 'pom.xml: <version>1.4.0</version>\nNexus maven-releases/com/shop/shop/1.4.0/shop-1.4.0.war  (uploaded 15:12)', note: '1.4.0 is already in the release repository. Releases are immutable, so Nexus rejects a second upload of the same version.' },
        { label: 'Reset the Nexus admin password', cost: 3, out: 'Password reset. Same 400.', note: 'A credentials problem would be 401 Unauthorized, not 400.' },
        { label: 'Restart Nexus', cost: 4, out: 'Nexus back after 3 minutes. Same 400.', note: 'Nexus is working as designed.' },
      ] },
      { situation: 'Version 1.4.0 already exists as a release. What is the right fix?', choices: [
        { label: 'Bump the version (1.4.1) and run the release again', best: true, cost: 2, out: '<version>1.4.1</version>\n$ mvn deploy\nUploaded to nexus: maven-releases/com/shop/shop/1.4.1/shop-1.4.1.war\nPipeline: SUCCESS', note: 'Every release gets a new, unique version. Day-to-day builds should use -SNAPSHOT, which can be re-uploaded.' },
        { label: 'Allow redeploy on maven-releases', cost: 5, out: 'Works… and now "1.4.0" on staging and production may be two different files.', note: 'Mutable releases destroy traceability and rollback. Keep releases immutable.' },
        { label: 'Delete 1.4.0 from Nexus and redeploy', cost: 4, out: 'Works, but production was already running the old 1.4.0.', note: 'Same problem: one version number, two different builds.' },
      ] },
    ],
    root: 'The pipeline re-ran a release with an unchanged <version>1.4.0</version>. The maven-releases repository is immutable and correctly refused to overwrite it (HTTP 400).',
    fix: 'Bumped the version to 1.4.1 and released again.',
    prevent: ['Use -SNAPSHOT versions for everyday builds; release versions only when you cut a release.', 'Let the pipeline set the version (e.g. from a git tag or build number).', 'Remember: 401 = wrong credentials, 400 on maven-releases = version already exists.'],
    lesson: ['cicd', 'sonar-nexus-tomcat'],
  },
  {
    id: 'tomcat-403', topic: 'cicd', title: 'Tomcat says 403 to Jenkins', level: 'Intermediate', time: '12:05',
    alert: 'The Deploy stage fails: "Cannot invoke Tomcat manager: Server returned HTTP response code: 403 for URL: http://10.0.1.30:8080/manager/text/list". Tomcat was just reinstalled on a new server.',
    stages: [
      { situation: 'The manager returns 403 Forbidden. What do you check first?', choices: [
        { label: 'The deploy user\'s roles in conf/tomcat-users.xml', best: true, cost: 2, out: '<user username="jenkins-deploy" password="…" roles="manager-gui"/>', note: 'manager-gui only allows the HTML pages. The /manager/text API that Jenkins calls needs the manager-script role.' },
        { label: 'Open port 8080 to 0.0.0.0/0', cost: 4, out: 'Still 403, and the manager is now exposed to the internet.', note: '403 means Tomcat was reached and refused you. It is not a network problem.' },
        { label: 'Restart Jenkins', cost: 3, out: 'Same 403.', note: 'The refusal comes from Tomcat.' },
      ] },
      { situation: 'You change the role to manager-script and restart Tomcat. Still 403. What else blocks it?', choices: [
        { label: 'webapps/manager/META-INF/context.xml: the RemoteAddrValve allow list', best: true, cost: 2, out: '<Valve className="org.apache.catalina.valves.RemoteAddrValve"\n       allow="127\\.\\d+\\.\\d+\\.\\d+|::1" />', note: 'By default the manager only accepts requests from localhost. The Jenkins server at 10.0.1.10 is refused.' },
        { label: 'Delete the Valve line entirely', cost: 4, out: 'Deploys work… from anywhere that can reach port 8080.', note: 'Allow the Jenkins IP, do not remove the protection.' },
      ] },
      { situation: 'How do you allow Jenkins safely?', choices: [
        { label: 'Add only the Jenkins server IP to allow, keep 8080 limited in the security group, restart Tomcat', best: true, cost: 2, out: 'allow="127\\.\\d+\\.\\d+\\.\\d+|::1|10\\.0\\.1\\.10"\n$ sudo systemctl restart tomcat\nDeploy stage: Deployed shop.war to http://10.0.1.30:8080/shop  SUCCESS', note: 'Least access: one role, one IP, a strong password stored in Jenkins credentials.' },
        { label: 'Use the admin user for Jenkins', cost: 3, out: 'Works, with far more power than deploying needs.', note: 'Give automation the smallest role that does the job.' },
      ] },
    ],
    root: 'The new Tomcat had the deploy user with only manager-gui, and the manager app\'s context.xml only accepted localhost, so Jenkins was refused with 403.',
    fix: 'Gave the deploy user the manager-script role and allowed only the Jenkins server\'s IP in context.xml.',
    prevent: ['Install Tomcat with the same Ansible role every time, including users and context.xml.', 'Store the Tomcat deploy password in Jenkins credentials.', 'Remember: 401 = bad password, 403 = wrong role or IP not allowed.'],
    lesson: ['cicd', 'sonar-nexus-tomcat'],
  },
  {
    id: 'ansible-unreachable', topic: 'ansible', title: 'Ansible cannot reach the new servers', level: 'Beginner', time: '18:30',
    alert: 'The deploy pipeline\'s Ansible stage fails for two new web servers: "web3 | UNREACHABLE! => Failed to connect to the host via ssh: ec2-user@10.0.2.15: Permission denied (publickey)". web1 and web2 are fine.',
    stages: [
      { situation: 'Only the new servers fail. First move?', choices: [
        { label: 'ansible web3 -m ping -vvv from the control node', best: true, cost: 2, out: 'SSH: EXEC ssh -i /var/lib/jenkins/.ssh/ansible_key ec2-user@10.0.2.15\ndebug1: Offering public key: ansible_key\nec2-user@10.0.2.15: Permission denied (publickey).', note: 'The network path works (it got a reply), but the server does not accept the key Ansible offers.' },
        { label: 'Open all traffic in the security group', cost: 4, out: 'Same error.', note: '"Permission denied" means the connection arrived; it is an authentication problem.' },
        { label: 'Install an Ansible agent on web3', cost: 3, out: 'There is no Ansible agent to install.', note: 'Ansible is agentless: it only needs SSH and Python on the target.' },
      ] },
      { situation: 'The key is refused. What is the likely cause?', choices: [
        { label: 'The new servers do not have the control node\'s public key in authorized_keys', best: true, cost: 2, out: '[ec2-user@web3 ~]$ cat ~/.ssh/authorized_keys\nssh-ed25519 AAAA…laptop-key   (only the launch key pair)', note: 'web1 and web2 were prepared by hand weeks ago; the new ones were not.' },
        { label: 'Set a root password and allow root login with passwords', cost: 5, out: 'It works… and every bot on the internet can now try passwords on root.', note: 'Never weaken SSH to make automation work. Fix the key.' },
      ] },
      { situation: 'How do you fix it properly?', choices: [
        { label: 'Add the control node\'s public key at launch (user data or the AMI), then rerun', best: true, cost: 2, out: 'user data: echo "ssh-ed25519 AAAA…ansible" >> /home/ec2-user/.ssh/authorized_keys\n$ ansible web -m ping\nweb1 | SUCCESS  web2 | SUCCESS  web3 | SUCCESS  web4 | SUCCESS', note: 'Every new server is reachable from the start, with keys, as a normal user plus become.' },
        { label: 'Copy the key by hand once', cost: 3, out: 'Works today; the next new server fails the same way.', note: 'Automate it at launch so it cannot be forgotten.' },
      ] },
    ],
    root: 'The new EC2 instances only trusted their launch key pair. The Ansible control node\'s public key was never added, so SSH refused it and Ansible marked the hosts UNREACHABLE.',
    fix: 'Added the Ansible public key through user data at launch and reran the playbook.',
    prevent: ['Put the automation key into the AMI or launch template user data.', 'Use a normal user with become: true; keep root login and password login off.', 'Check new hosts with ansible all -m ping before adding them to the deploy inventory.'],
    lesson: ['ansible', 'ansible-intro'],
  },
  {
    id: 'svc-no-endpoints', topic: 'kubernetes', title: 'The release that made the API vanish', level: 'Intermediate', time: '16:20',
    alert: 'After the api v2 release, the web frontend logs "upstream connect error: connection refused" for every call to http://api. All api pods show Running 1/1.',
    stages: [
      { situation: 'Pods are Running, yet nothing reaches them. First check?', choices: [
        { label: 'kubectl get endpoints api -n shop', best: true, cost: 1, out: 'NAME   ENDPOINTS   AGE\napi    <none>      41d', note: 'The Service has no endpoints: it is not sending traffic to any pod.' },
        { label: 'kubectl rollout restart deploy/api', cost: 4, out: 'deployment.apps/api restarted … same errors', note: 'The pods were never the problem; restarting them changes nothing.' },
        { label: 'Scale api to 10 replicas', cost: 3, out: '10/10 Running … same errors', note: 'More pods that the Service does not select still receive no traffic.' },
      ] },
      { situation: 'Endpoints are empty. What do you compare?', choices: [
        { label: 'The Service selector vs the pod labels', best: true, cost: 1, out: '$ kubectl describe svc api -n shop | grep Selector\nSelector: app=api\n$ kubectl get pods -n shop --show-labels\napi-5c9d-7kq2m   Running   app=api-v2', note: 'The v2 chart renamed the pod label to app=api-v2, but the Service still selects app=api.' },
        { label: 'Check the node\'s firewall', cost: 3, out: 'Nothing changed on the nodes.', note: 'Empty endpoints is a Kubernetes selection problem, not a network one.' },
      ] },
      { situation: 'How do you fix it now, and for good?', choices: [
        { label: 'Fix the selector (or the labels) in the chart, deploy it, then verify endpoints', best: true, cost: 2, out: "$ kubectl get endpoints api -n shop\napi   10.244.1.12:8080,10.244.2.9:8080\nfrontend: 200 OK", note: 'Hot-fix with kubectl set selector if needed, but put the fix in Git so the next deploy does not undo it.' },
        { label: 'Roll back the whole release', cost: 3, out: 'Works again, but v2 features are gone until someone finds the label issue.', note: 'A valid emergency move; the real fix is one line.' },
      ] },
    ],
    root: 'The new chart changed the pod label from app=api to app=api-v2. The Service selector still matched app=api, so it had zero endpoints even though every pod was healthy.',
    fix: 'Aligned the Service selector with the pod labels in the chart and redeployed; endpoints filled and traffic returned.',
    prevent: ['Treat labels used by selectors as an API: do not rename them casually.', 'After every deploy, check endpoints (or a smoke test) before calling it done.', 'Alert when a Service has zero ready endpoints.'],
    lesson: ['kubernetes', 'k8s-services'],
  },
  {
    id: 'pending-sale', topic: 'kubernetes', title: 'Sale day: new pods stuck in Pending', level: 'Intermediate', time: '11:05',
    alert: 'The sale started. The HPA raised checkout from 4 to 12 replicas, but only 6 are Running; the rest are Pending and latency is climbing.',
    stages: [
      { situation: 'Six pods are Pending. Where do you look?', choices: [
        { label: 'kubectl describe pod on a Pending pod (Events)', best: true, cost: 1, out: 'Warning  FailedScheduling  0/3 nodes are available: 3 Insufficient cpu.', note: 'The scheduler cannot fit them: the nodes do not have enough unreserved CPU for their requests.' },
        { label: 'kubectl logs on a Pending pod', cost: 2, out: 'Error: container "checkout" in pod is waiting to start', note: 'Pending pods never started, so there are no logs. Events tell you why.' },
        { label: 'Delete the Pending pods', cost: 3, out: 'They are recreated… and Pending again.', note: 'The ReplicaSet recreates them; the capacity problem remains.' },
      ] },
      { situation: 'Insufficient CPU. What is the right fix?', choices: [
        { label: 'Let the node autoscaler add nodes (check it is installed and its max size)', best: true, cost: 2, out: 'Cluster Autoscaler: node group max size 3 reached.\nRaised max to 8 → 2 new nodes Ready in 3 minutes → 12/12 Running', note: 'The HPA adds pods; something else must add nodes. Here the node group limit was too low.' },
        { label: 'Remove the CPU requests so pods fit anywhere', cost: 5, out: 'All pods schedule… onto overloaded nodes; everything slows down and the HPA stops working.', note: 'Requests are what make scheduling and autoscaling work. Size them, do not delete them.' },
        { label: 'Lower the HPA max to 6', cost: 3, out: 'No more Pending pods, but checkout is still overloaded.', note: 'Hides the symptom; customers still wait.' },
      ] },
    ],
    root: 'The HPA scaled pods correctly, but the node group was capped at 3 nodes, so the extra pods had no CPU to be scheduled on and stayed Pending.',
    fix: 'Raised the node group maximum so the Cluster Autoscaler could add nodes; all replicas became Running.',
    prevent: ['Pair the HPA with a node autoscaler (Cluster Autoscaler or Karpenter) and realistic max sizes.', 'Load test before big events and pre-scale if needed.', 'Alert on pods Pending for more than a few minutes.'],
    lesson: ['kubernetes', 'k8s-storage-scale'],
  },
  {
    id: 'jenkins-docker-socket', topic: 'docker', title: 'Jenkins cannot talk to Docker', level: 'Beginner', time: '14:40',
    alert: 'The new image-build stage fails: "permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock".',
    stages: [
      { situation: 'Docker works for you over SSH, but not in Jenkins. First move?', choices: [
        { label: 'sudo -u jenkins docker ps, and id jenkins', best: true, cost: 1, out: 'permission denied … /var/run/docker.sock\nuid=995(jenkins) gid=993(jenkins) groups=993(jenkins)', note: 'The jenkins user is not in the docker group, so it cannot use the socket.' },
        { label: 'Reinstall Docker', cost: 4, out: 'Same error after reinstalling.', note: 'Docker is fine; the jenkins user lacks access.' },
      ] },
      { situation: 'How do you give Jenkins access?', choices: [
        { label: 'sudo usermod -aG docker jenkins, then restart Jenkins', best: true, cost: 1, out: '$ sudo systemctl restart jenkins\n$ sudo -u jenkins docker ps\nCONTAINER ID   IMAGE …', note: 'Group changes apply only to new sessions, so the service must restart.' },
        { label: 'sudo chmod 777 /var/run/docker.sock', cost: 6, out: 'It works… and now every user and process on the box controls Docker, which means root.', note: 'Docker socket access is root access. Never open it to everyone.' },
        { label: 'Add "sudo" in front of every docker command in the Jenkinsfile', cost: 3, out: 'Works if jenkins has passwordless sudo… for everything.', note: 'Gives Jenkins far more than it needs.' },
      ] },
    ],
    root: 'The jenkins user was not a member of the docker group, so it could not open /var/run/docker.sock.',
    fix: 'Added jenkins to the docker group and restarted the Jenkins service.',
    prevent: ['Build images on dedicated agents, not the controller.', 'Remember docker group = root on that host; consider rootless builders such as Kaniko or BuildKit.', 'Never chmod 777 the Docker socket.'],
    lesson: ['docker', 'docker-why'],
  },
  {
    id: 'tf-stuck-lock', topic: 'terraform', title: 'The pipeline that cannot get the lock', level: 'Intermediate', time: '09:15',
    alert: 'Every Terraform job for shop-infra fails: "Error acquiring the state lock … Who: jenkins@ci-agent-2 … Created: yesterday 22:41".',
    stages: [
      { situation: 'All runs fail on the lock. First move?', choices: [
        { label: 'Read the Lock Info and check whether that Jenkins job is still running', best: true, cost: 1, out: 'Jenkins: shop-infra #142 — agent ci-agent-2 lost connection at 22:43, build aborted.', note: 'The run that holds the lock is dead. Now you know it is safe to consider unlocking.' },
        { label: 'Add -lock=false to the pipeline', cost: 6, out: 'Runs again… until two jobs write state at once and corrupt it.', note: 'Disabling locking removes the only protection against concurrent writes.' },
        { label: 'Delete the state file from S3', cost: 10, out: 'Terraform now thinks nothing exists and plans to create everything again.', note: 'Never delete state to clear a lock.' },
      ] },
      { situation: 'The job is confirmed dead. Next?', choices: [
        { label: 'terraform force-unlock LOCK_ID, then terraform plan', best: true, cost: 1, out: 'Terraform state has been successfully unlocked!\nPlan: 0 to add, 1 to change, 0 to destroy.', note: 'The plan shows what the half-finished apply left behind. Review it before applying.' },
        { label: 'Re-run the old job immediately', cost: 3, out: 'Error acquiring the state lock (same lock).', note: 'The lock is still there; the job cannot get it.' },
      ] },
    ],
    root: 'A Jenkins agent died during terraform apply, so the state lock in S3 was never released.',
    fix: 'Confirmed the job was dead, ran terraform force-unlock with the lock ID, reviewed a fresh plan and re-ran the pipeline.',
    prevent: ['Give Terraform jobs timeouts and run one apply per state at a time.', 'Keep state versioned in S3 so a bad write can be rolled back.', 'Never use -lock=false or delete state to get around a lock.'],
    lesson: ['terraform', 'tf-environments'],
  },
  {
    id: 'tf-wrong-workspace', topic: 'terraform', title: 'The test change that hit production', level: 'Intermediate', time: '16:05',
    alert: 'A developer resized "test" servers, but production web servers rebooted. CloudTrail shows ModifyInstanceAttribute on prod instances from their user.',
    stages: [
      { situation: 'They say they only applied to test. What do you check?', choices: [
        { label: 'terraform workspace show / the backend key they used', best: true, cost: 1, out: '$ terraform workspace show\nprod', note: 'They were still on the prod workspace from an earlier task.' },
        { label: 'Blame AWS', cost: 4, out: 'CloudTrail clearly shows their apply.', note: 'The tooling did exactly what it was told.' },
      ] },
      { situation: 'How do you stop this happening again?', choices: [
        { label: 'Separate folders/backends per environment, prod applies only from the pipeline with approval', best: true, cost: 2, out: 'envs/test and envs/prod with their own backends and roles; humans have read-only prod credentials.', note: 'Make the wrong action impossible, not just discouraged.' },
        { label: 'Tell everyone to be careful', cost: 4, out: 'It happens again next month.', note: 'Reminders do not scale; guardrails do.' },
      ] },
    ],
    root: 'Terraform was applied from the prod workspace by mistake; workspaces share one configuration and credentials.',
    fix: 'Reverted the size change with a reviewed plan, then split environments into separate folders and backends.',
    prevent: ['Show the environment in the prompt and pipeline name.', 'Separate state and IAM roles per environment.', 'Apply prod only from CI with approval.'],
    lesson: ['terraform', 'tf-environments'],
  },
  {
    id: 'tf-count-shift', topic: 'terraform', title: 'Removing one server replaced two', level: 'Intermediate', time: '11:30',
    alert: 'A PR removing the "admin" server from a list shows: Plan: 1 to add, 1 to change, 2 to destroy. The reviewer only expected one destroy.',
    stages: [
      { situation: 'Why would removing one name replace others?', choices: [
        { label: 'The servers use count over a list, so removing a middle item shifts the indexes', best: true, cost: 1, out: 'names = ["api", "admin", "web"] → ["api", "web"]\naws_instance.app[1] (admin) → now "web"\naws_instance.app[2] → destroyed', note: 'count addresses by position; the "web" server moved from index 2 to 1.' },
        { label: 'A provider bug', cost: 4, out: 'Same plan on every version.', note: 'The behaviour is by design for count.' },
      ] },
      { situation: 'What is the right fix?', choices: [
        { label: 'Switch to for_each keyed by name, with moved blocks for the existing servers', best: true, cost: 2, out: 'moved { from = aws_instance.app[0] to = aws_instance.app["api"] } …\nPlan: 0 to add, 0 to change, 1 to destroy.', note: 'Keys are stable: removing "admin" now destroys only admin.' },
        { label: 'Apply it anyway', cost: 6, out: 'web is destroyed and recreated with a new IP; the site blips.', note: 'Always read the plan counts before approving.' },
      ] },
    ],
    root: 'count over a list addresses resources by index, so deleting a middle element shifted later servers to new addresses.',
    fix: 'Moved to for_each with moved blocks; the plan then removed only the intended server.',
    prevent: ['Use for_each for named things.', 'Review plan counts in every PR.', 'Use moved blocks when refactoring addresses.'],
    lesson: ['terraform', 'tf-meta-arguments'],
  },
  {
    id: 'ecs-deploy-fail', topic: 'aws', title: 'The ECS deploy that never finished', level: 'Intermediate', time: '18:50',
    alert: 'CodePipeline is stuck at Deploy for 40 minutes. ECS service "web" shows 2 running (old) and new tasks starting and stopping every minute.',
    stages: [
      { situation: 'Where do you look first?', choices: [
        { label: 'aws ecs describe-services events and a stopped task\'s stoppedReason', best: true, cost: 1, out: 'service web: task 7f… stopped. stoppedReason: Task failed ELB health checks in target-group web-tg', note: 'The containers start, but the load balancer marks them unhealthy.' },
        { label: 'Increase the task CPU and memory', cost: 3, out: 'Same failures with bigger tasks.', note: 'Resources were not the issue.' },
      ] },
      { situation: 'Health checks fail. What do you compare?', choices: [
        { label: 'The health check path/port vs what the new image serves', best: true, cost: 1, out: 'Target group: GET /health on 8080 → 404\nNew app version moved health to /healthz', note: 'The new release changed the health endpoint; the target group still checks the old one.' },
        { label: 'Open the security group to everyone', cost: 5, out: 'Still failing, and now the tasks are exposed.', note: 'A 404 means traffic arrives; the path is wrong.' },
      ] },
    ],
    root: 'The new image moved its health endpoint from /health to /healthz, so the ALB marked every new task unhealthy and ECS kept replacing them.',
    fix: 'Updated the target group health check path (in Terraform) and redeployed; the rollout completed.',
    prevent: ['Enable the ECS deployment circuit breaker with rollback.', 'Keep the health check path in the same repo and review as the app.', 'Smoke-test new images before the deploy stage.'],
    lesson: ['aws', 'regions-vpc'],
  },
];
