// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

export const howLinuxWorks: Lesson = {id:'how-linux-works',t:'How Linux Works',min:9,lvl:'Beginner',will:['See the layers from app to hardware','Follow a machine booting','Watch processes fork and exec','Read file permissions at a glance','Chain commands with pipes'],scenes:[
  {tag:'SETUP',n:'Layers',t:'From app to hardware',stats:[['Layer','user space'],['Syscalls/s','~40k'],['Kernel','6.8'],['Arch','x86_64']],
   say:'Every program you run sits in user space. When it needs to read a file or send a packet, it asks the kernel through a system call. The kernel talks to the hardware for it.',
   key:'Apps never touch hardware directly. <b>System calls are the only door into the kernel.</b>',
   cmd:'$ strace -c ls\n  openat, read, write, close …',
   svg:()=>zone(40,20,640,70,'USER SPACE',0)+node(70,42,130,40,'bash','',.2)+node(230,42,130,40,'nginx','',.3)+node(390,42,130,40,'python','',.4)+node(550,42,110,40,'sshd','',.5)
    +node(40,108,640,34,'system call interface  ·  open()  read()  write()  fork()','',.7,'var(--cz)')
    +zone(40,160,640,90,'KERNEL',.9)+['Scheduler','Memory','Filesystems','Drivers','Network'].map((s,i)=>node(56+i*124,190,112,44,s,'',1+i*.1,'var(--card)','var(--line)')).join('')
    +zone(40,268,640,70,'HARDWARE',1.5)+['CPU','RAM','Disk','NIC'].map((s,i)=>node(70+i*155,290,130,38,s,'',1.6+i*.1,'var(--card)','var(--line)')).join('')
    +dot('M295 82 L295 125 L340 212 L465 310 L340 212 L295 125 L295 82',4,'var(--c)',1.8)},
  {tag:'BOOT',n:'Boot',t:'Power on to login prompt',stats:[['Stage','firmware'],['Elapsed','0.0 s'],['PID 1','systemd'],['Target','multi-user']],
   say:'When you press power, firmware called UEFI checks the hardware and loads a bootloader, usually GRUB. GRUB loads the kernel into memory. The kernel starts the very first process, systemd, which brings up every service until you get a login prompt.',
   key:'Boot is a relay race: <b>firmware → bootloader → kernel → systemd → services</b>. Each runner hands off to the next.',
   cmd:'$ systemd-analyze\nStartup finished in 2.1s (kernel) + 4.3s (userspace)',
   svg:()=>{const st=[['Power','button'],['UEFI','checks hardware'],['GRUB','bootloader'],['Kernel','vmlinuz'],['systemd','PID 1'],['Login','tty / ssh']];return wire('M60 190 L660 190',.2,'var(--line)')+st.map((s,i)=>node(20+i*116,150,100,80,s[0],s[1],.3+i*.35,i==5?'var(--cz)':'var(--card)')).join('')+dot('M70 190 L650 190',5,'var(--c)',.5,9)+txt(360,290,'~6 seconds on a modern server','s',2.6)+term(200,310,320,['$ journalctl -b | head'],2.8)}},
  {tag:'PROCESS',n:'Processes',t:'Fork, then exec',stats:[['Processes','312'],['Running','4'],['Your PID','1203'],['Parent','sshd']],
   say:'Every process is born from another one. A parent calls fork to make a copy of itself, and the copy calls exec to become a new program. That is why all processes form a tree with systemd at the root.',
   key:'<b>fork() copies, exec() replaces.</b> Every command you type is a child of your shell.',
   cmd:'$ pstree -p | head\nsystemd(1)─┬─sshd(812)───bash(1203)',
   svg:()=>node(290,20,140,50,'systemd','PID 1',.1)+wire('M360 70 L180 120',.5)+wire('M360 70 L360 120',.5)+wire('M360 70 L540 120',.5)
    +node(110,120,140,50,'sshd','PID 812',.6)+node(290,120,140,50,'nginx','PID 900',.7)+node(470,120,140,50,'cron','PID 640',.8)
    +wire('M180 170 L180 220',1.2)+node(110,220,140,50,'bash','PID 1203',1.3,'var(--cz)')
    +wire('M180 270 L330 300',2)+txt(285,268,'fork()','m',2)+node(330,280,150,50,'bash (copy)','PID 1288',2.2,'var(--card)','var(--line)')
    +wire('M480 305 L540 305',3)+txt(510,295,'exec()','m',3)+node(540,280,130,50,'ls','PID 1288',3.2,'var(--cz)')},
  {tag:'FILES',n:'Files',t:'Everything is a file',stats:[['Mounts','14'],['Inodes','2.1M'],['/proc','virtual'],['/dev/sda','block']],
   say:'Linux puts everything in one tree that starts at slash. Config lives in etc, your files in home, logs in var. Even devices and running processes appear as files, so the same tools work on all of them.',
   key:'One tree, one set of tools. <b>cat /proc/cpuinfo reads the CPU like a text file.</b>',
   cmd:'$ cat /proc/loadavg\n0.42 0.38 0.31 2/312 1288',
   svg:()=>{const k=[['etc','config'],['home','your files'],['var','logs, data'],['proc','live processes'],['dev','devices'],['usr','programs']];return node(310,24,100,44,'/','root',.1)+k.map((s,i)=>wire(`M360 68 L${70+i*116} 130`,.4)+node(20+i*116,130,100,54,'/'+s[0],s[1],.5+i*.15,i>2&&i<5?'var(--cz)':'var(--card)')).join('')
    +wire('M418 184 L418 236',1.6)+wire('M534 184 L534 236',1.6)+node(358,236,120,40,'cpuinfo','',1.8,'var(--card)','var(--line)')+node(484,236,110,40,'sda','',1.9,'var(--card)','var(--line)')+term(130,296,460,['$ cat /proc/cpuinfo | grep "model name"'],2.3)}},
  {tag:'SECURITY',n:'Permissions',t:'Who can read, write, run',stats:[['Mode','750'],['Owner','deploy'],['Group','www'],['Others','none']],
   say:'Every file has an owner, a group and everyone else. Each gets three switches: read, write and execute. Read them as numbers, four, two and one, and seven five zero means owner can do everything, group can read and run, others get nothing.',
   key:'<b>r=4, w=2, x=1.</b> Add them per group: rwx=7, r-x=5, ---=0, so <code>chmod 750</code>.',
   cmd:'$ ls -l deploy.sh\n-rwxr-x--- 1 deploy www 812 deploy.sh',
   svg:()=>{const g=[['owner','rwx','7',['r','w','x']],['group','r-x','5',['r','-','x']],['others','---','0',['-','-','-']]];return txt(360,50,'-rwxr-x---  deploy  www  deploy.sh','m',.1)+g.map((q,i)=>{const x=60+i*210;return zone(x,80,180,200,q[0].toUpperCase(),.3+i*.4)+q[3].map((c,j)=>`<g class="pop" ${d(.6+i*.4+j*.12)}><rect x="${x+18+j*50}" y="112" width="42" height="42" rx="9" fill="${c=='-'?'var(--card)':'var(--c)'}" stroke="var(--line)"/><text class="h" x="${x+39+j*50}" y="139" text-anchor="middle" style="fill:${c=='-'?'var(--mute)':'#fff'}">${c}</text><text class="s" x="${x+39+j*50}" y="174" text-anchor="middle">${[4,2,1][j]}</text></g>`).join('')+`<text class="pop" ${d(1+i*.4)} x="${x+90}" y="250" text-anchor="middle" style="font:700 40px 'Space Grotesk';fill:var(--c)">${q[2]}</text>`}).join('')+txt(360,330,'chmod 750 deploy.sh','m',2.4)}},
  {tag:'SHELL',n:'Pipes',t:'Small tools, chained',stats:[['Processes','3'],['Lines in','18,402'],['Matched','42'],['Output','42']],
   say:'The shell lets you connect small programs with a pipe. The output of one becomes the input of the next. Here cat reads a log, grep keeps only the errors, and wc counts them. Three tiny tools answer a real question.',
   key:'<b>Do one thing well, then pipe.</b> stdout of one process becomes stdin of the next.',
   cmd:'$ cat access.log | grep " 500 " | wc -l\n42',
   svg:()=>node(30,140,150,70,'cat','access.log',.1)+node(285,140,150,70,'grep',"' 500 '",.4)+node(540,140,150,70,'wc -l','count',.7)
    +wire('M180 175 L285 175',.9)+wire('M435 175 L540 175',.9)+txt(232,160,'|','h',1)+txt(487,160,'|','h',1)
    +dot('M180 175 L285 175',.8,'var(--mute)',1,5)+dot('M180 175 L285 175',.8,'var(--mute)',1.25,5)+dot('M180 175 L285 175',.8,'var(--mute)',1.5,5)+dot('M435 175 L540 175',1.6,'var(--c)',1.4,6)
    +txt(105,240,'18,402 lines','s',1.2)+txt(360,240,'42 lines','s',1.5)+`<text class="pop" ${d(2)} x="615" y="270" text-anchor="middle" style="font:700 44px 'Space Grotesk';fill:var(--c)">42</text>`+term(150,300,420,['$ cat access.log | grep " 500 " | wc -l'],2.3)}
 ]};
