// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const jenkinsAgents: Lesson = {
  id: 'jenkins-agents', t: 'Jenkins controller and agents', min: 6, lvl: 'Intermediate',
  will: ['Explain the controller/agent split', 'Connect an agent over SSH', 'Use labels to pick where jobs run', 'Know what each agent needs installed'],
  scenes: [
    S({ tag: 'WHY', n: 'Why agents', t: 'Why builds should not run on the controller', layout: 'chain', hot: 0,
      stats: [['Controller', 'schedules + UI'], ['Agents', 'run the builds'], ['Old names', 'master / slave'], ['Executors on controller', '0']],
      say: 'One Jenkins server running every build gets slow, and a bad build can fill its disk or crash the whole system. So Jenkins separates roles. The controller, once called master, serves the web UI, stores job configs and schedules work. Agents, once called slaves, are separate machines that actually run builds. Add agents to run more builds in parallel or to get different tools, and set the controller\'s own executors to zero.',
      key: '<b>Controller</b> = UI, configs, scheduling. <b>Agents</b> = do the builds. Old terms "master/slave" mean the same thing. Set controller executors to <b>0</b>.',
      cmd: 'Manage Jenkins → Nodes → Built-In Node → executors: 0',
      term: ['Jenkins controller (UI, schedule, configs)', '  ├── agent-linux-1  label: maven   executors: 2', '  ├── agent-linux-2  label: maven   executors: 2', '  └── agent-docker   label: docker  executors: 4', '', 'Builds run on agents, never on the controller'],
      boxes: [['Controller', 'UI + scheduling'], ['agent-1', 'label: maven'], ['agent-2', 'label: maven'], ['agent-docker', 'label: docker']] }),
    S({ tag: 'SSH', n: 'SSH agent', t: 'Connecting an agent over SSH',
      stats: [['Needs on agent', 'Java + tools'], ['Login', 'jenkins user + key'], ['Remote root', '/home/jenkins/agent'], ['Credential', 'SSH private key']],
      say: 'On the new agent server, install Java, plus whatever builds need, such as Git and Maven. Create a jenkins user. On the controller, generate an SSH key pair, put the public key in the agent user\'s authorized keys, and store the private key in Jenkins credentials. Then add a node: launch method agents via SSH, the host IP, the credential, and a remote root directory. Jenkins copies its agent program over and connects. Keep the host key check on, so you know you are talking to the right machine.',
      key: 'Agent needs <b>Java + build tools</b>. Controller connects with an <b>SSH key</b> (stored in Jenkins credentials) as a <b>non-root</b> jenkins user. Missing Maven on an agent = <code>mvn: command not found</code>.',
      cmd: '$ ssh-keygen -t ed25519 -f jenkins_agent\n$ ssh-copy-id -i jenkins_agent.pub jenkins@10.0.1.25',
      term: ['[agent]$ sudo yum install -y java-17-amazon-corretto git maven', '[agent]$ sudo useradd -m jenkins', '[ctrl]$ ssh-keygen -t ed25519 -f jenkins_agent', '[ctrl]$ ssh-copy-id -i jenkins_agent.pub jenkins@10.0.1.25', 'Jenkins → Nodes → New node → Launch via SSH', '  Host 10.0.1.25 · Credentials: jenkins_agent key', 'Agent successfully connected and online'],
      boxes: [['Java + Maven', 'on the agent'], ['jenkins user', 'not root'], ['SSH key', 'in Jenkins credentials'], ['remote root', 'workspace on agent']] }),
    S({ tag: 'LABELS', n: 'Labels', t: 'Labels decide where each job runs',
      stats: [['Label', 'maven, docker'], ['Freestyle', 'Restrict where it runs'], ['Pipeline', "agent { label 'maven' }"], ['Any agent', 'agent any']],
      say: 'Give each agent one or more labels describing what it can do, like maven, docker or java seventeen. A freestyle job can then be restricted to a label, and in a pipeline you write agent label maven, either for the whole pipeline or for a single stage. Jenkins picks any free agent with that label. If no online agent has the label, the build waits in the queue, which is the first thing to check when builds never start.',
      key: "Pipeline: <code>agent { label 'maven' }</code>. Freestyle: <b>Restrict where this project can be run</b>. Build stuck in the queue? No online agent has that label.",
      cmd: "pipeline {\n  agent { label 'maven' }\n  ...\n}",
      term: ["pipeline {", "  agent none", "  stages {", "    stage('Build')  { agent { label 'maven' }  steps { sh 'mvn clean package' } }", "    stage('Image')  { agent { label 'docker' } steps { sh 'docker build .' } }", "  }", "}", "Waiting for next available executor on 'maven'  ← no agent online"],
      boxes: [['label: maven', 'Java + Maven agents'], ['label: docker', 'Docker agents'], ['per stage', 'different agents'], ['queue', 'no matching agent']], hot: 3 }),
  ],
};
