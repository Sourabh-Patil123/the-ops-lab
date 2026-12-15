'use client';
import { useEffect, useState } from 'react';
import Header from './Header';
import { TRACKS } from '@/content/curriculum';

type Q = { q: string; opts: string[]; a: number; why: string };
// Question banks per track. Only Linux is written so far; add more tracks the same way.
const BANK: Record<string, Q[]> = {
  linux: [
    { q: 'Your prompt ends in # instead of $. What does that tell you?', opts: ['You are in vi', 'You are root', 'The disk is full', 'You are on a remote server'], a: 1, why: '$ is a normal user, # is root. Be extra careful when you see #.' },
    { q: 'What is the difference between sudo -i and sudo -s?', opts: ['There is none', '-i gives a full root login shell in /root; -s gives a root shell in your current folder', '-s is for scripts only', '-i asks for the root password'], a: 1, why: 'sudo -i loads root\'s login environment and home; sudo -s keeps your folder and most of your environment.' },
    { q: 'You run echo "web2" > hosts.txt on a file that already had 5 lines. What does it contain now?', opts: ['6 lines', 'Only "web2"', 'Nothing', 'An error'], a: 1, why: '> replaces the file. >> would have appended.' },
    { q: 'Which command deletes a folder only if it is empty?', opts: ['rm -rf', 'rmdir', 'rm -r', 'del'], a: 1, why: 'rmdir refuses to delete a folder that still has files, which makes it the safe choice.' },
    { q: 'What does mkdir -p projects/aws/week1 do that plain mkdir does not?', opts: ['Makes it private', 'Creates any missing parent folders', 'Sets permissions to 700', 'Prints the path'], a: 1, why: '-p creates every folder along the path and does not complain if it exists.' },
    { q: 'How do you rename app.conf to app.conf.old?', opts: ['rename app.conf app.conf.old', 'cp -r app.conf app.conf.old', 'mv app.conf app.conf.old', 'chmod app.conf.old'], a: 2, why: 'Linux renames with mv: moving a file to a new name.' },
    { q: 'In tar -czf backup.tar.gz /etc/nginx, what does each letter mean?', opts: ['copy, zip, force', 'create, gzip, file name follows', 'check, zero, fast', 'compress, zone, folder'], a: 1, why: 'c = create, z = gzip, f = the archive file name. x extracts, t lists.' },
    { q: 'You opened a file in vi and made a mess. How do you quit WITHOUT saving?', opts: [':wq', ':q!', 'Ctrl+S', ':save'], a: 1, why: ':q! quits and discards changes. :wq saves and quits.' },
    { q: 'You type letters in vi but nothing appears as text; commands happen instead. Why?', opts: ['The file is read-only', 'You are in NORMAL mode: press i to insert', 'vi is broken', 'You need sudo'], a: 1, why: 'vi starts in normal mode where keys are commands. i switches to insert mode; Esc goes back.' },
    { q: 'Which command counts how many lines in app.log contain ERROR?', opts: ['grep -c ERROR app.log', 'find ERROR app.log', 'cat -n app.log', 'sed ERROR app.log'], a: 0, why: 'grep -c counts matching lines. grep ERROR app.log | wc -l does the same.' },
    { q: 'Why do people run sort before uniq?', opts: ['uniq only removes duplicates that are next to each other', 'sort makes it faster', 'uniq needs numbers', 'It is just a habit'], a: 0, why: 'uniq compares neighbouring lines only, so equal lines must be grouped first.' },
    { q: "What does sed -i 's/80/8080/g' nginx.conf do?", opts: ['Prints the file with 80 replaced', 'Changes every 80 to 8080 inside the file itself', 'Searches for 80', 'Deletes line 80'], a: 1, why: '-i edits in place. Without -i, sed only prints the changed text. -i.bak keeps a backup.' },
    { q: 'grep vs find: which is right?', opts: ['grep finds files by name; find searches inside them', 'grep searches inside files; find finds files by name, size or age', 'They are the same', 'find only works as root'], a: 1, why: 'grep = text inside files. find = the files themselves.' },
    { q: 'diff -u old.conf new.conf shows a line starting with +. What does it mean?', opts: ['The line was removed', 'The line was added in new.conf', 'The line is a comment', 'The line has an error'], a: 1, why: '- lines were removed, + lines were added. Git uses the same format.' },
    { q: 'You ran sudo yum install -y nginx, but curl localhost is refused. Most likely reason?', opts: ['nginx is broken', 'Installing does not start the service', 'curl needs sudo', 'Port 80 is blocked by yum'], a: 1, why: 'Start it with systemctl start nginx, and enable it so it starts at boot.' },
    { q: 'What does systemctl enable nginx do?', opts: ['Starts nginx now', 'Makes nginx start automatically at boot', 'Installs nginx', 'Opens port 80'], a: 1, why: 'enable = at boot. start = now. enable --now does both.' },
    { q: 'httpd will not start while nginx is running. journalctl -u httpd shows "Address already in use". Why?', opts: ['Apache is not installed', 'Both want port 80 and only one program can listen on a port', 'The disk is full', 'SELinux blocks Apache'], a: 1, why: 'Stop nginx or move one of them to another port.' },
    { q: 'On a Red Hat server, which command installs Apache?', opts: ['apt install apache2', 'yum install httpd', 'yum install apache2', 'rpm install apache'], a: 1, why: 'Red Hat family uses yum/dnf and calls Apache httpd. Ubuntu uses apt and apache2.' },
    { q: 'Where is nginx\'s main config file on Red Hat?', opts: ['/usr/share/nginx/nginx.conf', '/etc/nginx/nginx.conf', '/var/www/nginx.conf', '/home/nginx/nginx.conf'], a: 1, why: 'Config lives in /etc. Pages are served from /usr/share/nginx/html and logs go to /var/log/nginx.' },
    { q: 'Which command tests nginx\'s config before you reload it?', opts: ['nginx -t', 'nginx --check', 'systemctl test nginx', 'curl -t nginx'], a: 0, why: 'nginx -t catches syntax errors that would otherwise take the site down on restart.' },
    { q: 'kill -9 vs a plain kill: what is the difference?', opts: ['-9 kills 9 processes', 'Plain kill sends TERM (polite stop); -9 sends KILL (instant, no clean-up)', '-9 is safer', 'There is none'], a: 1, why: 'Use -9 only when a process ignores TERM. They are different signals, not levels.' },
    { q: 'The disk is at 95%. Which pair of commands finds the cause?', opts: ['top then ps', 'df -h then du -sh /var/* | sort -h', 'free -h then uptime', 'ls then rm'], a: 1, why: 'df shows which disk is full, du shows which folder filled it.' },
    { q: 'In free -h, which column tells you how much memory apps can still use?', opts: ['free', 'used', 'available', 'shared'], a: 2, why: 'Linux uses spare memory as cache, so "free" looks low. "available" is the real number.' },
    { q: 'Which command shows the Linux distribution and version?', opts: ['uname -a', 'cat /etc/os-release', 'lscpu', 'hostname'], a: 1, why: 'os-release names the distribution. uname -a shows the kernel version.' },
    { q: 'You ran export course=DevOps, logged out and back in. echo $course prints nothing. Why?', opts: ['export is broken', 'export only lasts for the current session; add it to ~/.bashrc to keep it', 'You need sudo export', 'Variables must be in capitals'], a: 1, why: '~/.bashrc runs at every login, so settings in it survive.' },
    { q: 'JAVA_HOME points to Java 11, but java -version still says 17. What fixes it?', opts: ['Reinstall Java 11', 'Put $JAVA_HOME/bin at the front of PATH', 'Delete Java 17', 'Run java with sudo'], a: 1, why: 'The java command is found through PATH, left to right. JAVA_HOME is read by tools like Maven and Tomcat.' },
    { q: 'Which command adds an alias permanently without wiping your settings?', opts: ["echo \"alias ll='ls -la'\" > ~/.bashrc", "echo \"alias ll='ls -la'\" >> ~/.bashrc", "alias ll='ls -la'", 'export ll=ls'], a: 1, why: '>> appends. > would replace the whole .bashrc file.' },
    { q: 'What does ssh-copy-id ops@server2 do?', opts: ['Copies your private key to server2', 'Appends your PUBLIC key to ~/.ssh/authorized_keys on server2', 'Copies server2\'s files to you', 'Creates a new user'], a: 1, why: 'After that you can ssh in with your key, no password. The private key never leaves your machine.' },
    { q: 'SSH refuses your EC2 key with "UNPROTECTED PRIVATE KEY FILE". What do you run?', opts: ['chmod 777 key.pem', 'chmod 400 key.pem', 'sudo ssh', 'ssh-keygen key.pem'], a: 1, why: 'SSH requires that only you can read the private key.' },
    { q: 'For a real server, which sshd_config settings are safest?', opts: ['PermitRootLogin yes, PasswordAuthentication yes', 'PermitRootLogin no, PasswordAuthentication no', 'Port 23, PermitRootLogin yes', 'PasswordAuthentication yes only'], a: 1, why: 'Log in as a normal user with a key, then use sudo. Bots try passwords on public servers constantly.' },
    { q: 'What is the only way a normal program can ask the kernel to read a file?', opts: ['Writing to the CPU directly', 'A system call', 'Editing /proc', 'Asking systemd'], a: 1, why: 'Programs in user space use system calls like open() and read(); they never touch hardware directly.' },
    { q: 'Which process is always PID 1 on a modern Linux server?', opts: ['bash', 'sshd', 'systemd', 'init.d'], a: 2, why: 'The kernel starts systemd first, and it starts every other service.' },
    { q: 'What does chmod 750 deploy.sh give the group?', opts: ['Read, write, execute', 'Read and execute', 'Read only', 'No access'], a: 1, why: '7 = rwx for the owner, 5 = r-x for the group, 0 = nothing for others.' },
    { q: 'You want a service to start now AND at every boot. Which command?', opts: ['systemctl start app', 'systemctl enable app', 'systemctl enable --now app', 'systemctl restart app'], a: 2, why: 'start = now, enable = at boot, enable --now does both.' },
    { q: 'What does fork() followed by exec() do?', opts: ['Copies a process, then the copy becomes a new program', 'Kills a process and restarts it', 'Moves a process to another CPU', 'Creates a thread'], a: 0, why: 'fork copies the parent; exec replaces the copy with the new program. That is how every command starts.' },
    { q: 'Which line should be near the top of every Bash script?', opts: ['set -x', 'set -euo pipefail', 'exit 0', 'trap EXIT'], a: 1, why: 'It stops on errors, on unset variables and on failures inside pipes.' },
    { q: 'A 4-core server shows load average 4.0. What does it mean?', opts: ['Badly overloaded', 'Every core busy, nothing waiting', 'The server is idle', 'Only one core works'], a: 1, why: 'Divide load by cores: 4.0 / 4 = 1.0 per core, full but not queuing.' },
    { q: 'df says the disk is 100% full but du finds no big files. Most likely cause?', opts: ['A broken disk', 'A deleted file still held open by a process', 'Too many folders', 'Swap is full'], a: 1, why: 'Space is freed only when the last open handle closes. Find it with lsof +L1.' },
    { q: 'What is the safest way to log in to servers?', opts: ['Root with a password', 'A shared password in a wiki', 'SSH keys, with password login disabled', 'Telnet'], a: 2, why: 'Keys cannot be guessed; disabling passwords stops brute-force bots.' },
    { q: 'An app should run as which user?', opts: ['root, so nothing fails', 'Your own login user', 'Its own limited service user', 'nobody, always'], a: 2, why: 'Least privilege: a hacked app should only reach its own files.' },
  ],
  docker: [
    { q: 'What is the difference between an image and a container?', opts: ['None', 'An image is a read-only template; a container is a running instance of it', 'A container is stored on Docker Hub', 'Images run, containers do not'], a: 1, why: 'You can start many containers from one image.' },
    { q: 'Container vs virtual machine: the key difference?', opts: ['Containers include a full guest OS', 'Containers share the host kernel; VMs each run their own kernel', 'VMs start faster', 'Containers need a hypervisor'], a: 1, why: 'That is why containers start in seconds and are lighter.' },
    { q: 'Which command lists running containers?', opts: ['docker images', 'docker ps', 'docker ls', 'docker list'], a: 1, why: 'docker ps -a also shows stopped ones.' },
    { q: 'What does docker run -d -p 8080:80 nginx do?', opts: ['Runs nginx in the background, mapping host port 8080 to container port 80', 'Downloads nginx only', 'Maps container 8080 to host 80', 'Runs nginx interactively'], a: 0, why: 'The format is HOST:CONTAINER. -d runs it detached.' },
    { q: 'How do you get a shell inside a running container?', opts: ['docker ssh web', 'docker exec -it web sh', 'docker attach --shell web', 'docker login web'], a: 1, why: 'Use bash if the image has it; many slim images only have sh.' },
    { q: 'Where do you look first when a container keeps exiting?', opts: ['docker images', 'docker logs <container>', 'docker network ls', 'docker info'], a: 1, why: 'Then docker inspect for the exit code and OOMKilled flag.' },
    { q: 'A container exits with code 137. Most likely cause?', opts: ['A syntax error', 'It was killed with SIGKILL, usually out of memory', 'Network failure', 'Normal exit'], a: 1, why: '137 = 128 + 9. Check docker inspect --format "{{.State.OOMKilled}}".' },
    { q: 'What happens to data written inside a container when it is removed?', opts: ['It is saved to the image', 'It is lost unless stored in a volume or bind mount', 'It moves to /tmp on the host', 'It goes to Docker Hub'], a: 1, why: 'Container filesystems are disposable. Use volumes for databases and uploads.' },
    { q: 'Named volume vs bind mount?', opts: ['Same thing', 'Volumes are managed by Docker; bind mounts map a specific host folder', 'Bind mounts are faster always', 'Volumes are read-only'], a: 1, why: 'Volumes for persistent app data; bind mounts for local development and config files.' },
    { q: 'Why order Dockerfile lines with COPY package.json and RUN npm install before COPY . . ?', opts: ['It is required syntax', 'So the dependency layer is cached and only rebuilt when dependencies change', 'To make the image larger', 'To run tests'], a: 1, why: 'Each instruction is a cached layer; changing source code then skips the slow install.' },
    { q: 'What does docker inspect show?', opts: ['Only the logs', 'Full JSON details of a container or image: state, exit code, mounts, networks, env', 'Live CPU use', 'The Dockerfile'], a: 1, why: 'Use --format to pick one field, e.g. docker inspect -f "{{.State.ExitCode}}" web.' },
    { q: 'CMD vs ENTRYPOINT?', opts: ['Identical', 'ENTRYPOINT is the fixed executable; CMD gives default arguments that docker run can override', 'CMD runs at build time', 'ENTRYPOINT is deprecated'], a: 1, why: 'RUN executes at build time; CMD/ENTRYPOINT at container start.' },
    { q: 'Which instruction runs at BUILD time?', opts: ['CMD', 'RUN', 'ENTRYPOINT', 'EXPOSE'], a: 1, why: 'RUN executes while building and saves the result as a layer.' },
    { q: 'Does EXPOSE 80 in a Dockerfile publish the port to the host?', opts: ['Yes', 'No, it only documents it; you still need -p or a port mapping', 'Only on Linux', 'Only in Compose'], a: 1, why: 'Publishing happens at run time with -p HOST:CONTAINER.' },
    { q: 'What does .dockerignore do?', opts: ['Ignores failed builds', 'Keeps files like .git, node_modules and .env out of the build context', 'Hides containers', 'Skips layers'], a: 1, why: 'Smaller, faster builds, and secrets stay out of images.' },
    { q: 'Why avoid the latest tag in production?', opts: ['It is slower', 'It changes over time, so you cannot tell exactly what is running or roll back reliably', 'It is not allowed', 'It is always broken'], a: 1, why: 'Tag images with a version or the git commit SHA.' },
    { q: 'How do two containers on the same user-defined network reach each other?', opts: ['By host IP only', 'By container (service) name, through Docker\'s built-in DNS', 'They cannot', 'Through port 22'], a: 1, why: 'The default bridge network lacks name resolution; user-defined networks have it.' },
    { q: 'What is Docker Compose for?', opts: ['Building Kubernetes clusters', 'Defining and running multi-container apps from one YAML file', 'Compressing images', 'Signing images'], a: 1, why: 'docker compose up -d starts every service, network and volume in the file.' },
    { q: 'Inside a container, the app listens on 127.0.0.1:3000 and -p 3000:3000 does not work. Why?', opts: ['Wrong image', 'It must listen on 0.0.0.0, because 127.0.0.1 inside the container is unreachable from outside', 'Port 3000 is reserved', 'Needs --privileged'], a: 1, why: 'Localhost inside a container is the container itself.' },
    { q: 'How do you remove unused images, stopped containers and networks?', opts: ['docker clean', 'docker system prune', 'docker rm -all', 'docker gc'], a: 1, why: 'Add -a to also remove unused images, and --volumes to include volumes (careful).' },
    { q: 'Why run containers as a non-root user?', opts: ['Better performance', 'To limit damage if the app is compromised', 'Docker requires it', 'To save disk'], a: 1, why: 'Add USER app in the Dockerfile after creating the user.' },
    { q: 'Where should secrets like DB passwords go?', opts: ['In the Dockerfile with ENV', 'Injected at run time: environment from a secret store, Docker secrets or Kubernetes Secrets', 'Baked into the image', 'In the image label'], a: 1, why: 'Anything in an image layer can be read by anyone who pulls it.' },
    { q: 'What does docker build -t shop:1.4 . do?', opts: ['Runs shop', 'Builds an image from the Dockerfile in the current folder and tags it shop:1.4', 'Pushes to Docker Hub', 'Tests the image'], a: 1, why: 'The final dot is the build context sent to the builder.' },
    { q: 'How do you push an image to a registry like ECR or Docker Hub?', opts: ['docker upload', 'Log in, tag with the registry path, then docker push', 'docker commit', 'scp the image'], a: 1, why: 'e.g. docker tag shop:1.4 123.dkr.ecr.ap-south-1.amazonaws.com/shop:1.4 && docker push …' },
    { q: 'What does a HEALTHCHECK in a Dockerfile do?', opts: ['Scans for vulnerabilities', 'Periodically runs a command so Docker can mark the container healthy or unhealthy', 'Restarts the host', 'Limits memory'], a: 1, why: 'Orchestrators like Compose and Swarm can act on it; Kubernetes uses its own probes.' },
    { q: 'What does --restart unless-stopped do?', opts: ['Never restarts', 'Restarts the container if it exits or the host reboots, unless you stopped it manually', 'Restarts every hour', 'Only restarts on success'], a: 1, why: 'Useful on single hosts without an orchestrator.' },
    { q: 'How do you limit a container\'s memory?', opts: ['--max-ram', '--memory 512m', '--limit mem', 'It cannot be limited'], a: 1, why: 'Without limits one container can starve the whole host.' },
    { q: 'Which command shows live CPU and memory use per container?', opts: ['docker top', 'docker stats', 'docker ps -s', 'docker inspect'], a: 1, why: 'docker top lists processes inside one container instead.' },
    { q: 'Why choose a slim or alpine base image?', opts: ['They run faster code', 'Smaller size and fewer packages means faster pulls and fewer vulnerabilities', 'They include more tools', 'They are required for Kubernetes'], a: 1, why: 'Distroless images go even further for production.' },
    { q: 'docker build fails with "COPY failed: file not found". Most likely reason?', opts: ['Docker is outdated', 'The file is outside the build context or excluded by .dockerignore', 'Wrong base image', 'No internet'], a: 1, why: 'COPY paths are relative to the build context folder you passed to docker build.' },
    { q: 'What is the main difference between a container and a virtual machine?', opts: ['Containers have their own kernel', 'Containers share the host kernel', 'VMs start faster', 'There is no difference'], a: 1, why: 'A container is an isolated process on the host kernel; a VM runs a whole guest OS.' },
    { q: 'Which Linux features isolate and limit a container?', opts: ['cron and systemd', 'namespaces and cgroups', 'iptables and sudo', 'swap and tmpfs'], a: 1, why: 'Namespaces control what it can see; cgroups control how much it can use.' },
    { q: 'Why copy requirements.txt before the rest of the code in a Dockerfile?', opts: ['It is required syntax', 'So the dependency layer stays cached when code changes', 'To make the image smaller', 'To run tests'], a: 1, why: 'Layers after a change are rebuilt; put what changes least first.' },
    { q: 'docker run -p 8080:80 nginx means:', opts: ['Container 8080 → host 80', 'Host 8080 → container 80', 'Both ports are 8080', 'Only port 80 is used'], a: 1, why: 'The format is HOST:CONTAINER.' },
    { q: 'Where should a database container keep its data?', opts: ['Inside the container layer', 'In a named volume', 'In /tmp', 'In the image'], a: 1, why: 'Named volumes outlive containers; the container layer is deleted with it.' },
    { q: 'In Compose, how does the web service reach the database?', opts: ['By its IP address', 'By the service name, e.g. db:5432', 'Only through localhost', 'Through the host network'], a: 1, why: 'Compose networks have built-in DNS by service name.' },
    { q: 'What does a multi-stage build achieve?', opts: ['Faster networking', 'A final image without compilers and source', 'Running two apps at once', 'Automatic scaling'], a: 1, why: 'Build in one stage, copy only the result into a tiny final stage.' },
    { q: 'Why add a USER line to a Dockerfile?', opts: ['To speed up builds', 'So the app does not run as root', 'To set the hostname', 'It is required by Docker Hub'], a: 1, why: 'Running as a non-root user limits the damage if the app is hacked.' },
    { q: 'A container exits immediately. What do you check first?', opts: ['docker logs', 'docker network ls', 'docker images', 'docker volume ls'], a: 0, why: 'docker ps -a for the exit code and docker logs for what it printed.' },
    { q: 'Why does docker stop sometimes take 10 seconds?', opts: ['The image is large', 'The app never receives SIGTERM, so it is killed after the timeout', 'The network is slow', 'Volumes are being saved'], a: 1, why: 'Shell-form CMD makes sh PID 1, which does not forward signals. Use exec form or --init.' },
  ],
  kubernetes: [
    { q: 'Which component stores the cluster\'s desired state?', opts: ['kubelet', 'etcd', 'kube-proxy', 'the scheduler'], a: 1, why: 'The API server saves every object in etcd.' },
    { q: 'What keeps exactly N copies of a pod running?', opts: ['A Service', 'A ReplicaSet (managed by a Deployment)', 'A ConfigMap', 'An Ingress'], a: 1, why: 'You edit the Deployment; it manages ReplicaSets, which keep the pod count.' },
    { q: 'A pod is Pending. What is the most common reason?', opts: ['The image is wrong', 'No node has enough requested CPU or memory', 'The app crashed', 'The Service is missing'], a: 1, why: 'Pending means not scheduled; read FailedScheduling in describe.' },
    { q: 'CrashLoopBackOff means:', opts: ['The image cannot be pulled', 'The container starts and keeps exiting', 'The node is down', 'The pod is waiting for a volume'], a: 1, why: 'The app itself is failing; check kubectl logs --previous.' },
    { q: 'What does a readiness probe control?', opts: ['Whether the pod is restarted', 'Whether the pod receives traffic', 'How much CPU it gets', 'Which node it runs on'], a: 1, why: 'Readiness gates traffic; liveness triggers restarts.' },
    { q: 'A Service has no endpoints. The likely cause?', opts: ['Too many replicas', 'Its selector does not match the pod labels', 'The cluster is full', 'TLS is missing'], a: 1, why: 'Endpoints come from pods whose labels match the selector and are ready.' },
    { q: 'Going over a memory limit causes:', opts: ['Throttling', 'OOMKilled (exit 137)', 'A warning only', 'The pod moves node'], a: 1, why: 'CPU over limit is throttled; memory over limit is killed.' },
    { q: 'Is a Secret encrypted by default?', opts: ['Yes, always', 'No, values are only base64-encoded', 'Only in production', 'Only on AWS'], a: 1, why: 'base64 is encoding, not encryption. Enable encryption at rest and RBAC.' },
    { q: 'How do you return to the previous version after a bad release?', opts: ['kubectl delete deploy', 'kubectl rollout undo deploy/web', 'kubectl scale --replicas=0', 'Reboot the nodes'], a: 1, why: 'rollout undo scales the previous ReplicaSet back up with a rolling update.' },
    { q: 'Which workload runs one pod on every node?', opts: ['Deployment', 'StatefulSet', 'DaemonSet', 'Job'], a: 2, why: 'DaemonSets suit log collectors and monitoring agents.' },
  ],
  networking: [
    { q: 'What does DNS do?', opts: ['Encrypts traffic', 'Turns a host name into an IP address', 'Balances load', 'Assigns MAC addresses'], a: 1, why: 'The resolver walks root → TLD → authoritative servers and caches the answer for the TTL.' },
    { q: 'What is the TCP three-way handshake?', opts: ['GET, POST, PUT', 'SYN, SYN-ACK, ACK', 'HELLO, CERT, DONE', 'PING, PONG, ACK'], a: 1, why: 'One round trip sets up sequence numbers before any data is sent.' },
    { q: 'How many addresses are in a /24 block?', opts: ['24', '128', '256', '65,536'], a: 2, why: '2^(32−24) = 2^8 = 256.' },
    { q: 'Which of these is a private IP range?', opts: ['8.8.8.0/24', '10.0.0.0/8', '1.1.1.0/24', '100.0.0.0/8'], a: 1, why: 'Private ranges: 10/8, 172.16/12 and 192.168/16. They are never routed on the internet.' },
    { q: 'A router has routes 0.0.0.0/0, 10.0.0.0/16 and 10.0.11.0/24. Which wins for 10.0.11.40?', opts: ['0.0.0.0/0', '10.0.0.0/16', '10.0.11.0/24', 'The first one listed'], a: 2, why: 'Longest prefix match: the most specific route wins.' },
    { q: 'What can a layer 7 load balancer do that layer 4 cannot?', opts: ['Use TCP', 'Route by URL path or host', 'Forward packets faster', 'Use IP addresses'], a: 1, why: 'L7 understands HTTP, so it can send /api to one service and / to another.' },
    { q: 'What does a TLS certificate prove?', opts: ['The server is fast', 'The server really owns the domain name', 'The data is compressed', 'The client is logged in'], a: 1, why: 'A chain to a trusted root CA plus a matching name proves identity.' },
    { q: 'When should you use UDP rather than TCP?', opts: ['Bank transfers', 'Database queries', 'Live video or DNS, where speed beats resending', 'File downloads'], a: 2, why: 'UDP has no handshake or resends; late packets are useless for live media anyway.' },
    { q: 'Which port does HTTPS use by default?', opts: ['22', '80', '443', '8080'], a: 2, why: '22 SSH, 53 DNS, 80 HTTP, 443 HTTPS.' },
    { q: 'You cannot reach a service. What is a good first step?', opts: ['Reboot the server', 'Check the name resolves with dig', 'Reinstall the app', 'Open every port'], a: 1, why: 'Go bottom up: DNS → route → port (nc) → HTTP/TLS (curl -v) → logs.' },
  ],
  git: [
    { q: 'What are the three areas a change moves through in Git?', opts: ['Working directory, staging area, repository', 'Local, cloud, backup', 'Draft, review, merge', 'Branch, tag, remote'], a: 0, why: 'You edit in the working directory, git add stages, git commit records it in the repository.' },
    { q: 'What does git blame app.py show?', opts: ['Who broke the build', 'For each line, the last commit and author that changed it', 'Failed tests', 'Unstaged changes'], a: 1, why: 'Useful to find the commit (and its message) behind a confusing line.' },
    { q: 'Which command shows which files are modified, staged or untracked?', opts: ['git log', 'git status', 'git diff --stat', 'git show'], a: 1, why: 'git status is the command to run whenever you are unsure what state you are in.' },
    { q: 'What does git diff show with no arguments?', opts: ['Staged changes', 'Unstaged changes in your working directory', 'The last commit', 'Differences between branches'], a: 1, why: 'git diff --staged shows what is already staged.' },
    { q: 'How do you create a new branch and switch to it in one command?', opts: ['git branch -m feature', 'git switch -c feature', 'git merge feature', 'git push feature'], a: 1, why: 'git switch -c (or the older git checkout -b) creates and switches.' },
    { q: 'What is HEAD?', opts: ['The first commit', 'A pointer to the commit you currently have checked out', 'The remote server', 'The newest tag'], a: 1, why: 'HEAD usually points at a branch, which points at its latest commit.' },
    { q: 'git pull is the same as…', opts: ['git fetch + git merge (or rebase)', 'git push + git fetch', 'git clone', 'git reset'], a: 0, why: 'fetch downloads; merge or rebase integrates. Use git pull --rebase for a linear history.' },
    { q: 'git push is rejected with "Updates were rejected because the remote contains work that you do not have". What now?', opts: ['git push --force', 'git pull (or pull --rebase), fix any conflicts, then push', 'Delete the remote branch', 'Clone again'], a: 1, why: 'Integrate the remote work first. Never force-push a shared branch.' },
    { q: 'What does a merge conflict mean?', opts: ['Git crashed', 'Both branches changed the same lines and Git cannot choose', 'The branch names clash', 'You have no permission'], a: 1, why: 'Edit the file, keep the right lines, remove the <<<<<<< ======= >>>>>>> markers, git add, then commit.' },
    { q: 'What is a fast-forward merge?', opts: ['A merge that skips tests', 'When the target branch has no new commits, so Git just moves its pointer forward', 'A merge with --force', 'A squash merge'], a: 1, why: 'No merge commit is needed because history is already linear.' },
    { q: 'Merge vs rebase: what does rebase do?', opts: ['Deletes the branch', 'Replays your commits on top of another branch, rewriting their IDs for a linear history', 'Creates a merge commit', 'Uploads commits'], a: 1, why: 'Rebase only your own unpushed or private work; never rebase commits others already use.' },
    { q: 'You committed a password last commit and have NOT pushed. Fastest fix?', opts: ['git revert HEAD', 'Remove it, git add, git commit --amend', 'git push --force', 'Delete the repository'], a: 1, why: 'Amend rewrites the unpushed commit. If it was pushed, rotate the secret: it is already exposed.' },
    { q: 'git revert vs git reset on a shared branch: which is safe?', opts: ['reset --hard', 'revert, because it adds a new commit that undoes the change', 'Both are equally safe', 'Neither works'], a: 1, why: 'revert keeps history intact for everyone. reset rewrites history.' },
    { q: 'What does git reset --hard HEAD~1 do?', opts: ['Undoes the last commit and throws away its changes', 'Keeps the changes staged', 'Reverts the last pushed commit', 'Deletes the branch'], a: 0, why: '--soft keeps changes staged, --mixed keeps them unstaged, --hard discards them.' },
    { q: 'Where can you often find a commit you "lost" after a bad reset?', opts: ['git log --all', 'git reflog', 'git stash list', 'GitHub trash'], a: 1, why: 'reflog records every move of HEAD for weeks, so you can check out or reset to the lost commit.' },
    { q: 'What does git stash do?', opts: ['Deletes changes', 'Shelves uncommitted changes so you can switch branches, and git stash pop restores them', 'Pushes to a hidden branch on GitHub', 'Squashes commits'], a: 1, why: 'Handy when you must fix something urgent on another branch.' },
    { q: 'What is .gitignore for?', opts: ['Ignoring merge conflicts', 'Listing files Git should not track, like node_modules or .env', 'Hiding branches', 'Skipping tests'], a: 1, why: 'Already tracked files must be removed with git rm --cached before .gitignore applies.' },
    { q: 'Which command clones a repository?', opts: ['git copy URL', 'git clone URL', 'git init URL', 'git fetch URL'], a: 1, why: 'clone downloads the full history and sets up the origin remote.' },
    { q: 'What is origin?', opts: ['The first commit', 'The default name for the remote you cloned from', 'The main branch', 'A GitHub feature'], a: 1, why: 'git remote -v lists remotes and their URLs.' },
    { q: 'What does git log --oneline --graph show?', opts: ['Only merge commits', 'A compact history with branch lines drawn', 'File sizes', 'Remote URLs'], a: 1, why: 'A quick way to see how branches diverged and merged.' },
    { q: 'What is a pull request (merge request)?', opts: ['A git command', 'A request on GitHub/GitLab to review and merge one branch into another', 'A forced pull', 'A backup'], a: 1, why: 'PRs are where code review, CI checks and approvals happen.' },
    { q: 'What do branch protection rules on main usually enforce?', opts: ['Faster pushes', 'No direct pushes; changes come through reviewed PRs with passing checks', 'Automatic rebase', 'Larger file limits'], a: 1, why: 'They also block force-pushes and deletion of main.' },
    { q: 'What is a tag typically used for?', opts: ['Temporary work', 'Marking a release, like v1.4.0', 'Hiding commits', 'Naming remotes'], a: 1, why: 'Annotated tags (git tag -a) store who tagged it and when; push them with git push --tags.' },
    { q: 'What does git cherry-pick <commit> do?', opts: ['Deletes a commit', 'Applies one specific commit onto your current branch', 'Merges a whole branch', 'Signs a commit'], a: 1, why: 'Common for bringing a single hotfix to a release branch.' },
    { q: 'Trunk-based development means…', opts: ['Long-lived feature branches for months', 'Small, short-lived branches merged into main often, with feature flags for unfinished work', 'No branches at all, ever', 'Only one developer'], a: 1, why: 'Frequent small merges avoid painful conflicts and fit continuous delivery.' },
    { q: 'You see "detached HEAD". What happened?', opts: ['The repo is corrupt', 'You checked out a commit or tag directly, not a branch', 'The remote is down', 'HEAD was deleted'], a: 1, why: 'Create a branch (git switch -c name) if you want to keep commits made there.' },
    { q: 'What does git fetch do on its own?', opts: ['Downloads new commits from the remote without changing your branches', 'Merges remote changes', 'Pushes your commits', 'Deletes old branches'], a: 0, why: 'It is safe: inspect with git log origin/main before merging.' },
    { q: 'What makes a good commit message?', opts: ['"fix"', 'A short imperative summary of what and why, e.g. "Fix timeout in payment client"', 'The ticket number only', 'The list of changed files'], a: 1, why: 'Future you reads history; make it explain the change.' },
    { q: 'Which command undoes changes to one file in your working directory?', opts: ['git restore app.py', 'git rm app.py', 'git revert app.py', 'git reset --hard'], a: 0, why: 'git restore --staged app.py unstages it instead.' },
    { q: 'What is the safest way to force-push if you really must?', opts: ['git push -f', 'git push --force-with-lease', 'git push --all', 'Delete and recreate the branch'], a: 1, why: '--force-with-lease refuses if someone else pushed in the meantime.' },
    { q: 'What does git add do?', opts: ['Saves a commit', 'Moves changes into the staging area', 'Uploads to GitHub', 'Creates a branch'], a: 1, why: 'add chooses what goes into the next commit; commit saves it.' },
    { q: 'What is a branch in Git?', opts: ['A full copy of the repo', 'A movable pointer to a commit', 'A folder', 'A remote server'], a: 1, why: 'Creating a branch just writes a tiny pointer file, which is why branches are cheap.' },
    { q: 'What is the difference between git fetch and git pull?', opts: ['None', 'pull = fetch + merge', 'fetch also merges', 'pull only works on main'], a: 1, why: 'fetch only downloads; pull also merges (or rebases) into your branch.' },
    { q: 'A commit is already pushed to a shared branch. How do you undo it?', opts: ['git reset --hard', 'git revert', 'Delete the branch', 'git commit --amend'], a: 1, why: 'revert adds a new undo commit without rewriting shared history.' },
    { q: 'What is the golden rule of rebasing?', opts: ['Always rebase main', 'Never rebase commits others have pulled', 'Rebase only on Fridays', 'Rebase instead of committing'], a: 1, why: 'Rebasing rewrites hashes; doing it to shared commits breaks teammates.' },
    { q: 'When does a merge conflict happen?', opts: ['When two branches change the same lines', 'Whenever you merge', 'When files are renamed', 'When you push'], a: 0, why: 'Git cannot guess which change is right, so it asks you.' },
    { q: 'You deleted a branch by mistake. How can you recover it?', opts: ['It is gone forever', 'Find the commit in git reflog and recreate the branch', 'git restore --branch', 'Ask GitHub support'], a: 1, why: 'Deleting a branch removes only the pointer; reflog still knows the commit.' },
    { q: 'You committed an API key. What is the most important first step?', opts: ['Delete it in a new commit', 'Rotate the key immediately', 'Make the repo private', 'Rename the file'], a: 1, why: 'Assume it is stolen. Rotate first, then clean history, then prevent it.' },
    { q: 'What does squash merge do?', opts: ['Deletes the branch history', 'Combines a PR into one commit on main', 'Merges without review', 'Rebases main'], a: 1, why: 'One tidy commit per pull request, easy to read and revert.' },
    { q: 'Why keep pull requests small?', opts: ['GitHub limits size', 'They get reviewed faster and more carefully', 'They run faster', 'Small PRs skip CI'], a: 1, why: 'Reviewers give real feedback on 100 lines and a quick "LGTM" on 3,000.' },
  ],
  cicd: [
    { q: 'What is continuous integration?', opts: ['Deploying every night', 'Merging small changes often, each built and tested automatically', 'Writing tests later', 'Using one big branch'], a: 1, why: 'CI catches problems while changes are small and fresh.' },
    { q: 'Continuous delivery vs continuous deployment?', opts: ['Same thing', 'Deployment removes the manual approval to production', 'Delivery is faster', 'Deployment skips tests'], a: 1, why: 'Delivery: always releasable with one click. Deployment: every green change goes live.' },
    { q: 'Why build the image once and reuse it?', opts: ['To save disk', 'So what you tested is exactly what you ship', 'Registries require it', 'It is faster to type'], a: 1, why: 'Tag it with the commit hash and promote the same artifact everywhere.' },
    { q: 'In GitHub Actions, what does needs: [lint, test] do?', opts: ['Runs them in parallel with the job', 'Makes the job wait for lint and test to pass', 'Skips lint and test', 'Installs them'], a: 1, why: 'Jobs run in parallel by default; needs creates order.' },
    { q: 'What is the safest way for CI to access AWS?', opts: ['Access keys in the repo', 'Access keys in a secret', 'OIDC with a short-lived role', 'Root credentials'], a: 2, why: 'OIDC gives temporary credentials scoped to the repo and branch; nothing long-lived is stored.' },
    { q: 'What is a canary deployment?', opts: ['Deploying at night', 'Sending a small share of traffic to the new version first', 'Two full environments', 'Deploying to one region'], a: 1, why: 'Watch metrics on 5% before going to 100%, and abort if errors rise.' },
    { q: 'Blue-green deployment gives you:', opts: ['Lower cost', 'An instant switch and instant rollback', 'No need for testing', 'Gradual traffic'], a: 1, why: 'Flip the load balancer between two full environments; the cost is double capacity during release.' },
    { q: 'In GitOps, how does a change reach the cluster?', opts: ['CI runs kubectl apply', 'An agent in the cluster pulls it from git', 'Someone SSHs in', 'Email approval'], a: 1, why: 'Argo CD or Flux sync the cluster to what the config repo says.' },
    { q: 'How should you handle a flaky test?', opts: ['Re-run until green', 'Delete it', 'Reproduce, quarantine with a ticket, fix the cause', 'Add sleep(10)'], a: 2, why: 'Flaky tests destroy trust in the pipeline.' },
    { q: 'Which is a DORA metric?', opts: ['Lines of code', 'Number of servers', 'Change failure rate', 'Test count'], a: 2, why: 'DORA: deploy frequency, lead time, change failure rate, time to restore.' },
  ],
  aws: [
    { q: 'Why run an app in at least two Availability Zones?', opts: ['It is cheaper', 'So one data center failing does not take you down', 'AWS requires it', 'For lower latency'], a: 1, why: 'AZs are separate buildings with their own power and network.' },
    { q: 'What makes a subnet public?', opts: ['Its name', 'A route to an internet gateway', 'A large CIDR', 'Having EC2 in it'], a: 1, why: 'The route table sends 0.0.0.0/0 to an internet gateway.' },
    { q: 'How do servers in a private subnet download updates?', opts: ['They cannot', 'Through a NAT gateway', 'Through the internet gateway directly', 'Through S3'], a: 1, why: 'NAT allows outbound connections but no inbound ones.' },
    { q: 'Security groups are:', opts: ['Stateless, subnet-level', 'Stateful, instance-level, allow-only', 'Only for S3', 'DNS rules'], a: 1, why: 'Replies are allowed automatically; NACLs are the stateless subnet-level layer.' },
    { q: 'What should an EC2 app use to access S3?', opts: ['Access keys in a .env file', 'An IAM role (instance profile)', 'The root account', 'A public bucket'], a: 1, why: 'Roles give temporary, auto-rotated credentials with no keys on disk.' },
    { q: 'Which S3 setting most prevents data leaks?', opts: ['Versioning', 'Block Public Access', 'Lifecycle rules', 'Transfer acceleration'], a: 1, why: 'Many leaks come from public buckets; keep Block Public Access on.' },
    { q: 'ECS Fargate means:', opts: ['You manage EC2 hosts', 'AWS runs the compute; you pay per task', 'Kubernetes on AWS', 'A container registry'], a: 1, why: 'No servers to patch; pay per vCPU and memory per second.' },
    { q: 'Spot instances are best for:', opts: ['Primary databases', 'Interruptible work like CI and batch jobs', 'Long-running stateful apps', 'Domain controllers'], a: 1, why: 'Up to ~90% off, but AWS can reclaim them with 2 minutes notice.' },
    { q: 'RDS Multi-AZ is mainly for:', opts: ['Scaling reads', 'Automatic failover and high availability', 'Cheaper storage', 'Backups only'], a: 1, why: 'A synchronous standby takes over if the primary fails; read replicas scale reads.' },
    { q: 'Which often hides surprise costs?', opts: ['Inbound data', 'NAT gateway and cross-AZ data transfer', 'IAM users', 'Security groups'], a: 1, why: 'Use VPC endpoints for S3/ECR and watch egress.' },
  ],
  terraform: [
    { q: 'Terraform is:', opts: ['Imperative: you list the steps', 'Declarative: you describe the end state', 'A configuration tool for servers', 'A container runtime'], a: 1, why: 'You describe what should exist; Terraform works out the API calls.' },
    { q: 'What does terraform init do?', opts: ['Creates resources', 'Downloads providers and sets up the backend', 'Deletes state', 'Formats code'], a: 1, why: 'Run it once per checkout or after changing providers and modules.' },
    { q: 'In a plan, what does ~ mean?', opts: ['Create', 'Update in place', 'Destroy', 'Ignore'], a: 1, why: '+ create, ~ update, - destroy, -/+ replace.' },
    { q: 'What is the state file for?', opts: ['Logging', 'Mapping code addresses to real resource IDs', 'Storing secrets on purpose', 'Caching providers'], a: 1, why: 'Without state Terraform would not know which real resources are yours.' },
    { q: 'Where should team state live?', opts: ['On a laptop', 'In git', 'In a remote backend like S3 with locking and versioning', 'In an email'], a: 2, why: 'Shared, encrypted, versioned and locked so applies never collide.' },
    { q: 'What does state locking prevent?', opts: ['Reading state', 'Two applies changing state at the same time', 'Plans', 'Provider downloads'], a: 1, why: 'Concurrent applies could overwrite each other and corrupt state.' },
    { q: 'Someone changed a resource in the console. That is called:', opts: ['Drift', 'Import', 'Taint', 'Refresh'], a: 0, why: 'terraform plan reveals drift; apply to restore or update the code to match.' },
    { q: 'count vs for_each: which avoids recreating items when one is removed?', opts: ['count', 'for_each', 'Both equally', 'Neither'], a: 1, why: 'for_each uses stable keys; count re-indexes and shifts items.' },
    { q: 'You renamed a resource in code. How do you avoid destroy + create?', opts: ['A moved block', 'terraform destroy', 'Delete the state', 'Rename it in the console'], a: 0, why: 'moved { from = …, to = … } tells Terraform it is the same object.' },
    { q: 'Does sensitive = true keep a secret out of state?', opts: ['Yes', 'No, it only hides it from output', 'Only on S3 backends', 'Only for variables'], a: 1, why: 'State still holds it, so encrypt and restrict state, or use managed secrets.' },
  ],
  observability: [
    { q: 'Which metric type only goes up?', opts: ['Gauge', 'Counter', 'Histogram', 'Summary'], a: 1, why: 'Counters grow and reset on restart; use rate() on them.' },
    { q: 'How does Prometheus collect metrics?', opts: ['Apps push to it', 'It scrapes /metrics on a schedule', 'It reads log files', 'Through SNMP only'], a: 1, why: 'Pull model; a failed scrape sets up == 0.' },
    { q: 'What does rate(http_requests_total[5m]) give?', opts: ['Total requests ever', 'Per-second request rate over 5 minutes', 'Errors only', 'Latency'], a: 1, why: 'rate turns a counter into a per-second speed.' },
    { q: 'What is an exporter?', opts: ['A Grafana plugin', 'A program that exposes another system as Prometheus metrics', 'A log shipper', 'A backup tool'], a: 1, why: 'node_exporter, postgres_exporter, kube-state-metrics, blackbox.' },
    { q: 'The RED method tracks:', opts: ['Rate, Errors, Duration', 'RAM, Ephemeral, Disk', 'Requests, Events, Deploys', 'Reads, Edits, Deletes'], a: 0, why: 'RED for services; USE (utilisation, saturation, errors) for resources.' },
    { q: 'Why prefer p95/p99 latency over the average?', opts: ['Averages are hard to compute', 'Averages hide the slow tail users feel', 'Percentiles are cheaper', 'Grafana requires it'], a: 1, why: 'A fine average can hide a terrible experience for some users.' },
    { q: 'What should page an on-call engineer?', opts: ['CPU at 90% on one node', 'User-facing symptoms like high error rate', 'Any log warning', 'A pod restart'], a: 1, why: 'Page on symptoms; causes go to dashboards or tickets.' },
    { q: 'An SLO of 99.9% over 30 days gives an error budget of about:', opts: ['4 minutes', '43 minutes', '7 hours', '3 days'], a: 1, why: '0.1% of 30 days ≈ 43 minutes.' },
    { q: 'What does a distributed trace show?', opts: ['CPU usage', 'One request\'s path and timing across services', 'Disk space', 'All logs'], a: 1, why: 'Spans on a timeline show where the time went.' },
    { q: 'What links metrics, logs and traces together?', opts: ['The hostname', 'A trace ID', 'The timestamp only', 'The pod IP'], a: 1, why: 'Put trace_id in logs and exemplars to jump metric → trace → logs.' },
  ],
};
const PASS = 0.7;
const EXAM_SIZE = 10;

