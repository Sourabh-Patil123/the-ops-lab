// @ts-nocheck
import { d, node, zone, wire, dot, txt, term, cross, meter } from '@/lib/svg';
import type { Lesson } from '@/content/types';

export const howK8sWorks: Lesson = {id:'how-k8s-works',t:'How Kubernetes Works',min:10,lvl:'Intermediate',will:['Map the control plane and nodes','Follow kubectl apply end to end','Watch the scheduler place a pod','See a Service spread traffic','Watch Kubernetes heal itself'],scenes:[
  {tag:'SETUP',n:'Cluster',t:'Control plane and worker nodes',stats:[['Nodes','3'],['Pods','9'],['Desired','3 replicas'],['Version','v1.31']],
   say:'A Kubernetes cluster has two halves. The control plane is the brain: the API server, etcd for storage, the scheduler and the controllers. The worker nodes are the muscle: each runs a kubelet that starts your containers in pods.',
   key:'You never tell nodes what to do. <b>You tell the API server what you want, and the cluster makes it so.</b>',
   cmd:'$ kubectl get nodes\nnode-1  Ready   node-2  Ready   node-3  Ready',
   svg:()=>zone(20,20,680,120,'CONTROL PLANE',0)+['API server','etcd','Scheduler','Controllers'].map((s,i)=>node(40+i*164,50,148,64,s,['front door','cluster state','places pods','fix drift'][i],.3+i*.15,i==0?'var(--cz)':'var(--card)')).join('')
    +[0,1,2].map(i=>zone(20+i*230,170,220,190,'NODE '+(i+1),1+i*.2)+node(36+i*230,198,188,36,'kubelet','',1.2+i*.2,'var(--card)','var(--line)')+[0,1,2].map(j=>`<g class="pop" ${d(1.5+i*.2+j*.1)}><rect x="${40+i*230+j*62}" y="252" width="54" height="54" rx="10" fill="var(--c)" opacity=".9"/><text x="${67+i*230+j*62}" y="284" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">pod</text></g>`).join('')+wire(`M${130+i*230} 140 L${130+i*230} 198`,1.4+i*.2)).join('')},
  {tag:'APPLY',n:'Apply',t:'kubectl apply, end to end',stats:[['Object','Deployment'],['Replicas','3'],['Stored','etcd'],['Latency','~40 ms']],
   say:'You write YAML describing what you want, say three copies of your web app, and run kubectl apply. kubectl sends it to the API server, which checks it and saves it in etcd. Nothing runs yet. You have only recorded the desired state.',
   key:'<b>Kubernetes is declarative.</b> You describe the end state; controllers do the steps.',
   cmd:'$ kubectl apply -f web.yaml\ndeployment.apps/web created',
   svg:()=>term(20,60,230,['$ kubectl apply','  -f web.yaml','replicas: 3','image: web:1.4'],.1)+wire('M250 130 L320 130',.6)+node(320,95,150,70,'API server','auth · validate',.8,'var(--cz)')+wire('M470 130 L540 130',1.4)+node(540,95,150,70,'etcd','desired: 3',1.6)
    +dot('M250 130 L320 130',1,'var(--c)',.8)+dot('M470 130 L540 130',1,'var(--c)',1.6)+zone(160,230,400,100,'',2.2)+txt(360,268,'Desired state recorded','h',2.3)+txt(360,294,'Running pods so far: 0','s',2.4)},
  {tag:'SCHEDULE',n:'Schedule',t:'The scheduler picks a node',stats:[['Pending','1 pod'],['Requests','500m · 512Mi'],['Chosen','node-2'],['Score','92']],
   say:'The scheduler watches for pods that have no node yet. It filters out nodes without enough CPU or memory, scores the rest, and binds the pod to the best one. Here node two has the most room, so it wins.',
   key:'Scheduling = <b>filter, then score, then bind</b>. Resource requests drive the decision.',
   cmd:'$ kubectl get pod web-7d4 -o wide\nweb-7d4  Running  node-2',
   svg:()=>{const free=[.15,.7,.35];return node(290,20,140,56,'Scheduler','filter · score',.1)+`<g class="pop" ${d(.4)}><rect x="335" y="96" width="50" height="50" rx="10" fill="var(--c)"/><text x="360" y="126" text-anchor="middle" style="fill:#fff;font-weight:600;font-size:12px">pod</text><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 150" keyTimes="0;.5;1" dur="3s" begin="1s" fill="freeze"/></g>`
    +free.map((f,i)=>zone(30+i*230,190,200,160,'node-'+(i+1)+(i==1?'  ✓ best fit':i==0?'  ✗ full':''),.6+i*.2)+meter(50+i*230,240,160,'free','',f,.8+i*.2,i==1?'var(--c)':'var(--mute)')).join('')}},
  {tag:'RUN',n:'Run',t:'kubelet starts the containers',stats:[['Phase','Running'],['Restarts','0'],['Ready','1/1'],['Runtime','containerd']],
   say:'On node two, the kubelet sees a pod has been assigned to it. It asks the container runtime, usually containerd, to pull the image and start the containers. Then it keeps reporting the pod status back to the API server.',
   key:'The kubelet is <b>the node agent</b>: it turns pod specs into running containers and reports back.',
   cmd:'$ kubectl describe pod web-7d4\n  Pulled image "web:1.4"\n  Started container web',
   svg:()=>zone(160,20,400,340,'NODE-2',0)+node(200,56,320,50,'kubelet','watches API server',.3)+wire('M360 106 L360 146',.7)+node(200,146,320,50,'containerd','pull · create · start',.9)+wire('M360 196 L360 236',1.3)
    +`<g class="pop" ${d(1.5)}><rect x="250" y="236" width="220" height="90" rx="12" fill="var(--cz)" stroke="var(--c)" stroke-width="2"/><text class="h" x="360" y="268" text-anchor="middle">pod web-7d4</text><circle cx="290" cy="298" r="6" fill="#12a150"/><text class="s" x="304" y="303">Running · 1/1 ready</text></g>`+wire('M520 81 L620 81 L620 30',2)+txt(640,60,'status','m',2.1,'start')},
  {tag:'NETWORK',n:'Service',t:'A Service spreads the traffic',stats:[['Service','web'],['ClusterIP','10.96.4.12'],['Endpoints','3'],['Policy','round robin']],
   say:'Pods come and go and their IP addresses change. A Service gives them one stable name and address. Traffic sent to the Service is spread across every healthy pod that matches its label.',
   key:'<b>Pods are cattle, Services are the address.</b> Labels connect the two.',
   cmd:'$ kubectl get endpoints web\nweb  10.1.2.7:8000,10.1.3.4:8000,10.1.1.9:8000',
   svg:()=>node(20,160,120,60,'Users','',.1,'var(--card)','var(--line)')+wire('M140 190 L260 190',.4)+node(260,150,160,80,'Service: web','10.96.4.12',.6,'var(--cz)')
    +[0,1,2].map(i=>wire(`M420 190 L540 ${80+i*110}`,1)+node(540,55+i*110,150,50,'pod '+['a','b','c'][i],'app=web',1.2+i*.15)).join('')
    +dot('M140 190 L260 190 L420 190 L540 80',2.4,'var(--c)',1.4,6)+dot('M140 190 L260 190 L420 190 L540 190',2.4,'var(--c)',2.2,6)+dot('M140 190 L260 190 L420 190 L540 300',2.4,'var(--c)',3,6)},
  {tag:'HEAL',n:'Self-heal',t:'Kubernetes heals itself',stats:[['Desired','3'],['Actual','2 → 3'],['Recovered','6 s'],['Paged','nobody']],
   say:'Now a node crashes and takes a pod with it. The controller notices that actual state, two pods, no longer matches desired state, three. It creates a replacement, the scheduler places it on a healthy node, and the Service starts sending it traffic. No one was paged.',
   key:'The <b>control loop</b>: observe, compare with desired state, act. Forever.',
   cmd:'$ kubectl get pods -w\nweb-a  Terminating\nweb-d  ContainerCreating\nweb-d  Running',
   svg:()=>[0,1,2].map(i=>zone(30+i*230,40,200,180,'node-'+(i+1),.1)).join('')
    +node(70,100,120,60,'pod a','',.3)+`<g class="fade">${node(300,100,120,60,'pod b','',.4)}</g>`+node(530,100,120,60,'pod c','',.5)+cross(360,130,2)
    +`<g class="pop" ${d(3.4)}><rect x="530" y="168" width="120" height="44" rx="10" fill="var(--cz)" stroke="var(--c)" stroke-width="2" stroke-dasharray="5 3"/><text class="h" x="590" y="196" text-anchor="middle">pod d</text></g>`
    +zone(160,250,400,110,'CONTROL LOOP',2.4)+['observe','compare','act'].map((s,i)=>node(180+i*128,280,112,50,s,'',2.6+i*.25,i==2?'var(--cz)':'var(--card)')).join('')}
 ]};
