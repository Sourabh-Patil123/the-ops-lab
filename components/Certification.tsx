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
    { q: 'What is a Pod?', opts: ['A physical server', 'The smallest deployable unit: one or more containers sharing a network namespace and volumes', 'A Docker image', 'A namespace'], a: 1, why: 'Containers in one pod share an IP and can talk over localhost.' },
    { q: 'Deployment vs ReplicaSet?', opts: ['Same thing', 'A Deployment manages ReplicaSets to give rolling updates and rollbacks', 'ReplicaSets are newer', 'Deployments only run one pod'], a: 1, why: 'You normally create Deployments, never ReplicaSets directly.' },
    { q: 'Which Service type exposes an app only inside the cluster?', opts: ['NodePort', 'LoadBalancer', 'ClusterIP', 'ExternalName'], a: 2, why: 'ClusterIP is the default and gives a stable internal IP and DNS name.' },
    { q: 'What does an Ingress do?', opts: ['Stores secrets', 'Routes external HTTP(S) traffic to Services by host and path', 'Schedules pods', 'Scales nodes'], a: 1, why: 'It needs an ingress controller such as nginx or the AWS Load Balancer Controller.' },
    { q: 'Which component decides which node a new pod runs on?', opts: ['kubelet', 'kube-scheduler', 'kube-proxy', 'etcd'], a: 1, why: 'The scheduler checks resource requests, taints, affinity and more.' },
    { q: 'What runs on every node and starts the containers?', opts: ['kube-apiserver', 'kubelet', 'controller-manager', 'CoreDNS'], a: 1, why: 'kubelet talks to the container runtime and reports pod status.' },
    { q: 'Requests vs limits?', opts: ['Same thing', 'Requests are reserved for scheduling; limits are the maximum a container may use', 'Limits are for scheduling', 'Requests only apply to CPU'], a: 1, why: 'Going over the memory limit gets the container OOMKilled; over the CPU limit it is throttled.' },
    { q: 'A liveness probe failing causes:', opts: ['The pod is removed from the Service', 'The container is restarted', 'The node reboots', 'Nothing'], a: 1, why: 'Readiness controls traffic; liveness controls restarts.' },
    { q: 'Where do you put non-secret configuration like LOG_LEVEL?', opts: ['Secret', 'ConfigMap', 'PersistentVolume', 'Ingress'], a: 1, why: 'Mount it as files or inject it as environment variables.' },
    { q: 'What does a PersistentVolumeClaim do?', opts: ['Claims a node', 'Requests storage that survives pod restarts', 'Reserves CPU', 'Exposes a port'], a: 1, why: 'A StorageClass provisions the actual volume, e.g. an EBS disk.' },
    { q: 'When would you use a StatefulSet instead of a Deployment?', opts: ['Stateless web apps', 'Apps that need stable names and their own storage, like databases', 'Batch jobs', 'DaemonSets'], a: 1, why: 'Pods get ordered names (db-0, db-1) and their own PVCs.' },
    { q: 'What does a HorizontalPodAutoscaler change?', opts: ['Node size', 'The number of pod replicas based on metrics like CPU', 'Memory limits', 'The image tag'], a: 1, why: 'It needs metrics-server and resource requests to calculate utilisation.' },
    { q: 'Which command shows why a pod is failing, including events?', opts: ['kubectl get pods', 'kubectl describe pod NAME', 'kubectl top', 'kubectl version'], a: 1, why: 'Events at the bottom of describe often explain Pending, image pull and probe failures.' },
    { q: 'How do you see logs from the PREVIOUS crashed container?', opts: ['kubectl logs POD', 'kubectl logs POD --previous', 'kubectl describe logs', 'kubectl get logs'], a: 1, why: 'Without --previous you see the new container, which may not have logged anything yet.' },
    { q: 'ImagePullBackOff usually means:', opts: ['Out of memory', 'Wrong image name/tag or missing registry credentials', 'The node is full', 'A failing probe'], a: 1, why: 'Check the image name and imagePullSecrets, and that the tag exists.' },
    { q: 'What is a namespace for?', opts: ['Faster pods', 'Grouping and isolating resources, quotas and permissions within a cluster', 'Network encryption', 'Storing images'], a: 1, why: 'e.g. separate dev, staging and team namespaces with their own RBAC.' },
    { q: 'How do pods find a Service by name?', opts: ['/etc/hosts', 'Cluster DNS (CoreDNS): service.namespace.svc.cluster.local', 'Environment files only', 'They cannot'], a: 1, why: 'Within the same namespace the short name, like http://api, works.' },
    { q: 'kubectl apply vs kubectl create?', opts: ['Same', 'apply creates or updates declaratively from files; create fails if it already exists', 'create is newer', 'apply deletes first'], a: 1, why: 'apply fits GitOps and repeated deploys.' },
    { q: 'How do you watch a rollout finish?', opts: ['kubectl get rollout', 'kubectl rollout status deployment/web', 'kubectl wait pod', 'kubectl logs deploy'], a: 1, why: 'It waits until all new replicas are ready, or reports failure.' },
    { q: 'What does maxUnavailable: 0 in a rolling update mean?', opts: ['No pods are created', 'Never drop below the desired number of ready pods during the update', 'Update all at once', 'Pause the update'], a: 1, why: 'Combined with readiness probes, users never hit a broken pod.' },
    { q: 'What does RBAC control?', opts: ['Pod networking', 'Who (users, service accounts) can do which actions on which resources', 'Image size', 'Node scaling'], a: 1, why: 'Roles define permissions; RoleBindings attach them to subjects.' },
    { q: 'What is a taint for?', opts: ['Marking bad images', 'Keeping pods off a node unless they tolerate it', 'Encrypting secrets', 'Logging'], a: 1, why: 'Used for dedicated nodes, e.g. GPU nodes.' },
    { q: 'What does a Job do that a Deployment does not?', opts: ['Runs forever', 'Runs pods to completion, e.g. a migration or batch task', 'Exposes ports', 'Autoscales'], a: 1, why: 'A CronJob runs a Job on a schedule.' },
    { q: 'What does kubectl port-forward give you?', opts: ['A public URL', 'A local tunnel to a pod or service for debugging', 'A new Service', 'Node SSH'], a: 1, why: 'e.g. kubectl port-forward svc/api 8080:80, then curl localhost:8080.' },
    { q: 'What is Helm?', opts: ['A container runtime', 'A package manager for Kubernetes that templates and versions sets of manifests', 'A monitoring tool', 'A CNI plugin'], a: 1, why: 'helm upgrade --install deploys a chart; helm rollback reverts a release.' },
    { q: 'EKS manages which part for you?', opts: ['Your application code', 'The control plane (API server, etcd)', 'Your Docker images', 'Your DNS records'], a: 1, why: 'You still manage node groups (or use Fargate) and workloads.' },
    { q: 'Pods are Running but the Service returns nothing. What do you check?', opts: ['etcd backups', 'That the Service selector matches the pod labels and targetPort matches the container port', 'Node OS version', 'Ingress class'], a: 1, why: 'kubectl get endpoints svc-name shows whether any pods matched.' },
    { q: 'What is a NetworkPolicy?', opts: ['A firewall rule set controlling which pods can talk to which', 'A DNS setting', 'A load balancer', 'A node pool'], a: 0, why: 'By default all pods can reach each other; policies restrict that.' },
    { q: 'Why should containers set resource requests?', opts: ['Required by Docker', 'So the scheduler places pods sensibly and autoscalers can compute usage', 'To enable logging', 'To pull images faster'], a: 1, why: 'Without requests nodes can be overpacked and pods evicted.' },
    { q: 'What does kubectl get pods -o wide add?', opts: ['Logs', 'The pod IP and the node each pod runs on', 'YAML', 'Events'], a: 1, why: 'Helps spot all failing pods sharing one bad node.' },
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
    { q: 'What does the OSI layer 3 handle?', opts: ['Physical cables', 'IP addressing and routing between networks', 'HTTP', 'Encryption'], a: 1, why: 'Layer 4 is TCP/UDP ports; layer 7 is the application, like HTTP.' },
    { q: 'What is a subnet mask /16 in addresses?', opts: ['256', '65,536', '16', '4,096'], a: 1, why: '32 − 16 = 16 host bits, 2^16 = 65,536 addresses.' },
    { q: 'What does NAT do?', opts: ['Encrypts traffic', 'Translates private IPs to a public IP so private hosts can reach the internet', 'Resolves names', 'Balances load'], a: 1, why: 'A NAT gateway allows outbound connections but not inbound ones.' },
    { q: 'curl says "Connection refused". What does it mean?', opts: ['DNS failed', 'The host answered but nothing is listening on that port', 'A firewall dropped packets', 'TLS failed'], a: 1, why: 'A timeout, by contrast, usually means a firewall is dropping packets.' },
    { q: 'curl hangs and then times out. Most likely?', opts: ['Typo in the path', 'A firewall or security group is silently dropping packets', 'Wrong HTTP method', 'Server returned 500'], a: 1, why: 'Check security groups, NACLs and routes.' },
    { q: 'What does an A record map?', opts: ['Name to IPv4 address', 'Name to another name', 'Mail server', 'Name to IPv6'], a: 0, why: 'AAAA is IPv6, CNAME aliases one name to another, MX is mail.' },
    { q: 'What is TTL in DNS?', opts: ['Time to live: how long resolvers cache the answer', 'Transfer limit', 'Total traffic', 'TLS level'], a: 0, why: 'Lower TTLs before a migration so changes spread quickly.' },
    { q: 'Which command shows which ports are listening on a Linux server?', opts: ['ping', 'ss -tlnp', 'dig', 'traceroute'], a: 1, why: 'netstat -tlnp is the older equivalent.' },
    { q: 'What does traceroute show?', opts: ['Open ports', 'Each router hop on the path to a host', 'DNS records', 'Bandwidth'], a: 1, why: 'Where the stars (* * *) begin hints where packets are lost.' },
    { q: 'Ping works but the website does not load. Why might that be?', opts: ['DNS is broken', 'ICMP is allowed but the web port is blocked or nothing is listening', 'The cable is unplugged', 'The IP is wrong'], a: 1, why: 'Test the actual port with curl or nc -zv.' },
    { q: 'What is the loopback address?', opts: ['0.0.0.0', '127.0.0.1', '10.0.0.1', '255.255.255.255'], a: 1, why: 'localhost: the machine talking to itself.' },
    { q: 'Binding a server to 0.0.0.0 means:', opts: ['It is off', 'It listens on all network interfaces', 'Only localhost', 'Only IPv6'], a: 1, why: '127.0.0.1 would only accept connections from the same machine.' },
    { q: 'What does HTTP status 502 Bad Gateway usually mean?', opts: ['Client sent bad data', 'The proxy or load balancer got an invalid response from the backend', 'Not found', 'Unauthorized'], a: 1, why: '503 = no healthy backend, 504 = backend too slow.' },
    { q: 'What does HTTP 401 vs 403 mean?', opts: ['Same', '401 = not authenticated; 403 = authenticated but not allowed', '401 = forbidden; 403 = missing', 'Both are server errors'], a: 1, why: '4xx are client-side problems, 5xx server-side.' },
    { q: 'What is TLS termination at a load balancer?', opts: ['Blocking TLS', 'The load balancer decrypts HTTPS and forwards traffic to the backends', 'Ending a session', 'Renewing certificates'], a: 1, why: 'Certificates then live in one place, e.g. ACM on an ALB.' },
    { q: 'Which ports do SSH and HTTP use by default?', opts: ['21 and 25', '22 and 80', '23 and 8080', '3389 and 443'], a: 1, why: 'HTTPS is 443, RDP 3389, PostgreSQL 5432, MySQL 3306.' },
    { q: 'What is a CIDR block like 10.0.0.0/16 used for in AWS?', opts: ['A DNS zone', 'The IP range of a VPC', 'A security group', 'A route'], a: 1, why: 'Subnets carve smaller ranges, e.g. /24, out of it.' },
    { q: 'What does a reverse proxy do?', opts: ['Hides the client from the server', 'Sits in front of servers and forwards client requests to them', 'Encrypts DNS', 'Assigns IPs'], a: 1, why: 'nginx in front of an app on 8080 is a reverse proxy.' },
    { q: 'What is the difference between a stateful and a stateless firewall?', opts: ['None', 'Stateful remembers connections and allows return traffic automatically; stateless needs explicit rules both ways', 'Stateless is more secure', 'Stateful only works for UDP'], a: 1, why: 'AWS security groups are stateful; NACLs are stateless.' },
    { q: 'What does DHCP do?', opts: ['Resolves names', 'Automatically assigns IP addresses and network settings to devices', 'Encrypts traffic', 'Routes packets'], a: 1, why: 'Without it every device would need a manual IP.' },
    { q: 'What is a VPN for?', opts: ['Faster internet', 'An encrypted tunnel connecting a device or network to a private network', 'DNS caching', 'Load balancing'], a: 1, why: 'Site-to-site VPNs connect offices or data centres to a VPC.' },
    { q: 'nslookup or dig returns NXDOMAIN. What does that mean?', opts: ['Server is down', 'The name does not exist in DNS', 'Timeout', 'Wrong port'], a: 1, why: 'Check for typos or a missing record.' },
    { q: 'What is a default gateway?', opts: ['The DNS server', 'The router a host sends traffic to when the destination is outside its own subnet', 'The firewall', 'The load balancer'], a: 1, why: 'In a route table it is the 0.0.0.0/0 route.' },
    { q: 'What does curl -v help you see?', opts: ['Only the body', 'Each step: DNS resolution, TCP connect, TLS handshake, request and response headers', 'Disk usage', 'Open ports'], a: 1, why: 'It shows exactly where a request fails.' },
    { q: 'What does keep-alive in HTTP do?', opts: ['Retries failed requests', 'Reuses one TCP connection for several requests', 'Keeps servers awake', 'Caches pages'], a: 1, why: 'It avoids a new handshake for every request.' },
    { q: 'What is latency?', opts: ['Amount of data per second', 'The time for a request or packet to travel and get a response', 'Packet loss', 'Number of hops'], a: 1, why: 'Bandwidth is how much; latency is how long.' },
    { q: 'Why do you need a load balancer health check?', opts: ['For DNS', 'So traffic only goes to instances that are actually working', 'To encrypt traffic', 'To save cost'], a: 1, why: 'Failing targets are removed until they recover.' },
    { q: 'What is the purpose of a CDN?', opts: ['Store databases', 'Cache content at locations close to users for speed and to protect the origin', 'Assign IPs', 'Run containers'], a: 1, why: 'CloudFront is AWS\'s CDN.' },
    { q: 'IPv4 vs IPv6 address length?', opts: ['32 vs 128 bits', '16 vs 64 bits', '64 vs 256 bits', 'Same'], a: 0, why: 'IPv6 exists because IPv4 addresses ran out.' },
    { q: 'What does a 301 redirect mean?', opts: ['Temporary move', 'Moved permanently: clients and browsers should use the new URL', 'Server error', 'Not modified'], a: 1, why: '302/307 are temporary. Never redirect HTTP to HTTPS until HTTPS works.' },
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
    { q: 'What usually triggers a CI pipeline?', opts: ['A daily email', 'A push or pull request to the repository (via a webhook)', 'A manual server reboot', 'A DNS change'], a: 1, why: 'Every change gets built and tested automatically.' },
    { q: 'What is a build artifact?', opts: ['A log file', 'The packaged output of a build that gets deployed, e.g. a .jar, .war or Docker image', 'A test report', 'A git tag'], a: 1, why: 'Build it once, store it, deploy the same artifact everywhere.' },
    { q: 'What does Maven\'s mvn clean package do?', opts: ['Deploys to production', 'Compiles, runs unit tests and packages the app into a .jar/.war', 'Installs Java', 'Starts Tomcat'], a: 1, why: 'Its configuration lives in pom.xml.' },
    { q: 'What is SonarQube used for?', opts: ['Storing artifacts', 'Static code analysis with a quality gate (bugs, code smells, coverage)', 'Deploying containers', 'Monitoring servers'], a: 1, why: 'A failed quality gate can stop the pipeline.' },
    { q: 'Why store artifacts in Nexus/Artifactory rather than on the build server?', opts: ['It is faster to build', 'Versioned, durable storage that survives build server loss and enables rollback', 'Required by Maven', 'It encrypts code'], a: 1, why: 'Images go to a registry like ECR or Docker Hub for the same reason.' },
    { q: 'What is a Jenkinsfile?', opts: ['A Jenkins plugin', 'The pipeline defined as code in the repository', 'A log file', 'A server config'], a: 1, why: 'Pipeline as code is reviewed and versioned like the app.' },
    { q: 'What is a quality gate?', opts: ['A firewall', 'A set of conditions the code must meet for the pipeline to continue', 'A deployment slot', 'A branch rule'], a: 1, why: 'e.g. no new critical issues, coverage ≥ 80% on new code.' },
    { q: 'Where should pipeline secrets live?', opts: ['In the Jenkinsfile', 'In the CI system\'s secret store or a vault, injected at run time', 'In the README', 'In the Docker image'], a: 1, why: 'Prefer short-lived credentials such as OIDC over stored keys.' },
    { q: 'What does a rolling deployment do?', opts: ['Replaces all servers at once', 'Replaces instances a few at a time while the rest keep serving', 'Runs two full environments', 'Deploys only to staging'], a: 1, why: 'It is the Kubernetes default.' },
    { q: 'What does "shift left" mean?', opts: ['Moving servers', 'Testing and checking security earlier in the pipeline', 'Releasing on Mondays', 'Using older tools'], a: 1, why: 'Problems found early are cheaper to fix.' },
    { q: 'What is a feature flag?', opts: ['A git tag', 'A runtime switch to turn features on/off without redeploying', 'A pipeline stage', 'A build parameter'], a: 1, why: 'Lets you deploy unfinished code safely and roll back instantly.' },
    { q: 'Why run unit tests before integration tests?', opts: ['Required order', 'They are fast and cheap, so failures surface quickly', 'They test more', 'They need the database'], a: 1, why: 'The test pyramid: many fast unit tests, fewer slow end-to-end tests.' },
    { q: 'What is a smoke test after deploy?', opts: ['A load test', 'A quick check that the app started and key endpoints respond', 'A security scan', 'A code review'], a: 1, why: 'If it fails, roll back immediately.' },
    { q: 'How do you speed up dependency installs in CI?', opts: ['Disable tests', 'Cache dependencies keyed on the lockfile', 'Use a bigger repo', 'Run nightly'], a: 1, why: 'The cache is only rebuilt when dependencies change.' },
    { q: 'Why should CI use npm ci instead of npm install?', opts: ['It is newer', 'It installs exactly what the lockfile says, reproducibly', 'It skips tests', 'It installs globally'], a: 1, why: 'And it fails if package.json and the lockfile disagree.' },
    { q: 'What is a pipeline "stage"?', opts: ['A server', 'A named step group like build, test, scan, deploy', 'A branch', 'A container'], a: 1, why: 'Stages make progress and failures easy to see.' },
    { q: 'What does an environment approval gate do?', opts: ['Speeds deploys', 'Requires a person to approve before deploying to a protected environment like production', 'Runs tests', 'Creates branches'], a: 1, why: 'Common for production with continuous delivery.' },
    { q: 'What is Argo CD?', opts: ['A CI server', 'A GitOps tool that keeps a Kubernetes cluster in sync with manifests in Git', 'A test framework', 'A registry'], a: 1, why: 'It pulls changes from Git rather than CI pushing into the cluster.' },
    { q: 'How do you roll back a bad release quickly?', opts: ['Rebuild from scratch', 'Redeploy the previous versioned artifact (or flip a feature flag)', 'Delete the server', 'Edit code on the server'], a: 1, why: 'Immutable, versioned artifacts make rollback fast and safe.' },
    { q: 'Which AWS service builds and tests code?', opts: ['CodeDeploy', 'CodeBuild', 'CodeCommit', 'CloudFormation'], a: 1, why: 'CodePipeline orchestrates; CodeDeploy deploys.' },
    { q: 'What does a webhook do in CI/CD?', opts: ['Stores secrets', 'Notifies the CI server instantly when something happens in the repository', 'Merges branches', 'Builds images'], a: 1, why: 'Faster than having Jenkins poll the repository.' },
    { q: 'What is trunk-based development?', opts: ['Long-lived branches', 'Small, frequent merges to main, with feature flags for unfinished work', 'No version control', 'Only one developer'], a: 1, why: 'It pairs well with continuous integration.' },
    { q: 'Why tag images with the git commit SHA?', opts: ['Shorter names', 'Every image traces back to exact code, and rollbacks are precise', 'Required by Docker', 'Faster pulls'], a: 1, why: '"latest" tells you nothing about what is running.' },
    { q: 'What is a matrix build?', opts: ['A database job', 'Running the same job across several versions or platforms in parallel', 'A deploy strategy', 'A test report'], a: 1, why: 'e.g. Node 20 and 22 on Linux and Windows.' },
    { q: 'A pipeline passes locally but fails in CI. Common cause?', opts: ['CI is broken', 'Environment differences: tool versions, missing env vars, uncommitted files, no lockfile', 'Network is slow', 'Too many tests'], a: 1, why: 'Pin versions and run CI\'s container image locally to reproduce.' },
    { q: 'What does "build once, deploy many" prevent?', opts: ['Slow builds', 'Shipping something different to production than what was tested', 'Merge conflicts', 'Secret leaks'], a: 1, why: 'Config differs per environment; the artifact does not.' },
    { q: 'What is a DORA "change failure rate"?', opts: ['Build time', 'The share of deployments that cause a failure in production', 'Test coverage', 'Number of commits'], a: 1, why: 'The other three: deployment frequency, lead time and time to restore.' },
    { q: 'What should happen when a security scan finds a critical vulnerability?', opts: ['Ignore it', 'Fail the pipeline (or block release) until it is fixed or explicitly accepted', 'Deploy anyway', 'Delete the scanner'], a: 1, why: 'Tools like Trivy scan images and dependencies.' },
    { q: 'What is Ansible typically used for in the chain?', opts: ['Compiling code', 'Configuring servers and deploying applications over SSH', 'Storing artifacts', 'Static analysis'], a: 1, why: 'It is agentless and uses YAML playbooks.' },
    { q: 'Why keep PR pipelines under ~10 minutes?', opts: ['To save disk', 'Fast feedback keeps developers productive and changes small', 'Required by GitHub', 'To avoid caching'], a: 1, why: 'Move slow end-to-end tests to after merge or nightly.' },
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
    { q: 'What is an AMI?', opts: ['A billing report', 'A machine image an EC2 instance boots from', 'A network', 'A database'], a: 1, why: 'Custom AMIs bake your app or setup in for faster launches.' },
    { q: 'What does a launch template define?', opts: ['A VPC', 'How to launch instances: AMI, instance type, security groups, IAM role, user data', 'A billing alarm', 'A DNS zone'], a: 1, why: 'Auto Scaling groups use it to create identical instances.' },
    { q: 'What does an Auto Scaling group do?', opts: ['Backs up databases', 'Keeps a number of instances running, replaces unhealthy ones and scales on metrics', 'Routes DNS', 'Stores logs'], a: 1, why: 'e.g. target tracking at 70% average CPU.' },
    { q: 'New ASG instances keep being terminated as unhealthy. A likely cause?', opts: ['Too much CPU', 'The load balancer cannot reach the app port (security group) or the health check path is wrong', 'Wrong region', 'Too many tags'], a: 1, why: 'Check target health reasons and the app security group inbound rules.' },
    { q: 'What is an internal load balancer for?', opts: ['Public websites', 'Balancing traffic between tiers inside the VPC, not reachable from the internet', 'DNS', 'Storage'], a: 1, why: 'e.g. web tier → internal ALB → app tier.' },
    { q: 'What is user data on EC2?', opts: ['Customer records', 'A script that runs at first boot, e.g. to install and start software', 'IAM policies', 'Billing tags'], a: 1, why: 'Use -y with package installs because nobody can answer prompts.' },
    { q: 'What does IAM stand for and do?', opts: ['Internet Access Manager', 'Identity and Access Management: who can do what on which resources', 'Instance Auto Monitor', 'Image Access Mode'], a: 1, why: 'Policies are JSON documents of allowed or denied actions.' },
    { q: 'Least privilege means:', opts: ['Give admin to save time', 'Grant only the permissions actually needed', 'No passwords', 'Only root user'], a: 1, why: 'A compromised app then cannot do much damage.' },
    { q: 'Why should you not use the root account day to day?', opts: ['It is slow', 'It has unlimited power and cannot be restricted; protect it with MFA and lock it away', 'It costs more', 'It is deprecated'], a: 1, why: 'Use IAM users/roles or SSO instead.' },
    { q: 'How do you share a private S3 object for 10 minutes?', opts: ['Make the bucket public', 'Create a presigned URL', 'Email the file', 'Disable encryption'], a: 1, why: 'aws s3 presign s3://bucket/key --expires-in 600' },
    { q: 'What does an S3 lifecycle rule do?', opts: ['Deletes the bucket', 'Moves objects to cheaper storage classes or deletes them after a set time', 'Encrypts data', 'Versions objects'], a: 1, why: 'e.g. logs to Glacier after 30 days, delete after a year.' },
    { q: 'What is CloudWatch?', opts: ['A CDN', 'AWS monitoring: metrics, logs, alarms and dashboards', 'A database', 'A VPN'], a: 1, why: 'CloudTrail is different: it records API calls (who did what).' },
    { q: 'Someone deleted a security group rule. Where do you find who did it?', opts: ['CloudWatch metrics', 'CloudTrail', 'S3 access logs', 'Cost Explorer'], a: 1, why: 'CloudTrail logs every API call with the identity that made it.' },
    { q: 'What is Route 53?', opts: ['A router', 'AWS\'s DNS service', 'A VPN', 'A firewall'], a: 1, why: 'Alias records point domains at load balancers and CloudFront.' },
    { q: 'What is the difference between an EBS volume and S3?', opts: ['Same', 'EBS is a block disk attached to one instance; S3 is object storage over HTTPS', 'S3 is faster for databases', 'EBS is global'], a: 1, why: 'EBS volumes live in one AZ; snapshots back them up.' },
    { q: 'How do you connect to a private EC2 instance without SSH or a bastion?', opts: ['Public IP', 'SSM Session Manager', 'Telnet', 'RDP'], a: 1, why: 'Needs the SSM agent and an instance role.' },
    { q: 'What is an Elastic IP?', opts: ['A load balancer', 'A static public IPv4 address you can move between instances', 'A private IP', 'A VPC'], a: 1, why: 'Unattached Elastic IPs cost money.' },
    { q: 'Which pricing option suits steady 24/7 workloads?', opts: ['Spot only', 'Savings Plans or Reserved Instances', 'On-demand always', 'Free tier'], a: 1, why: 'Commit to usage for a large discount.' },
    { q: 'What is AWS Lambda?', opts: ['A database', 'Serverless functions that run on events and bill per request and duration', 'A VM type', 'A CDN'], a: 1, why: 'Max 15-minute runs; good for event-driven glue code.' },
    { q: 'What is a VPC endpoint for S3 useful for?', opts: ['Public access', 'Private subnets reach S3 without a NAT gateway, saving cost', 'Encrypting S3', 'Faster DNS'], a: 1, why: 'Gateway endpoints for S3/DynamoDB are free.' },
    { q: 'ALB returns 504 Gateway Timeout. Likely cause?', opts: ['No targets', 'The target took too long to respond', 'Bad request', 'DNS error'], a: 1, why: '503 = no healthy targets; 502 = bad response.' },
    { q: 'Why store app code builds in S3 and copy them to EC2 with aws s3 cp?', opts: ['S3 runs the code', 'S3 is durable central storage; the EC2 instance downloads and runs the build', 'It replaces Git', 'It is required'], a: 1, why: 'Execution happens on EC2; S3 only stores.' },
    { q: 'What is the AWS Shared Responsibility Model?', opts: ['AWS does everything', 'AWS secures the cloud infrastructure; you secure what you put in it (data, IAM, OS patches, network rules)', 'You secure data centres', 'Only for enterprises'], a: 1, why: 'Misconfigured IAM or open buckets are your responsibility.' },
    { q: 'How do you check which identity your AWS CLI is using?', opts: ['aws whoami', 'aws sts get-caller-identity', 'aws iam me', 'aws configure list-users'], a: 1, why: 'First thing to run when you get AccessDenied.' },
    { q: 'An app on EC2 gets AccessDenied on S3. First check?', opts: ['Reboot', 'Which role it uses and whether that role\'s policy allows the action on the right bucket ARN', 'Make the bucket public', 'Change region'], a: 1, why: 'Also check bucket policies and KMS key permissions.' },
    { q: 'What does AWS Budgets help with?', opts: ['Faster EC2', 'Alerts when spending crosses a threshold', 'Free credits', 'Backups'], a: 1, why: 'Pair with Cost Anomaly Detection.' },
    { q: 'What is CloudFormation?', opts: ['A monitoring tool', 'AWS\'s own infrastructure-as-code service', 'A CDN', 'A database'], a: 1, why: 'Terraform is the popular multi-cloud alternative.' },
    { q: 'What is an Availability Zone?', opts: ['A country', 'One or more separate data centres within a Region', 'A VPC', 'An edge location'], a: 1, why: 'Use at least two for high availability.' },
    { q: 'What does an RDS read replica help with?', opts: ['Failover only', 'Scaling read traffic', 'Encryption', 'Backups'], a: 1, why: 'Multi-AZ is for availability; replicas are for read performance.' },
    { q: 'What is the AWS Solutions Architect – Associate passing score?', opts: ['50%', '72% (720/1000)', '90%', '60%'], a: 1, why: 'Scored on a 100–1000 scale with 720 to pass; valid for 3 years.' },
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
    { q: 'What language are Terraform files written in?', opts: ['YAML', 'HCL (HashiCorp Configuration Language)', 'JSON only', 'Python'], a: 1, why: 'Files end in .tf.' },
    { q: 'What does terraform plan do?', opts: ['Creates resources', 'Shows what would change without changing anything', 'Deletes state', 'Formats code'], a: 1, why: 'Always read the plan before applying.' },
    { q: 'What does + in a plan mean?', opts: ['Destroy', 'Create', 'Update in place', 'Replace'], a: 1, why: '- destroy, ~ update in place, -/+ replace.' },
    { q: 'What is a provider?', opts: ['A cloud bill', 'A plugin that lets Terraform talk to an API like AWS', 'A module', 'A state backend'], a: 1, why: 'Pin provider versions and commit the lock file.' },
    { q: 'What is a module?', opts: ['A provider', 'A reusable folder of Terraform with inputs and outputs', 'A state file', 'A plan'], a: 1, why: 'Write a VPC once, use it for dev, staging and prod.' },
    { q: 'What is a data source?', opts: ['A database', 'A read-only lookup of something that already exists, like the latest AMI', 'A variable', 'An output'], a: 1, why: 'Data sources never create anything.' },
    { q: 'What does terraform fmt do?', opts: ['Validates logic', 'Rewrites files in the standard style', 'Formats the disk', 'Applies changes'], a: 1, why: 'Run fmt -check in CI.' },
    { q: 'What does terraform validate check?', opts: ['Cloud costs', 'Syntax and internal consistency without touching the cloud', 'Security', 'State'], a: 1, why: 'Needs init first so providers are available.' },
    { q: 'Where should you NOT store state?', opts: ['S3 with locking', 'Committed in Git', 'Terraform Cloud', 'A versioned bucket'], a: 1, why: 'State can contain secrets and must be shared and locked.' },
    { q: 'What does an output block do?', opts: ['Prints logs', 'Exposes values after apply, for people or other configurations', 'Deletes resources', 'Formats code'], a: 1, why: 'terraform output -raw NAME prints one value for scripts.' },
    { q: 'How do you pass different values per environment?', opts: ['Copy all code', 'Variables with a .tfvars file per environment', 'Edit state', 'Use outputs'], a: 1, why: 'e.g. terraform apply -var-file=prod.tfvars' },
    { q: 'What does terraform import do?', opts: ['Downloads modules', 'Brings an existing real resource under Terraform management', 'Copies state', 'Imports variables'], a: 1, why: 'Modern Terraform uses import blocks in code.' },
    { q: 'What does prevent_destroy do?', opts: ['Speeds up applies', 'Makes any plan that would destroy the resource fail', 'Encrypts state', 'Hides outputs'], a: 1, why: 'Use it on databases and other stateful resources.' },
    { q: 'What does create_before_destroy help avoid?', opts: ['Cost', 'Downtime when a resource must be replaced', 'Drift', 'Locking'], a: 1, why: 'The new one is created before the old one is removed.' },
    { q: 'A plan says "forces replacement" on a database. What do you do?', opts: ['Apply quickly', 'Stop and find which change forces it; avoid it or plan a data migration', 'Delete state', 'Run destroy'], a: 1, why: 'Replacement of a database means data loss unless handled.' },
    { q: 'What does terraform destroy do?', opts: ['Deletes the code', 'Destroys every resource in the state', 'Removes providers', 'Clears the cache'], a: 1, why: 'Never run it against production by accident.' },
    { q: 'What is the .terraform.lock.hcl file?', opts: ['The state', 'Records exact provider versions so everyone uses the same', 'A lock on the state', 'A secret store'], a: 1, why: 'Commit it to Git.' },
    { q: 'Why split state per environment and component?', opts: ['Required', 'Smaller blast radius and faster plans', 'Fewer providers', 'Cheaper cloud'], a: 1, why: 'A mistake in dev state cannot touch prod.' },
    { q: 'What does terraform state list show?', opts: ['Providers', 'Every resource address Terraform manages', 'Variables', 'Outputs'], a: 1, why: 'terraform state show ADDRESS prints one resource.' },
    { q: 'What does terraform plan -out=tfplan then apply tfplan guarantee?', opts: ['Faster apply', 'Exactly the reviewed changes are applied', 'No state', 'No locking'], a: 1, why: 'Standard in CI: plan on PR, apply the saved plan after approval.' },
    { q: 'What does ignore_changes do?', opts: ['Skips the plan', 'Stops Terraform reverting attributes changed by other systems', 'Ignores errors', 'Hides secrets'], a: 1, why: 'e.g. an autoscaler changing desired_capacity.' },
    { q: 'What is a remote backend?', opts: ['A provider', 'Where state is stored and locked for a team, e.g. S3', 'A module registry', 'A CI server'], a: 1, why: 'Configure it in the terraform block.' },
    { q: 'Terraform vs Ansible?', opts: ['Same tool', 'Terraform provisions infrastructure declaratively with state; Ansible configures servers by running tasks', 'Ansible creates VPCs better', 'Terraform only works on-prem'], a: 1, why: 'Often used together.' },
    { q: 'Error acquiring the state lock. What first?', opts: ['force-unlock immediately', 'Check whether another plan/apply is running and wait', 'Delete the state', 'Reinstall Terraform'], a: 1, why: 'force-unlock only when you are sure the holder crashed.' },
    { q: 'What is a local value (locals)?', opts: ['An environment variable', 'A named expression to avoid repetition inside a module', 'A state backend', 'A provider alias'], a: 1, why: 'e.g. common tags reused everywhere.' },
    { q: 'How do you use two AWS regions in one configuration?', opts: ['Two state files only', 'Two provider blocks with an alias, then provider = aws.alias on resources', 'Impossible', 'One module per region only'], a: 1, why: 'Aliases select which provider configuration a resource uses.' },
    { q: 'Why mark a variable sensitive = true?', opts: ['Encrypts it in state', 'Hides it in plan and output display', 'Stores it in Vault', 'Makes it required'], a: 1, why: 'It is still in state, so protect the state file.' },
    { q: 'What is drift detection?', opts: ['Moving regions', 'Running plan regularly to spot changes made outside Terraform', 'Upgrading providers', 'Formatting code'], a: 1, why: 'plan -detailed-exitcode returns 2 when changes exist.' },
    { q: 'What does terraform init -upgrade do?', opts: ['Upgrades Terraform itself', 'Allows newer provider and module versions within constraints', 'Upgrades state format', 'Upgrades AWS'], a: 1, why: 'Review the lock file diff afterwards.' },
    { q: 'What is the safest place to run terraform apply for production?', opts: ['A developer laptop', 'A CI/CD pipeline after review and approval', 'Any EC2 instance', 'The AWS console'], a: 1, why: 'One controlled path, with logs and limited credentials.' },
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
    { q: 'What are the three pillars of observability?', opts: ['CPU, RAM, disk', 'Metrics, logs and traces', 'Alerts, dashboards, runbooks', 'Dev, staging, prod'], a: 1, why: 'Metrics say something is wrong, logs say what happened, traces say where.' },
    { q: 'Gauge vs counter?', opts: ['Same', 'A gauge goes up and down (memory); a counter only goes up (requests)', 'Counters go down', 'Gauges are histograms'], a: 1, why: 'Use rate() on counters, not their raw value.' },
    { q: 'What does a histogram metric let you compute?', opts: ['Only averages', 'Percentiles like p95 latency', 'Log lines', 'Traces'], a: 1, why: 'histogram_quantile(0.95, sum by (le) (rate(x_bucket[5m])))' },
    { q: 'What does up == 0 mean in Prometheus?', opts: ['Target is healthy', 'The last scrape of that target failed', 'No data yet', 'CPU at zero'], a: 1, why: 'A classic alert: up == 0 for 5 minutes.' },
    { q: 'What is Alertmanager for?', opts: ['Storing metrics', 'Grouping, routing and silencing alerts to Slack, PagerDuty, email', 'Drawing dashboards', 'Scraping targets'], a: 1, why: 'It turns 50 similar alerts into one notification.' },
    { q: 'What is Grafana?', opts: ['A database', 'A tool to visualise data from sources like Prometheus, Loki and Tempo', 'An exporter', 'A log shipper'], a: 1, why: 'Dashboards, exploration and alerting.' },
    { q: 'What is the USE method for?', opts: ['Services', 'Resources: Utilisation, Saturation, Errors', 'Logs', 'Traces'], a: 1, why: 'RED is for services; USE is for resources like CPU or disks.' },
    { q: 'What is high cardinality, and why is it a problem?', opts: ['Too many dashboards', 'Labels with many unique values (like user_id) create huge numbers of series and exhaust memory', 'Too many alerts', 'Slow scrapes'], a: 1, why: 'Keep labels bounded; put IDs in logs or traces.' },
    { q: 'What is Loki?', opts: ['A metrics DB', 'A log system that indexes labels only, making it cheap to run', 'A tracer', 'An exporter'], a: 1, why: 'Query it with LogQL, e.g. {app="web"} |= "error".' },
    { q: 'What is an SLI?', opts: ['A contract', 'A measured indicator of service level, like the % of fast successful requests', 'A target', 'An alert'], a: 1, why: 'SLO is the target; SLA is the contract with penalties.' },
    { q: 'Why alert on symptoms rather than causes?', opts: ['Fewer metrics', 'Users feel symptoms (errors, latency); causes often do not need waking someone', 'Required by Prometheus', 'Cheaper'], a: 1, why: 'Causes go to dashboards or tickets.' },
    { q: 'What does the for: 10m clause on an alert do?', opts: ['Repeats every 10 minutes', 'The condition must hold for 10 minutes before firing, avoiding flapping', 'Silences for 10 minutes', 'Scrapes every 10 minutes'], a: 1, why: 'Pending alerts become firing after the duration.' },
    { q: 'Which exporter gives Linux host metrics like CPU and disk?', opts: ['blackbox_exporter', 'node_exporter', 'mysqld_exporter', 'pushgateway'], a: 1, why: 'It listens on port 9100.' },
    { q: 'What does the blackbox exporter do?', opts: ['Reads logs', 'Probes endpoints from outside (HTTP, TCP, ICMP) like a user would', 'Exports traces', 'Stores metrics'], a: 1, why: 'Great for uptime and certificate expiry checks.' },
    { q: 'What is a trace span?', opts: ['A log line', 'One timed unit of work within a request, with a parent', 'A metric', 'A dashboard'], a: 1, why: 'Spans together show where time went across services.' },
    { q: 'What is OpenTelemetry?', opts: ['A vendor', 'An open standard and SDKs for collecting metrics, logs and traces', 'A database', 'An alert tool'], a: 1, why: 'Instrument once, send to any backend.' },
    { q: 'What does sum by (status) (rate(http_requests_total[5m])) show?', opts: ['Total bytes', 'Requests per second grouped by status code', 'Latency', 'Error logs'], a: 1, why: 'Divide 5xx by the total for an error ratio.' },
    { q: 'Why is "average CPU across all servers" a weak alert?', opts: ['It is too noisy', 'One overloaded server hides behind healthy ones, and CPU is a cause, not a symptom', 'Prometheus cannot compute it', 'It is too expensive'], a: 1, why: 'Alert on user-facing symptoms per service.' },
    { q: 'What is a runbook?', opts: ['A script that runs alerts', 'Step-by-step instructions for responding to a specific alert', 'A Grafana panel', 'A log file'], a: 1, why: 'Link it from every alert annotation.' },
    { q: 'What does a burn-rate alert measure?', opts: ['Disk fill speed', 'How fast the error budget is being used up', 'CPU temperature', 'Log volume'], a: 1, why: 'Catches fast outages and slow leaks with few false alarms.' },
    { q: 'What is the Pushgateway for?', opts: ['Normal services', 'Short-lived batch jobs that finish before Prometheus can scrape them', 'Logs', 'Traces'], a: 1, why: 'Normal services should be scraped (pull).' },
    { q: 'Why log in JSON (structured logs)?', opts: ['Smaller files', 'Fields can be filtered and queried reliably', 'Faster disks', 'Required by Linux'], a: 1, why: 'Include a trace_id field to link to traces.' },
    { q: 'What does Grafana dashboard variable $service allow?', opts: ['Faster queries', 'One dashboard to switch between services from a dropdown', 'Alerting', 'Log storage'], a: 1, why: 'Avoids copying the same dashboard per service.' },
    { q: 'What is MTTR?', opts: ['Mean time to recovery: how long it takes to restore service', 'Monthly traffic rate', 'Maximum time to retry', 'Metric type'], a: 0, why: 'Good observability and runbooks shorten it.' },
    { q: 'Prometheus memory keeps growing. Most common cause?', opts: ['Too many dashboards', 'Too many time series from high-cardinality labels', 'Too few alerts', 'Slow disks'], a: 1, why: 'Check prometheus_tsdb_head_series and drop bad labels.' },
    { q: 'How long should Prometheus keep data locally, typically?', opts: ['Forever', 'Weeks; long-term storage goes to Thanos, Mimir or similar', 'One hour', 'One day'], a: 1, why: 'Local TSDB is not designed for years of retention.' },
    { q: 'What is an exemplar?', opts: ['A sample dashboard', 'A link from a metric data point to an example trace', 'A log level', 'An alert template'], a: 1, why: 'Click a latency spike and jump to a slow trace.' },
    { q: 'What does the "available" column in free -h relate to in observability?', opts: ['Nothing', 'Memory you can actually use; alert on low available memory, not low free', 'Disk', 'CPU'], a: 1, why: 'Linux uses spare memory as cache.' },
    { q: 'What makes an alert actionable?', opts: ['It is red', 'Someone can and must do something about it now, with a runbook', 'It fires often', 'It has a graph'], a: 1, why: 'Delete alerts nobody acts on.' },
    { q: 'What is the difference between monitoring and observability?', opts: ['None', 'Monitoring watches known failure conditions; observability lets you ask new questions about unknown problems', 'Observability is only logs', 'Monitoring is newer'], a: 1, why: 'Rich metrics, logs and traces make systems observable.' },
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
  ansible: [
    { q: "What kind of tool is Ansible?", opts: ["A container runtime", "A configuration management and deployment tool", "A monitoring system", "A version control system"], a: 1, why: "It applies a desired state to many servers and deploys apps." },
    { q: "What must be installed on a managed node for Ansible to manage it (Linux)?", opts: ["The Ansible agent", "Docker", "SSH access and Python", "Jenkins"], a: 2, why: "Ansible is agentless: SSH plus Python is enough." },
    { q: "Where is Ansible itself installed?", opts: ["On every managed node", "Only on the control node", "On the load balancer", "In S3"], a: 1, why: "The control node pushes changes out over SSH." },
    { q: "What does idempotent mean for a playbook?", opts: ["It runs only once", "Re-running it gives the same result and changes nothing if already correct", "It runs in parallel", "It cannot fail"], a: 1, why: "A second run should show changed=0." },
    { q: "What does the inventory define?", opts: ["Which modules exist", "The managed hosts and their groups", "The vault password", "The Jenkins jobs"], a: 1, why: "Groups like [web] and [db] become host patterns." },
    { q: "Which host pattern targets every host in the inventory?", opts: ["*hosts", "every", "all", "root"], a: 2, why: "all is a built-in group." },
    { q: "What does `ansible all -m ping` actually test?", opts: ["ICMP reachability only", "That Ansible can log in over SSH and run Python", "DNS resolution", "Open HTTP ports"], a: 1, why: "It is a module call, not ICMP ping." },
    { q: "Which flag makes an ad-hoc command use sudo?", opts: ["-s", "-u root", "-b (become)", "-r"], a: 2, why: "-b / --become escalates privileges for the task." },
    { q: "In a playbook, how do you run tasks as root while logging in as ec2-user?", opts: ["remote_user: root", "become: true", "sudo: always", "root: yes"], a: 1, why: "Keep logging in as a normal user and become root for tasks that need it." },
    { q: "What is the safest way to give Ansible access to servers?", opts: ["Enable root login with a password", "SSH keys for a normal user plus become", "Disable SSH and use telnet", "Share one root password"], a: 1, why: "Root login and password auth should stay disabled." },
    { q: "Which file holds project settings like inventory path and remote_user?", opts: ["ansible.cfg", "hosts.yml", "settings.json", "site.yml"], a: 0, why: "Ansible reads ./ansible.cfg from the current folder (among other locations)." },
    { q: "Which command shows which ansible.cfg is in effect?", opts: ["ansible-config view", "ansible --version", "ansible-doc cfg", "cat /etc/ansible"], a: 1, why: "The output includes 'config file = ...'." },
    { q: "What is the difference between the command and shell modules?", opts: ["None", "command runs without a shell, so pipes and > do not work; shell runs through /bin/sh", "shell is safer", "command needs root"], a: 1, why: "Use shell only when you need shell features." },
    { q: "When is the raw module mainly used?", opts: ["To copy files", "On hosts without Python, e.g. to install Python", "To render templates", "To encrypt secrets"], a: 1, why: "raw sends a plain SSH command; no Python needed." },
    { q: "Why should you prefer a real module (dnf, service) over shell commands?", opts: ["Modules are idempotent and report changes accurately", "Shell is not allowed", "Modules need no SSH", "Shell commands cannot run as root"], a: 0, why: "command/shell always report changed." },
    { q: "Which module gathers facts about hosts?", opts: ["facts", "gather", "setup", "info"], a: 2, why: "ansible web1 -m setup -a 'filter=ansible_os*'" },
    { q: "Which fact tells you whether a host is Red Hat or Debian based?", opts: ["ansible_kernel", "ansible_os_family", "ansible_hostname", "ansible_python"], a: 1, why: "Use it in when: conditions to pick dnf or apt." },
    { q: "In a playbook result, what does 'changed' mean?", opts: ["The task failed", "The host was already correct", "Ansible modified something on the host", "The host was skipped"], a: 2, why: "ok = already right, changed = Ansible fixed it." },
    { q: "A host shows UNREACHABLE. What kind of problem is it?", opts: ["A YAML error", "A task error such as a missing package", "Ansible could not connect or log in (SSH, user, key, network)", "A failed handler"], a: 2, why: "Check ansible_user, keys and port 22." },
    { q: "Which command checks a playbook's YAML without touching servers?", opts: ["ansible-playbook site.yml --check", "ansible-playbook site.yml --syntax-check", "ansible-lint --run", "ansible-vault view site.yml"], a: 1, why: "--syntax-check only parses the playbook." },
    { q: "What does `--check` do?", opts: ["Checks syntax only", "A dry run that reports what would change without changing anything", "Runs only failed tasks", "Checks SSH keys"], a: 1, why: "Add --diff to see file changes too." },
    { q: "What is the most common cause of YAML errors in playbooks?", opts: ["Wrong module names", "Indentation (e.g. tabs or misaligned keys)", "Too many tasks", "Missing comments"], a: 1, why: "Use two spaces, never tabs." },
    { q: "Which keyword loops a task over a list?", opts: ["for:", "each:", "loop: (or with_items:)", "repeat:"], a: 2, why: "Refer to the current value as {{ item }}." },
    { q: "How do you write a when condition correctly?", opts: ["when: \"{{ ansible_os_family == 'RedHat' }}\"", "when: ansible_os_family == \"RedHat\"", "if: RedHat", "only: RedHat"], a: 1, why: "when: is already an expression; no {{ }} needed." },
    { q: "When does a handler run?", opts: ["Before every task", "At the end of the play, only if a task that notified it reported changed", "Every time the playbook runs", "Only with --tags"], a: 1, why: "Handlers run once, even if notified several times." },
    { q: "A task updates nginx.conf. How do you restart nginx only when that file changed?", opts: ["Add a separate restart task after it", "notify: a handler that restarts nginx", "Use shell: systemctl restart nginx", "Run with --force"], a: 1, why: "That avoids needless restarts on unchanged runs." },
    { q: "Which option runs only tasks tagged deploy?", opts: ["--only deploy", "--tags deploy", "-t=deploy-only", "--limit deploy"], a: 1, why: "--skip-tags does the opposite." },
    { q: "Which option limits a playbook run to one host?", opts: ["--host web1", "-l web1", "--only web1", "-h web1"], a: 1, why: "-l / --limit takes a host or group pattern." },
    { q: "Which variable source has the highest precedence?", opts: ["Role defaults", "group_vars", "Extra vars given with -e", "Facts"], a: 2, why: "-e always wins; role defaults are the lowest." },
    { q: "What does the template module do that copy does not?", opts: ["Compresses the file", "Renders a Jinja2 file with variables and facts per host before copying", "Encrypts the file", "Uploads to S3"], a: 1, why: "Use .j2 files for per-host configs." },
    { q: "Which syntax inserts a variable in a template or playbook?", opts: ["${var}", "{{ var }}", "<%= var %>", "$(var)"], a: 1, why: "Jinja2 uses double curly braces." },
    { q: "What is an Ansible role?", opts: ["A user account", "A reusable folder structure of tasks, handlers, templates, vars and defaults", "An AWS IAM role", "A Jenkins agent"], a: 1, why: "ansible-galaxy init creates the skeleton." },
    { q: "In a role, where do overridable default variables go?", opts: ["vars/main.yml", "defaults/main.yml", "meta/main.yml", "tasks/vars.yml"], a: 1, why: "defaults have the lowest precedence, so they are easy to override." },
    { q: "What is Ansible Galaxy?", opts: ["A monitoring dashboard", "A hub of community roles and collections", "A cloud provider", "The Ansible GUI"], a: 1, why: "Pin versions in requirements.yml." },
    { q: "How should passwords used by playbooks be stored in Git?", opts: ["In plain text group_vars", "Encrypted with Ansible Vault", "In the playbook comments", "In the inventory"], a: 1, why: "Commit the encrypted file, never the vault password." },
    { q: "A playbook using a vault file fails with 'no vault secrets found'. What is missing?", opts: ["The vault password, e.g. --ask-vault-pass", "An SSH key", "The inventory", "become: true"], a: 0, why: "In CI use --vault-password-file from a credential." },
    { q: "What does `serial: 1` do in a play?", opts: ["Runs tasks in random order", "Applies the play to one host at a time (rolling update)", "Runs only the first task", "Disables handlers"], a: 1, why: "Keeps the service up and stops early on failure." },
    { q: "What does the forks setting control?", opts: ["How many tasks a playbook may have", "How many hosts Ansible works on in parallel (default 5)", "How many retries a task gets", "How many roles can be installed"], a: 1, why: "Raise it for large fleets." },
    { q: "Which is the best split of responsibilities?", opts: ["Ansible creates VPCs, Terraform installs packages", "Terraform creates infrastructure; Ansible configures servers and deploys apps", "Both only create infrastructure", "Neither works with AWS"], a: 1, why: "Terraform keeps state; Ansible runs ordered tasks inside servers." },
    { q: "In a Jenkins pipeline, where should the SSH private key Ansible uses come from?", opts: ["Committed in the repo", "A Jenkins credential, exposed only for the deploy stage", "Typed into the Jenkinsfile", "Emailed to the team"], a: 1, why: "withCredentials(sshUserPrivateKey(...)) keeps it out of logs and Git." },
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
