import type { Track, Lesson } from './types';
import { obsInterview } from './lessons/obs-interview';
import { logsTraces } from './lessons/logs-traces';
import { alerting } from './lessons/alerting';
import { grafana } from './lessons/grafana';
import { prometheus } from './lessons/prometheus';
import { tfFirstProject } from './lessons/tf-first-project';
import { tfVariables } from './lessons/tf-variables';
import { tfMetaArguments } from './lessons/tf-meta-arguments';
import { tfEnvironments } from './lessons/tf-environments';
import { tfVpcProject } from './lessons/tf-vpc-project';
import { tfExisting } from './lessons/tf-existing';
import { monitoringSetup } from './lessons/monitoring-setup';
import { awsCodepipeline } from './lessons/aws-codepipeline';
import { ecsFargateCicd } from './lessons/ecs-fargate-cicd';
import { devsecopsEks } from './lessons/devsecops-eks';
import { tfInterview } from './lessons/tf-interview';
import { tfModules } from './lessons/tf-modules';
import { tfState } from './lessons/tf-state';
import { tfPlan } from './lessons/tf-plan';
import { awsInterview } from './lessons/aws-interview';
import { awsCost } from './lessons/aws-cost';
import { eksEcs } from './lessons/eks-ecs';
import { ec2S3Iam } from './lessons/ec2-s3-iam';
import { cicdInterview } from './lessons/cicd-interview';
import { gitops } from './lessons/gitops';
import { deployStrategies } from './lessons/deploy-strategies';
import { githubActions } from './lessons/github-actions';
import { howLinuxWorks } from './lessons/how-linux-works';
import { gitBasics } from './lessons/git-basics';
import { gitHistory } from './lessons/git-history';
import { gitFix } from './lessons/git-fix';
import { gitGithub } from './lessons/git-github';
import { devopsToolchain } from './lessons/devops-toolchain';
import { ansibleIntro } from './lessons/ansible-intro';
import { ansibleAdhoc } from './lessons/ansible-adhoc';
import { ansiblePlaybooks } from './lessons/ansible-playbooks';
import { ansibleLogic } from './lessons/ansible-logic';
import { ansibleRoles } from './lessons/ansible-roles';
import { ansibleProject } from './lessons/ansible-project';
import { mavenBuild } from './lessons/maven-build';
import { jenkinsBasics } from './lessons/jenkins-basics';
import { jenkinsAgents } from './lessons/jenkins-agents';
import { jenkinsPipeline } from './lessons/jenkins-pipeline';
import { sonarNexusTomcat } from './lessons/sonar-nexus-tomcat';
import { linuxIntro } from './lessons/linux-intro';
import { firstHour } from './lessons/first-hour';
import { viEditor } from './lessons/vi-editor';
import { textTools } from './lessons/text-tools';
import { processesHealth } from './lessons/processes-health';
import { packagesWeb } from './lessons/packages-web';
import { envVars } from './lessons/env-vars';
import { sshServers } from './lessons/ssh-servers';
import { howContainersWork } from './lessons/how-containers-work';
import { dockerWhy } from './lessons/docker-why';
import { k8sCluster } from './lessons/k8s-cluster';
import { k8sWorkloads } from './lessons/k8s-workloads';
import { k8sServices } from './lessons/k8s-services';
import { k8sStorageScale } from './lessons/k8s-storage-scale';
import { k8sScheduling } from './lessons/k8s-scheduling';
import { dockerRun } from './lessons/docker-run';
import { dockerfileLesson } from './lessons/dockerfile';
import { dockerSwarm } from './lessons/docker-swarm';
import { howK8sWorks } from './lessons/how-k8s-works';
import { requestJourney } from './lessons/request-journey';
import { gitInternals } from './lessons/git-internals';
import { pipeline } from './lessons/pipeline';
import { regionsVpc } from './lessons/regions-vpc';
import { systemdLesson } from './lessons/systemd';
import { usersPermissions } from './lessons/users-permissions';
import { bash } from './lessons/bash';
import { linuxInterview } from './lessons/linux-interview';
import { ipCidr } from './lessons/ip-cidr';
import { loadBalancers } from './lessons/load-balancers';
import { tls } from './lessons/tls';
import { netInterview } from './lessons/net-interview';
import { branching } from './lessons/branching';
import { pullRequests } from './lessons/pull-requests';
import { gitInterview } from './lessons/git-interview';
import { compose } from './lessons/compose';
import { dockerNet } from './lessons/docker-net';
import { imageSecurity } from './lessons/image-security';
import { dockerInterview } from './lessons/docker-interview';
import { deployments } from './lessons/deployments';
import { configSecrets } from './lessons/config-secrets';
import { helm } from './lessons/helm';
import { k8sDebug } from './lessons/k8s-debug';
import { k8sInterview } from './lessons/k8s-interview';
import { pythonOps } from './lessons/python-ops';
import { yamlJson } from './lessons/yaml-json';
import { secretsMgmt } from './lessons/secrets-mgmt';
import { costHunt } from './lessons/cost-hunt';

