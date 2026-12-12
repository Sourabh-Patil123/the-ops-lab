// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross } from '@/lib/svg';
import type { Lesson } from '@/content/types';

const q = (n, text) =>
  `<g class="pop"><rect x="20" y="14" width="680" height="44" rx="12" fill="var(--c)"/><text x="40" y="42" style="fill:#fff;font:700 15px 'Space Grotesk',Inter,sans-serif">Q${n}</text><text x="80" y="42" style="fill:#fff;font-weight:600;font-size:15px">${text}</text></g>`;
const two = (lt, ls, rt, rs, del = 0.3) =>
  zone(20, 80, 330, 270, lt, del) + zone(370, 80, 330, 270, rt, del + 0.3) +
  ls.map((s, i) => txt(40, 125 + i * 34, '• ' + s, 's', del + 0.4 + i * 0.15, 'start')).join('') +
  rs.map((s, i) => txt(390, 125 + i * 34, '• ' + s, 's', del + 0.7 + i * 0.15, 'start')).join('');

export const dockerInterview: Lesson = {
  id: 'docker-interview', t: 'Docker Interview Questions', min: 10, lvl: 'Interview prep',
  will: ['Explain image vs container', 'Compare CMD and ENTRYPOINT', 'Compare COPY and ADD', 'Debug a container that exits at once', 'Explain why containers are not VMs', 'Explain PID 1 and graceful shutdown'],
  scenes: [
    {
      tag: 'Q1', n: 'Image vs container', t: 'What is the difference between an image and a container?',
      stats: [['Image', 'read-only template'], ['Container', 'running instance'], ['One image', 'many containers'], ['Analogy', 'class vs object']],
      say: 'An image is a read only template: the layers of files plus metadata like the start command. A container is a running instance of an image, with its own thin writable layer, its own process, network and state. You can start many containers from one image, just like many objects from one class.',
      key: '<b>Image = blueprint</b> (read-only layers). <b>Container = a running instance</b> with a writable layer.',
      cmd: '$ docker images      # templates\n$ docker ps          # running instances\n$ docker run -d nginx; docker run -d nginx   # 2 containers, 1 image',
      svg: () => q(1, 'What is the difference between an image and a container?') +
        node(40, 160, 200, 80, 'nginx:1.27', 'image · read-only', 0.3, 'var(--cz)') +
        [0, 1, 2].map((i) => wire(`M240 200 L420 ${110 + i * 90}`, 0.7 + i * 0.15) + node(420, 85 + i * 90, 260, 54, `container ${['a', 'b', 'c'][i]}`, 'own writable layer · own PID', 0.9 + i * 0.2)).join(''),
    },
    {
      tag: 'Q2', n: 'CMD vs ENTRYPOINT', t: 'CMD vs ENTRYPOINT?',
      stats: [['ENTRYPOINT', 'the program'], ['CMD', 'default args'], ['docker run x y', 'replaces CMD'], ['Form', 'use JSON array']],
      say: 'ENTRYPOINT sets the program the container always runs. CMD supplies default arguments, or the whole command if there is no entrypoint. Arguments you pass to docker run replace CMD but not ENTRYPOINT. Write both in the JSON array form, so your process runs directly and receives signals, rather than being wrapped in a shell.',
      key: '<b>ENTRYPOINT</b> = what runs. <b>CMD</b> = default arguments you can override at <code>docker run</code>.',
      cmd: 'ENTRYPOINT ["curl"]\nCMD ["--help"]\n$ docker run mycurl                  # curl --help\n$ docker run mycurl -sI example.com  # curl -sI example.com',
      svg: () => q(2, 'CMD vs ENTRYPOINT?') +
        node(40, 100, 300, 60, 'ENTRYPOINT ["curl"]', 'fixed program', 0.3, 'var(--cz)') + node(380, 100, 300, 60, 'CMD ["--help"]', 'default args', 0.5) +
        term(40, 200, 640, ['$ docker run mycurl                 →  curl --help', '$ docker run mycurl -sI example.com →  curl -sI example.com'], 1),
    },
    {
      tag: 'Q3', n: 'COPY vs ADD', t: 'COPY vs ADD?',
      stats: [['COPY', 'files only'], ['ADD', 'also URLs, tar'], ['Prefer', 'COPY'], ['Why', 'predictable']],
      say: 'Both copy files from the build context into the image. ADD can also download from a URL and automatically unpack local tar archives. Those extra behaviours can surprise you, so the best practice is to use COPY for everything, and only use ADD when you specifically want a tar file extracted.',
      key: 'Use <b>COPY</b> by default. ADD only when you <b>want</b> automatic tar extraction.',
      cmd: 'COPY app/ /app/\nADD vendor.tar.gz /opt/vendor/   # auto-extracts',
      svg: () => q(3, 'COPY vs ADD?') + two('COPY', ['copies files and folders', 'nothing else', 'predictable', 'use this by default'], 'ADD', ['copies files', 'auto-extracts local tar', 'can fetch URLs', 'surprises → avoid']),
    },
    {
      tag: 'Q4', n: 'Exits at once', t: 'Your container exits immediately. How do you debug it?',
      stats: [['Status', 'Exited (1)'], ['Step 1', 'docker logs'], ['Step 2', 'inspect exit code'], ['Step 3', 'run with a shell']],
      say: 'A container lives only as long as its main process. First run docker ps dash a to see the exit code, and docker logs to see what it printed before dying. Exit code one is usually an app error, one three seven means it was killed, often out of memory. Then start it interactively with a shell as the entrypoint to look around, check the files, and run the command by hand.',
      key: '<code>docker ps -a</code> → <code>docker logs</code> → <code>docker inspect</code> → <code>docker run -it --entrypoint sh</code>.',
      cmd: '$ docker ps -a\nweb   Exited (1) 3 seconds ago\n$ docker logs web\nError: DATABASE_URL is not set\n$ docker run -it --entrypoint sh myapp',
      svg: () => q(4, 'Your container exits immediately. How do you debug it?') +
        [['docker ps -a', 'Exited (1)'], ['docker logs web', 'DATABASE_URL not set'], ['docker inspect web', 'OOMKilled: false'], ['docker run -it', '--entrypoint sh']].map(([c, s], i) => node(40 + i * 168, 130, 156, 80, c, s, 0.3 + i * 0.4, i === 1 ? 'var(--cz)' : 'var(--card)') + (i ? wire(`M${40 + i * 168 - 12} 170 L${40 + i * 168} 170`, 0.2 + i * 0.4) : '')).join('') +
        txt(360, 280, 'exit 1 = app error · 137 = killed (often OOM) · 0 = finished normally', 's', 2),
    },
    {
      tag: 'Q5', n: 'Not a VM', t: 'Why is a container not a virtual machine?',
      stats: [['Kernel', 'shared'], ['Isolation', 'namespaces + cgroups'], ['Start', 'ms vs seconds'], ['Security edge', 'VM is stronger']],
      say: 'A virtual machine runs a full guest operating system with its own kernel on emulated hardware. A container is just a normal Linux process on the host, made to look isolated with namespaces and limited with cgroups, sharing the host kernel. That is why containers start in milliseconds and are small, but also why a kernel bug can affect all containers on a host.',
      key: 'Container = <b>process + namespaces + cgroups</b> on a <b>shared kernel</b>. VM = <b>own kernel</b> on a hypervisor.',
      cmd: '$ docker run --rm alpine uname -r\n6.8.0-49-generic     # same as the host kernel',
      svg: () => q(5, 'Why is a container not a virtual machine?') + two('CONTAINER', ['a host process', 'namespaces: what it sees', 'cgroups: what it uses', 'shares the host kernel', 'starts in milliseconds'], 'VIRTUAL MACHINE', ['full guest OS', 'its own kernel', 'hypervisor emulates hardware', 'stronger isolation', 'starts in seconds']),
    },
    {
      tag: 'Q6', n: 'PID 1', t: 'Why does docker stop take 10 seconds for some apps?',
      stats: [['docker stop', 'SIGTERM'], ['Grace', '10 s'], ['Then', 'SIGKILL'], ['Fix', 'exec form · --init']],
      say: 'docker stop sends the main process a SIGTERM signal and waits ten seconds before killing it. If your app is started through a shell, like CMD in plain text form, the shell is PID one and does not pass the signal on, so the app never hears it and gets killed after ten seconds. Use the JSON exec form, handle SIGTERM in your app, or add dash dash init so a tiny init process forwards signals.',
      key: 'Your app must be <b>PID 1</b> (exec form) or run under <code>--init</code>, and must <b>handle SIGTERM</b> to shut down gracefully.',
      cmd: 'CMD python app.py          # sh -c … → shell is PID 1 ✕\nCMD ["python", "app.py"]   # python is PID 1 ✓\n$ docker run --init myapp',
      svg: () => q(6, 'Why does docker stop take 10 seconds for some apps?') +
        zone(20, 80, 330, 270, 'SHELL FORM', 0.2) + node(50, 120, 270, 50, 'sh -c "python app.py"', 'PID 1', 0.4, 'var(--card)', '#e5383b') + node(50, 200, 270, 50, 'python app.py', 'never gets SIGTERM', 0.6, 'var(--card)', 'var(--line)') + cross(185, 185, 1) + txt(185, 300, 'killed after 10 s', 's', 1.2) +
        zone(370, 80, 330, 270, 'EXEC FORM', 1.4) + node(400, 120, 270, 50, 'python app.py', 'PID 1 · gets SIGTERM', 1.6, 'var(--cz)') + node(400, 200, 270, 50, 'closes connections', 'exits in 0.3 s', 1.9, 'var(--cz)') + wire('M535 170 L535 200', 1.8),
    },
  ],
};
