// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const jenkinsPipeline: Lesson = {
  id: 'jenkins-pipeline', t: 'Jenkins pipelines as code (Jenkinsfile)', min: 8, lvl: 'Intermediate',
  will: ['Explain pipeline as code', 'Read declarative pipeline structure', 'Use stages, steps and post', 'Keep secrets in credentials', 'Know declarative vs scripted'],
  scenes: [
    S({ tag: 'WHY', n: 'Why code', t: 'Pipeline as code: the Jenkinsfile',
      stats: [['File', 'Jenkinsfile'], ['Lives in', 'the app repo'], ['Language', 'Groovy DSL'], ['Job type', 'Pipeline / Multibranch']],
      say: 'Instead of clicking settings into several freestyle jobs, you describe the whole pipeline in a file called Jenkinsfile, committed in the same repository as the app. Changes are reviewed in pull requests, history is in Git, and a broken Jenkins can be rebuilt in minutes. A Pipeline job points at the repository and reads the file. A multibranch pipeline does that for every branch automatically.',
      key: 'The <b>Jenkinsfile</b> lives in the app repo, is reviewed like code, and recreates the pipeline anywhere. Job type: <b>Pipeline script from SCM</b> or <b>Multibranch Pipeline</b>.',
      cmd: 'New Item → Pipeline → Definition: Pipeline script from SCM → Script Path: Jenkinsfile',
      term: ['shop/', '  ├── pom.xml', '  ├── src/', '  └── Jenkinsfile   ← the pipeline, versioned with the code', '', 'Pipeline job → "Pipeline script from SCM"', 'Multibranch → one pipeline per branch and PR'],
      boxes: [['Freestyle', 'clicks, hard to review'], ['Jenkinsfile', 'code in the repo'], ['Pull request', 'reviewed changes'], ['Multibranch', 'every branch built']], hot: 1 }),
    S({ tag: 'SHAPE', n: 'Structure', t: 'Declarative pipeline structure',
      stats: [['Top', 'pipeline { }'], ['Where', 'agent'], ['Steps', 'stages → stage → steps'], ['Shell', "sh 'cmd'"]],
      say: 'A declarative pipeline always has the same shape. pipeline wraps everything. agent says where to run: any agent, or one with a label. stages holds an ordered list of stage blocks, each with a name and a steps block containing commands such as sh mvn compile. Stage names appear as columns in the Jenkins stage view, so you see instantly which stage failed.',
      key: "<code>pipeline { agent … stages { stage('Name') { steps { sh '…' } } } }</code>. One stage per job: Checkout, Compile, Test, Package, Deploy.",
      cmd: "pipeline {\n  agent { label 'maven' }\n  stages {\n    stage('Compile') { steps { sh 'mvn compile' } }\n    stage('Test')    { steps { sh 'mvn test' } }\n    stage('Package') { steps { sh 'mvn clean package' } }\n  }\n}",
      term: ["pipeline {", "  agent { label 'maven' }", "  stages {", "    stage('Checkout') { steps { git 'https://github.com/team/shop.git' } }", "    stage('Compile')  { steps { sh 'mvn compile' } }", "    stage('Test')     { steps { sh 'mvn test' } }", "    stage('Package')  { steps { sh 'mvn clean package' } }", "  }", "}"],
      boxes: [['pipeline', 'wraps everything'], ['agent', 'where it runs'], ['stage', 'a named step group'], ["sh '...'", 'run a shell command']] }),
    S({ tag: 'POST', n: 'post & env', t: 'post, environment and credentials',
      stats: [['Always', 'post { always }'], ['On failure', 'post { failure }'], ['Variables', 'environment { }'], ['Secrets', 'credentials()']],
      say: 'A post block runs after the stages: always, success or failure. Use it to publish test reports, archive the war, clean the workspace or notify the team. An environment block sets variables for every stage. Secrets such as a Nexus password or a Sonar token never go in the Jenkinsfile: store them in Jenkins credentials and pull them in with credentials or with credentials, and Jenkins masks them in the logs.',
      key: "<code>post { always { junit '**/target/surefire-reports/*.xml' } failure { … notify … } }</code>. Secrets: <code>environment { NEXUS = credentials('nexus-creds') }</code>, never plain text.",
      cmd: "environment { SONAR_TOKEN = credentials('sonar-token') }\npost {\n  success { archiveArtifacts 'target/*.war' }\n  failure { echo 'Build failed: tell the team' }\n}",
      term: ["  environment {", "    APP = 'shop'", "    SONAR_TOKEN = credentials('sonar-token')", "  }", "  post {", "    always  { junit '**/surefire-reports/*.xml' }", "    success { archiveArtifacts 'target/*.war' }", "    failure { echo 'Notify #shop-builds' }", "  }"],
      boxes: [['post always', 'test reports, clean up'], ['post failure', 'notify the team'], ['environment', 'shared variables'], ['credentials()', 'masked secrets']], hot: 3 }),
    S({ tag: 'TYPES', n: 'Declarative vs scripted', t: 'Declarative vs scripted pipelines',
      stats: [['Starts with', 'pipeline { } vs node { }'], ['Style', 'structured vs free Groovy'], ['Recommended', 'declarative'], ['Mix', 'script { } blocks']],
      say: 'Jenkins has two syntaxes. Declarative starts with pipeline, has a fixed structure, validates early and is easier to read, so it is the recommended default. Scripted starts with node and is plain Groovy code: more flexible, but easier to turn into a tangle. When a declarative pipeline needs a bit of logic, wrap it in a script block instead of switching syntax. The pipeline syntax page in Jenkins generates snippets for you.',
      key: '<b>Declarative</b> (<code>pipeline { }</code>): structured, recommended. <b>Scripted</b> (<code>node { }</code>): free-form Groovy. Need logic? A <code>script { }</code> block inside declarative.',
      cmd: "// declarative\npipeline { agent any; stages { stage('Build') { steps { sh 'mvn package' } } } }\n// scripted\nnode { stage('Build') { sh 'mvn package' } }",
      term: ['// Declarative (recommended)', "pipeline { agent any", "  stages { stage('Build') { steps { sh 'mvn package' } } } }", '', '// Scripted', "node {", "  stage('Build') { sh 'mvn package' }", "}"],
      boxes: [['Declarative', 'pipeline { }'], ['Scripted', 'node { }'], ['script { }', 'logic inside declarative'], ['Snippet generator', 'Pipeline Syntax page']], hot: 0 }),
  ],
};
