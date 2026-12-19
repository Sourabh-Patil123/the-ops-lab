import { Q, type Quiz } from './_q';

// Linux, Networking, Git and Docker: three questions per lesson, from the lesson's key ideas.
export const CORE: Record<string, Quiz> = {
  // ---------- Linux ----------
  'what-is-linux': [
    Q('Your prompt ends in # instead of $. What does that mean?', ['The command failed', 'You are logged in as root', 'You are inside vi', 'The disk is full'], 1, '$ is a normal user, # is root. Slow down when you see #.'),
    Q('Which command shows which distribution a server runs?', ['uname -r', 'cat /etc/os-release', 'ls /boot', 'whoami'], 1, '/etc/os-release names the distribution and version. uname -r shows only the kernel version.'),
    Q('Where do configuration files live on Linux?', ['/var/log', '/bin', '/etc', '/home'], 2, '/etc holds configuration. /var/log holds logs, /bin holds programs.'),
  ],
  'how-linux-works': [
    Q('How does an app ask the kernel to read a file?', ['It writes to the disk directly', 'Through a system call', 'Through the shell', 'Through systemd'], 1, 'Apps never touch hardware. System calls are the only door into the kernel.'),
    Q('What does chmod 750 give the group?', ['Read, write and run', 'Read and run', 'Nothing', 'Read only'], 1, '7 = rwx for the owner, 5 = r-x for the group, 0 = nothing for others.'),
    Q('When you run a command, what does the shell do first?', ['exec, then fork', 'fork a child, then exec the program in it', 'Reboots the process', 'Asks systemd'], 1, 'fork() copies the shell, exec() replaces the copy with the program.'),
  ],
  'first-hour': [
    Q('What does echo "web2" > hosts.txt do to a file that already had 5 lines?', ['Adds a 6th line', 'Replaces everything with "web2"', 'Nothing', 'Prints an error'], 1, '> overwrites. >> would append.'),
    Q('Which command creates projects/aws/week1 even if projects does not exist yet?', ['mkdir projects/aws/week1', 'mkdir -p projects/aws/week1', 'touch projects/aws/week1', 'cd -p projects/aws/week1'], 1, '-p creates every missing parent folder.'),
    Q('How do you look inside app.tar.gz without extracting it?', ['tar -xzf app.tar.gz', 'tar -czf app.tar.gz', 'tar -tzf app.tar.gz', 'gunzip -l app.tar.gz'], 2, 't lists, x extracts, c creates.'),
  ],
  'vi-editor': [
    Q('You typed into vi but commands happened instead of text. Why?', ['vi is broken', 'You are in NORMAL mode: press i to insert', 'The file is read-only', 'You need sudo'], 1, 'vi starts in NORMAL mode, where keys are commands. i switches to INSERT.'),
    Q('How do you quit vi and throw away your changes?', [':wq', ':w', ':q!', 'Ctrl+C'], 2, ':q! quits and discards. :wq saves and quits.'),
    Q('Before restarting nginx after editing its config, what should you run?', ['nginx -t', 'nginx -v', 'systemctl enable nginx', 'vi -r'], 0, 'nginx -t tests the config, so a typo does not take the site down.'),
  ],
  'text-tools': [
    Q('Which command counts the lines in app.log that contain ERROR?', ['find ERROR app.log', 'grep -c ERROR app.log', 'cat -n app.log', 'sed ERROR app.log'], 1, 'grep -c counts matching lines.'),
    Q('Why does uniq usually come after sort?', ['sort makes uniq faster', 'uniq only removes duplicates that are next to each other', 'uniq needs numbers', 'It does not matter'], 1, 'uniq compares neighbouring lines only, so equal lines must be grouped first.'),
    Q("What does sed -i.bak 's/80/8080/' nginx.conf do?", ['Prints the changes only', 'Changes the file and keeps nginx.conf.bak', 'Deletes line 80', 'Searches for 80'], 1, '-i edits in place; .bak keeps a copy of the original.'),
  ],
  'users-permissions': [
    Q('Which UID does root always have?', ['1', '1000', '0', '65535'], 2, 'The kernel only sees numbers, and UID 0 is root.'),
    Q('Why use usermod -aG docker asha instead of usermod -G docker asha?', ['-a is faster', 'Without -a, asha is removed from her other groups', '-G needs root', 'They are the same'], 1, '-a appends. Without it, -G replaces the user\'s group list.'),
    Q('What is the safest way to log in to a server?', ['A long password', 'Root with a password', 'An SSH key, with password login turned off', 'Telnet'], 2, 'Keys plus PasswordAuthentication no stops password guessing.'),
  ],
  'processes-health': [
    Q('What does kill PID send by default?', ['KILL (9)', 'TERM (15), a polite request to stop', 'HUP (1)', 'Nothing'], 1, 'TERM lets the app clean up. kill -9 is the last resort.'),
    Q('Load average is 4.0 on a 4-CPU server. How busy is it?', ['Overloaded', 'About fully used, no queue', 'Idle', 'It is broken'], 1, 'Divide load by CPUs: 4.0 / 4 = 1.0 per CPU, fully used but not queuing.'),
    Q('The disk is full. Which command finds the folder using the space?', ['df -h', 'du -sh /var/* | sort -h', 'free -h', 'top'], 1, 'df shows which disk is full; du shows which folder is using it.'),
  ],
  'packages-web': [
    Q('nginx is installed but the site does not load. What is the likely fix?', ['Reinstall it', 'sudo systemctl enable --now nginx', 'Reboot the laptop', 'chmod 777 /etc/nginx'], 1, 'Installed is not running. enable --now starts it and keeps it on after reboots.'),
    Q('Where does nginx serve its default pages from on Amazon Linux?', ['/var/www/html', '/usr/share/nginx/html', '/etc/nginx/html', '/home/nginx'], 1, 'nginx: /usr/share/nginx/html. Apache uses /var/www/html.'),
    Q('Which nginx line forwards requests to an app on port 8080?', ['listen 8080;', 'proxy_pass http://127.0.0.1:8080;', 'root 8080;', 'redirect 8080;'], 1, 'proxy_pass sends the request on to the app.'),
  ],
  systemd: [
    Q('What is the difference between start and enable?', ['None', 'start = now, enable = at every boot', 'enable = now, start = at boot', 'start needs root, enable does not'], 1, 'enable --now does both.'),
    Q('Which setting turns a crash into a short blip?', ['After=network.target', 'Restart=on-failure', 'WantedBy=multi-user.target', 'Type=simple'], 1, 'Restart=on-failure, with RestartSec, brings the service back.'),
    Q('A service misbehaves. What is the first command to run?', ['journalctl -u app -f', 'reboot', 'kill -9 1', 'systemctl daemon-reload'], 0, 'The journal has the service\'s own error messages.'),
  ],
  'env-vars': [
    Q('Which line sets a variable correctly?', ['export DB_HOST = db', 'export DB_HOST=db', 'set DB_HOST db', 'DB_HOST:=db'], 1, 'No spaces around = in shell variables.'),
    Q('Two folders in PATH both have java. Which one runs?', ['The newest one', 'The first one in PATH, left to right', 'The last one', 'Both'], 1, 'PATH is searched left to right; the first match wins. which java shows it.'),
    Q('How do you make an export survive logging out?', ['Run it twice', "Add it to ~/.bashrc with >> and source it", 'Put it in /tmp', 'Use sudo'], 1, '~/.bashrc runs at every login. Use >>, not >, or you wipe the file.'),
  ],
  'ssh-servers': [
    Q('SSH says "UNPROTECTED PRIVATE KEY FILE". What fixes it?', ['chmod 777 key.pem', 'chmod 400 key.pem', 'Rename the key', 'Use a password'], 1, 'The private key must be readable only by you.'),
    Q('What does ssh-copy-id user@server2 do?', ['Copies your private key to server2', 'Adds your public key to server2\'s authorized_keys', 'Copies files', 'Changes the hostname'], 1, 'The private key never leaves your machine; only the .pub is copied.'),
    Q('Which command downloads /var/log/app.log from a server to the current folder?', ['scp ec2-user@IP:/var/log/app.log .', 'scp . ec2-user@IP:/var/log/app.log', 'ssh -get app.log', 'cp IP:/var/log/app.log'], 0, 'scp SOURCE DEST: the remote file first, then . for here.'),
  ],
  bash: [
    Q('Which line should start nearly every Bash script, after the shebang?', ['set -x', 'set -euo pipefail', 'exit 0', 'clear'], 1, 'It stops the script on errors, unset variables and failed pipes.'),
    Q('What does ${ENV:-staging} give when ENV is not set?', ['An error', 'An empty string', 'staging', 'ENV'], 2, ':- supplies a default value.'),
    Q('How do you make clean-up run however the script ends?', ['Put it at the end', 'trap cleanup EXIT', 'set -e', 'Use a loop'], 1, 'trap ... EXIT runs on success, failure or Ctrl+C.'),
  ],
  'python-ops': [
    Q('When is Python a better choice than Bash?', ['For one-line commands', 'When you parse JSON, call APIs or the script grows past ~50 lines', 'Never', 'Only on Windows'], 1, 'Bash glues commands; Python handles data, errors and APIs.'),
    Q('What must every API call in an ops script have?', ['A print statement', 'A timeout', 'sudo', 'A global variable'], 1, 'Without a timeout, one slow server can hang the script forever.'),
    Q('How should a boto3 script get AWS access?', ['Hard-coded keys in the script', 'An IAM role', 'Keys in a comment', 'The root account'], 1, 'Roles give short-lived credentials; hard-coded keys leak.'),
  ],
  'yaml-json': [
    Q('What does YAML use to show structure?', ['Braces', 'Indentation with spaces', 'Tabs', 'Semicolons'], 1, 'Two spaces per level, never tabs.'),
    Q('Why quote country: "NO" in YAML?', ['Quotes are required everywhere', 'Unquoted, some YAML readers turn NO into false', 'It is faster', 'NO is a reserved key'], 1, 'Values like NO, yes, 1.10 and 0755 can change type unless quoted.'),
    Q('What does | do before a multi-line YAML value?', ['Folds it into one line', 'Keeps the newlines', 'Starts a list', 'Comments it out'], 1, '| keeps newlines (scripts, configs); > folds them.'),
  ],
  'linux-interview': [
    Q('df says the disk is 100% full but du finds nothing big. Likely cause?', ['A broken disk', 'A deleted file still held open by a process', 'Too many folders', 'A DNS problem'], 1, 'Space is freed when the last open handle closes. lsof +L1 finds it.'),
    Q('What is the key difference between a process and a thread?', ['None', 'Processes have their own memory; threads share their process\'s memory', 'Threads are slower', 'Processes cannot run in parallel'], 1, 'Processes isolate; threads share.'),
    Q('What happens to a soft link when you delete its target?', ['It still works', 'It breaks', 'It becomes a hard link', 'It deletes itself'], 1, 'A soft link points to a path. A hard link points to the same inode and keeps working.'),
  ],
  // ---------- Networking ----------
  'request-journey': [
    Q('What does DNS do in a web request?', ['Encrypts the page', 'Turns the host name into an IP address', 'Balances load', 'Stores cookies'], 1, 'The name must become an IP before any connection.'),
    Q('What is the TCP handshake?', ['GET, POST, PUT', 'SYN, SYN-ACK, ACK', 'HELLO, KEY, DONE', 'DNS, TCP, TLS'], 1, 'One round trip before any data is sent.'),
    Q('What does a load balancer do?', ['Speeds up DNS', 'Spreads requests across healthy servers behind one address', 'Issues certificates', 'Compresses images'], 1, 'Clients see one address; the load balancer picks a server.'),
  ],
  'ip-cidr': [
    Q('How many addresses does a /24 block contain?', ['24', '256', '1024', '65,536'], 1, '2^(32 − 24) = 2^8 = 256.'),
    Q('Which of these is a private IP address?', ['8.8.8.8', '10.0.1.15', '54.12.8.9', '1.1.1.1'], 1, 'Private ranges: 10/8, 172.16/12, 192.168/16.'),
    Q('Two routes match: 10.0.0.0/16 and 10.0.1.0/24. Which wins for 10.0.1.5?', ['/16', '/24, the most specific', 'The first one added', 'Neither'], 1, 'Longest prefix match: the most specific route wins.'),
  ],
  'load-balancers': [
    Q('Which algorithm fits best when request times vary a lot?', ['Round robin', 'Least connections', 'Random', 'Alphabetical'], 1, 'Least connections avoids piling work on a busy server.'),
    Q('What can a layer 7 load balancer route on that layer 4 cannot?', ['IP address', 'URL path and host name', 'Port', 'TCP'], 1, 'L7 understands HTTP, so it can route /api and /shop differently.'),
    Q('What does a health check do?', ['Restarts the load balancer', 'Stops sending traffic to servers that fail it', 'Scans for viruses', 'Renews certificates'], 1, 'Broken servers drop out of rotation automatically.'),
  ],
  tls: [
    Q('Why does TLS use both asymmetric and symmetric encryption?', ['For backup', 'Asymmetric to agree a key safely, symmetric because it is fast', 'Symmetric is more secure', 'Browsers require two'], 1, 'Agree a key the slow, safe way; encrypt data the fast way.'),
    Q('A site works in one browser but shows a chain error in others. Likely cause?', ['DNS', 'The server is not sending the intermediate certificate', 'The firewall', 'Cookies'], 1, 'Trust runs root → intermediate → your certificate; the server must send the intermediate.'),
    Q('What is one of the most common causes of HTTPS outages?', ['Too much traffic', 'An expired certificate', 'Slow DNS', 'IPv6'], 1, 'Automate renewal, for example with Let\'s Encrypt.'),
  ],
  'net-interview': [
    Q('Which fits a live video call better?', ['TCP', 'UDP', 'FTP', 'SMTP'], 1, 'Late data is useless in a call, so UDP\'s speed wins.'),
    Q('Which port does HTTPS use by default?', ['80', '22', '443', '8080'], 2, '22 SSH, 53 DNS, 80 HTTP, 443 HTTPS.'),
    Q('Before a planned DNS migration, what should you do?', ['Raise the TTL', 'Lower the TTL', 'Delete the record', 'Nothing'], 1, 'A low TTL makes resolvers pick up the change quickly.'),
  ],
  // ---------- Git ----------
  'git-basics': [
    Q('What is the order of Git\'s three areas?', ['Repository → staging → working directory', 'Working directory → staging area → repository', 'Staging → working → repository', 'Remote → local → staging'], 1, 'Edit, git add, git commit.'),
    Q('Why is Git called distributed?', ['It runs on many servers', 'Every clone has the full history', 'It splits files', 'It needs GitHub'], 1, 'You can commit offline and push later.'),
    Q('What does git status show?', ['Who is logged in', 'Which area each change is in', 'The server status', 'Commit history'], 1, 'It shows untracked, modified and staged files.'),
  ],
  'git-internals': [
    Q('What is a branch in Git?', ['A copy of all files', 'A pointer to one commit', 'A folder', 'A remote server'], 1, 'That is why branches are cheap to create.'),
    Q('When does a merge conflict happen?', ['On every merge', 'When both sides changed the same lines', 'When files are large', 'When you push'], 1, 'Changes in different places merge automatically.'),
    Q('What does HEAD point to?', ['The first commit', 'Your current branch', 'The remote', 'The staging area'], 1, 'HEAD → branch → commit.'),
  ],
  'git-history': [
    Q('Which command shows what you have staged for the next commit?', ['git diff', 'git diff --staged', 'git log', 'git show'], 1, 'git diff alone shows unstaged changes.'),
    Q('How do you find who last changed each line of cart.py?', ['git log cart.py', 'git blame cart.py', 'git who cart.py', 'git shortlog cart.py'], 1, 'Then git show <id> explains why.'),
    Q('What does HEAD~1 mean?', ['The next commit', 'One commit before the latest', 'The first commit', 'The remote branch'], 1, 'HEAD~2 is two steps back.'),
  ],
  'git-fix': [
    Q('You committed but forgot a file, and have not pushed. Best fix?', ['git revert', 'git add file && git commit --amend --no-edit', 'Delete the repo', 'git reset --hard'], 1, '--amend folds it into the last commit. Only before pushing.'),
    Q('A bad commit is already on the shared main branch. How do you undo it?', ['git reset --hard', 'git revert <id>', 'git commit --amend', 'git push --force'], 1, 'revert adds a new commit and keeps history safe for everyone.'),
    Q('You need to switch branches but your work is not ready to commit. What helps?', ['git stash', 'git clean', 'git rm', 'git tag'], 0, 'git stash parks it; git stash pop brings it back.'),
  ],
  branching: [
    Q('main has no new commits since you branched. What kind of merge happens?', ['A conflict', 'A fast-forward: the pointer just moves', 'A squash', 'A rebase'], 1, 'No merge commit is needed.'),
    Q('What is the golden rule of rebasing?', ['Rebase every day', 'Never rebase commits others already have', 'Always rebase main', 'Rebase only on Fridays'], 1, 'Rebase rewrites hashes; shared history must not change.'),
    Q('How do you copy one hotfix commit to another branch?', ['git merge', 'git cherry-pick <hash>', 'git clone', 'git stash'], 1, 'cherry-pick copies a single commit.'),
  ],
  'git-github': [
    Q('What is the difference between fetch and pull?', ['None', 'fetch downloads only; pull = fetch + merge', 'pull is safer', 'fetch deletes branches'], 1, 'fetch never changes your working files.'),
    Q('What does git push -u origin main do the first time?', ['Deletes main', 'Pushes and remembers origin/main as the upstream', 'Pulls changes', 'Creates a fork'], 1, 'After that, plain git push is enough.'),
    Q('How do you keep your fork up to date with the original project?', ['Delete and re-fork', 'Add it as upstream and git pull upstream main', 'git clone again', 'git stash'], 1, 'git remote add upstream URL, then pull from it.'),
  ],
  'pull-requests': [
    Q('What should CI do on every pull request?', ['Deploy to production', 'Run tests, style and security checks', 'Merge automatically', 'Delete the branch'], 1, 'Machines check the basics so humans can review the design.'),
    Q('What does branch protection on main usually require?', ['Nothing', 'Reviews and passing checks, no force pushes', 'Admin approval for every commit', 'A weekly backup'], 1, 'It keeps broken or unreviewed code off main.'),
    Q('Which pull requests get merged fastest?', ['Huge ones', 'Small, well-described ones', 'Ones with no description', 'Ones opened on Friday'], 1, 'Big changes go in piece by piece, often behind feature flags.'),
  ],
  'git-interview': [
    Q('You deleted a branch by mistake. How do you get it back?', ['It is gone', 'Find the hash in git reflog, then git branch name <hash>', 'git revert', 'Ask GitHub support'], 1, 'Branches are pointers; the commits survive for a while.'),
    Q('You committed an API key and pushed. What comes first?', ['Delete it in a new commit', 'Rotate (revoke) the key', 'Rewrite history', 'Make the repo private'], 1, 'Assume it is already copied. Rotate first, then clean history.'),
    Q('reset or revert on a shared branch?', ['reset', 'revert', 'Either', 'Neither'], 1, 'reset rewrites history; revert adds to it safely.'),
  ],
  // ---------- Docker ----------
  'docker-why': [
    Q('What is the main difference between a container and a VM?', ['Containers are bigger', 'Containers share the host kernel; VMs run their own OS', 'VMs start faster', 'There is none'], 1, 'That is why containers are MBs and start in seconds.'),
    Q('What is an image?', ['A running app', 'A read-only template a container runs from', 'A virtual disk', 'A screenshot'], 1, 'A container is a running instance of an image.'),
    Q('Why never chmod 777 /var/run/docker.sock?', ['It slows Docker down', 'Docker access is root access, so anyone could take over the host', 'It breaks the network', 'Docker needs 755'], 1, 'Add trusted users to the docker group instead.'),
  ],
  'how-containers-work': [
    Q('What do namespaces control?', ['How much CPU a container gets', 'What a container can see', 'Image size', 'Networking speed'], 1, 'Namespaces = what you see. cgroups = how much you get.'),
    Q('Which layer of a container is writable?', ['All of them', 'Only the top container layer', 'The base layer', 'None'], 1, 'Image layers are read-only and shared.'),
    Q('Why put rarely-changing steps at the top of a Dockerfile?', ['It is required', 'So the build cache reuses them', 'It makes images smaller', 'For security'], 1, 'A change invalidates its layer and everything below it.'),
  ],
  'docker-run': [
    Q('In docker run -p 8080:80 nginx, which port is on the host?', ['80', '8080', 'Both', 'Neither'], 1, '-p HOST:CONTAINER.'),
    Q('What is the difference between docker stop and docker kill?', ['None', 'stop sends SIGTERM then waits; kill is immediate', 'kill is graceful', 'stop deletes the container'], 1, 'stop gives the app up to 10 seconds to shut down.'),
    Q('Which is the safe way to get a shell inside a running container?', ['docker attach web', 'docker exec -it web sh', 'docker run web sh', 'ssh web'], 1, 'Exiting an exec shell does not stop the container.'),
  ],
  dockerfile: [
    Q('When does RUN execute?', ['When the container starts', 'At build time', 'When you push', 'Never'], 1, 'CMD runs at container start.'),
    Q('Why copy requirements.txt before the rest of the code?', ['Docker requires it', 'So code changes reuse the cached dependency layer', 'It is smaller', 'For security'], 1, 'Dependencies change less often than code.'),
    Q('What does EXPOSE 8080 do?', ['Publishes port 8080', 'Documents the port; -p still publishes it', 'Opens the firewall', 'Starts the app'], 1, 'You still need -p or a load balancer.'),
  ],
  compose: [
    Q('How does the web service reach the database in Compose?', ['By its IP address', 'By the service name, for example db', 'Through localhost', 'It cannot'], 1, 'Compose gives each service a DNS name.'),
    Q('What does docker compose down -v also delete?', ['Images', 'Volumes, including database data', 'The compose file', 'Nothing more'], 1, 'Check before using -v.'),
    Q('How do you make the app wait until the database is really ready?', ['sleep 30', 'depends_on with condition: service_healthy plus a healthcheck', 'Restart it manually', 'Use links'], 1, 'Plain depends_on only waits for the container to start.'),
  ],
  'docker-net': [
    Q('How do you publish a database only to the host itself?', ['-p 5432:5432', '-p 127.0.0.1:5432:5432', '--network none', 'EXPOSE 5432'], 1, 'Binding to 127.0.0.1 keeps it off the public network.'),
    Q('What do user-defined networks add over the default bridge?', ['Speed', 'Name-based DNS between containers', 'Encryption', 'More IPs'], 1, 'That is what Compose sets up for you.'),
    Q('Where should database data live?', ['In the container layer', 'In a named volume', 'In /tmp', 'In the image'], 1, 'The container layer disappears with the container.'),
  ],
  'image-security': [
    Q('What does a multi-stage build ship?', ['The compiler and the app', 'Only the built output', 'The source code', 'Everything'], 1, 'COPY --from=build takes just the result.'),
    Q('Which line should almost every Dockerfile have?', ['USER (a non-root user)', 'RUN apt upgrade', 'EXPOSE 22', 'ADD .'], 0, 'Running as root makes a break-in much worse.'),
    Q('When should images be scanned for vulnerabilities?', ['Once a year', 'In CI on every build', 'Never', 'Only after an incident'], 1, 'Fail on critical findings and rebuild for base-image patches.'),
  ],
  'docker-swarm': [
    Q('How many manager nodes should a Swarm have?', ['2', 'An odd number, such as 3', '10', 'One per worker'], 1, 'An odd number keeps a majority if one fails.'),
    Q('Which command scales the web service to 5 copies?', ['docker run web 5', 'docker service scale web=5', 'docker stack up 5', 'docker swarm grow web'], 1, 'Swarm keeps 5 replicas running.'),
    Q('Where does a Swarm secret appear inside the container?', ['In an environment variable', 'As a file under /run/secrets/', 'In the image', 'In docker logs'], 1, 'Files keep secrets out of env listings and logs.'),
  ],
  'docker-interview': [
    Q('CMD or ENTRYPOINT: which one gives replaceable default arguments?', ['ENTRYPOINT', 'CMD', 'RUN', 'ARG'], 1, 'ENTRYPOINT is what runs; CMD supplies the defaults.'),
    Q('A container exits immediately. First command to run?', ['docker rm', 'docker logs <container>', 'docker system prune', 'reboot'], 1, 'Then docker inspect, or run it with --entrypoint sh.'),
    Q('Why does docker stop take 10 seconds for some apps?', ['Docker is slow', 'The app does not handle SIGTERM, so Docker waits then kills it', 'The image is large', 'The network is busy'], 1, 'Use exec form so the app is PID 1, and handle SIGTERM.'),
  ],
};