export default function Certification() {
  const [track, setTrack] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [view, setView] = useState(false);
  const [earned, setEarned] = useState<Record<string, { name: string; score: number; date: string }>>({});
  useEffect(() => { try { setEarned(JSON.parse(localStorage.getItem('opslab-certs') || '{}')); } catch {} }, []);

  const [qs, setQs] = useState<Q[]>([]);
  const done = track && picks.length === qs.length;
  const score = picks.filter((p, k) => p === qs[k]?.a).length;
  const cert0 = track ? earned[track] : undefined;
  const result = done || (view && !!cert0);
  const passed = done ? score / qs.length >= PASS : !!cert0;
  const t = TRACKS.find((x) => x.id === track);
  const save = () => {
    if (!track || !name.trim()) return;
    const n = { ...earned, [track]: { name: name.trim(), score: Math.round((score / qs.length) * 100), date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) } };
    setEarned(n); try { localStorage.setItem('opslab-certs', JSON.stringify(n)); } catch {}
  };
  const draw = (id: string) => { const all = [...BANK[id]]; for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; } return all.slice(0, EXAM_SIZE).map((x) => { const order = x.opts.map((_, k) => k); for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; } return { ...x, opts: order.map((k) => x.opts[k]), a: order.indexOf(x.a) }; }); };
  const start = (id: string) => { setTrack(id); setQs(draw(id)); setI(0); setPicks([]); setView(false); };
  const cert = track ? earned[track] : undefined;

  return (
    <>
      <Header active="certification" />
      <div className="pg">
        {!track ? (
          <>
            <div className="pg-head"><div><h1>Certification</h1><p>Pass a 10-question exam (drawn at random from the track's question pool) at {PASS * 100}% or more to earn a certificate for a track. Your certificates are saved in this browser.</p></div></div>
            <div className="cert-grid">
              {TRACKS.map((x, k) => {
                const ready = !!BANK[x.id]; const got = earned[x.id];
                return (
                  <div key={x.id} className="tcard" style={{ ['--tc' as string]: x.color }}>
                    <small style={{ color: x.color, fontWeight: 600 }}>Track {k + 1}</small>
                    <h3>{x.name}</h3>
                    <p>{ready ? (got ? `Certified · ${got.score}%` : '10 questions · about 5 minutes') : 'Exam coming soon'}</p>
                    <button className={ready ? 'btn pri' : 'btn'} disabled={!ready} onClick={() => { start(x.id); if (got) setView(true); }}>{got ? 'View certificate' : ready ? 'Start exam' : 'Soon'}</button>
                  </div>
                );
              })}
            </div>
          </>
        ) : !result ? (
          <div className="quiz panel">
            <div className="crumbs"><button className="btn" onClick={() => setTrack(null)}>← All exams</button><span className="sp" /><span className="chip">{t?.name} exam</span><span className="chip g">Question {i + 1} of {qs.length}</span></div>
            <div className="prog" style={{ marginTop: 14 }}><i style={{ width: `${(i / qs.length) * 100}%` }} /></div>
            <h2>{qs[i].q}</h2>
            <div className="opts">
              {qs[i].opts.map((o, k) => {
                const chosen = picks[i] !== undefined; const cls = !chosen ? '' : k === qs[i].a ? 'right' : k === picks[i] ? 'wrong' : '';
                return <button key={k} className={`opt ${cls}`} disabled={chosen} onClick={() => setPicks((p) => { const n = [...p]; n[i] = k; return n; })}><b>{'ABCD'[k]}</b>{o}</button>;
              })}
            </div>
            {picks[i] !== undefined && (
              <div className="key"><b className="t">{picks[i] === qs[i].a ? 'CORRECT' : 'NOT QUITE'}</b>{qs[i].why}</div>
            )}
            {picks[i] !== undefined && i < qs.length - 1 && <button className="btn pri" onClick={() => setI(i + 1)}>Next question →</button>}
          </div>
        ) : (
          <div className="quiz panel">
            <div className="crumbs"><button className="btn" onClick={() => setTrack(null)}>← All exams</button></div>
            <h2>{passed ? 'You passed!' : 'Not this time'}</h2>
            {done && <p className="big">{score} / {qs.length} correct · {Math.round((score / qs.length) * 100)}%</p>}
            {!passed && <><p>You need {PASS * 100}% to pass. Review the {t?.name} lessons and try again.</p><button className="btn pri" onClick={() => start(track!)}>Retake exam</button></>}
            {passed && done && !cert && (
              <form className="namebox" onSubmit={(e) => { e.preventDefault(); save(); }}>
                <label htmlFor="cert-name">Name to print on your certificate</label>
                <div><input id="cert-name" className="search" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" maxLength={60} required /><button className="btn pri">Create certificate</button></div>
              </form>
            )}
            {passed && cert && (
              <>
                <div className="certificate" id="certificate">
                  <div className="c-brand">The Ops Lab</div>
                  <div className="c-sub">Certificate of completion</div>
                  <div className="c-name">{cert.name}</div>
                  <div className="c-for">has passed the <b>{t?.name}</b> exam with a score of <b>{cert.score}%</b></div>
                  <div className="c-foot"><span>{cert.date}</span><span>theopslab · {track}-{cert.date.replace(/\s/g, '').toLowerCase()}</span></div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                  <button className="btn pri" onClick={() => window.print()}>Print or save as PDF</button>
                  <button className="btn" onClick={() => start(track!)}>Retake exam</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