const soon = (id: string, t: string, min: number, lvl: Lesson['lvl'] = 'Beginner'): Lesson => ({ id, t, min, lvl });

// The Ops Lab curriculum, in learning order. Add a lesson by writing a file in content/lessons
// and replacing its soon(...) entry below.
export const TRACKS: Track[] = [
  { id: 'linux', name: 'Linux', blurb: 'The operating system under everything.', color: '#c2410c', tint: ['#fff1e8', '#2a1608'], lessons: [
    linuxIntro,
    howLinuxWorks,
    firstHour,
    viEditor,
    textTools,
    usersPermissions,
    processesHealth,
    packagesWeb,
    systemdLesson,
    envVars,
    sshServers,
    bash,
    pythonOps,
    yamlJson,
    linuxInterview,
  ] },
  { id: 'networking', name: 'Networking', blurb: 'How a request finds your server.', color: '#0e7490', tint: ['#e3f6fa', '#082128'], lessons: [
    requestJourney,
    ipCidr,
    loadBalancers,
    tls,
    netInterview,
  ] },
  { id: 'git', name: 'Git', blurb: 'Version control for code and config.', color: '#b4232a', tint: ['#fdecec', '#2a0c0e'], lessons: [
    gitBasics,
    gitInternals,
    gitHistory,
    gitFix,
    branching,
    gitGithub,
    pullRequests,
    gitInterview,
  ] },
  { id: 'docker', name: 'Docker', blurb: 'Package an app once, run it anywhere.', color: '#0b6fd1', tint: ['#e7f2ff', '#0b1d33'], lessons: [
    dockerWhy,
    howContainersWork,
    dockerRun,
    dockerfileLesson,
    compose,
    dockerNet,
    imageSecurity,
    dockerSwarm,
    dockerInterview,
  ] },
  { id: 'kubernetes', name: 'Kubernetes', blurb: 'Run containers at scale.', color: '#4f46e5', tint: ['#eef0ff', '#16163a'], lessons: [
    howK8sWorks,
    k8sCluster,
    k8sWorkloads,
    deployments,
    k8sServices,
    configSecrets,
    k8sStorageScale,
    k8sScheduling,
    helm,
    k8sDebug,
    k8sInterview,
  ] },
  { id: 'cicd', name: 'CI/CD', blurb: 'From git push to production, automatically.', color: '#7c2d92', tint: ['#f7ecfa', '#22102a'], lessons: [
    devopsToolchain,
    pipeline,
    mavenBuild,
    jenkinsBasics,
    jenkinsAgents,
    jenkinsPipeline,
    sonarNexusTomcat,
    githubActions,
    deployStrategies,
    gitops,
    devsecopsEks,
    cicdInterview,
  ] },
  { id: 'aws', name: 'AWS Cloud Basics', blurb: 'The cloud most teams run on.', color: '#c77700', tint: ['#fff5e0', '#2a1c04'], lessons: [
    regionsVpc,
    ec2S3Iam,
    eksEcs,
    awsCodepipeline,
    ecsFargateCicd,
    secretsMgmt,
    awsCost,
    costHunt,
    awsInterview,
  ] },
  { id: 'terraform', name: 'Terraform', blurb: 'Infrastructure written as code.', color: '#0f8a63', tint: ['#e6f7f0', '#08261c'], lessons: [
    tfPlan,
    tfFirstProject,
    tfVariables,
    tfMetaArguments,
    tfState,
    tfEnvironments,
    tfModules,
    tfVpcProject,
    tfExisting,
    tfInterview,
  ] },
  { id: 'ansible', name: 'Ansible', blurb: 'Configure many servers the same way, every time.', color: '#b4232a', tint: ['#fdecec', '#2b0c0d'], lessons: [
    ansibleIntro,
    ansibleAdhoc,
    ansiblePlaybooks,
    ansibleLogic,
    ansibleRoles,
    ansibleProject,
  ] },
  { id: 'observability', name: 'Prometheus & Grafana', blurb: 'See what your systems are doing.', color: '#d6336c', tint: ['#fdeaf1', '#2e0d1a'], lessons: [
    prometheus,
    grafana,
    alerting,
    logsTraces,
    monitoringSetup,
    obsInterview,
  ] },
];

export const READY = TRACKS.flatMap((t) => t.lessons.filter((l) => l.scenes).map((l) => ({ track: t, lesson: l })));
export const ALL_LESSONS = TRACKS.reduce((a, t) => a + t.lessons.length, 0);
export const findLesson = (tid: string, lid: string) => {
  const track = TRACKS.find((t) => t.id === tid);
  return { track, lesson: track?.lessons.find((l) => l.id === lid) };
};
