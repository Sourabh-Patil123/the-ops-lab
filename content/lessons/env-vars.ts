// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const envVars: Lesson = {
  id: 'env-vars', t: 'Environment variables, PATH and .bashrc', min: 7, lvl: 'Beginner',
  will: ['Read, set and remove variables', 'Understand PATH and which', 'Switch Java versions with JAVA_HOME and PATH', 'Make settings permanent in ~/.bashrc', 'Create aliases'],
  scenes: [
    S({ tag: 'VARS', n: 'Variables', t: 'Variables hold settings programs can read',
      stats: [['List all', 'printenv'], ['Set', 'export X=1'], ['Read', 'echo $X'], ['Remove', 'unset X']],
      say: 'An environment variable is a named value that every program you start can read. printenv lists them: HOME, USER, SHELL and PATH are always there. export name equals value creates one, with no spaces around the equals sign. echo dollar name reads it back, and unset removes it. Apps read settings this way, like a database host: export MYSQL underscore HOST equals your RDS endpoint.',
      key: '<code>export DB_HOST=db.internal</code> (no spaces around =) · <code>echo $DB_HOST</code> · <code>printenv</code> · <code>unset DB_HOST</code>.',
      cmd: '$ export course="AWS DevOps"\n$ echo $course\nAWS DevOps\n$ unset course',
      term: ['$ printenv | head -4', 'HOME=/home/ec2-user', 'USER=ec2-user', 'SHELL=/bin/bash', 'PATH=/usr/local/bin:/usr/bin', '$ export MYSQL_HOST=db.abc.rds.amazonaws.com', '$ echo $MYSQL_HOST', 'db.abc.rds.amazonaws.com'],
      boxes: [['printenv', 'list them all'], ['export NAME=value', 'create or change'], ['echo $NAME', 'read'], ['unset NAME', 'remove']] }),
    S({ tag: 'PATH', n: 'PATH', t: 'PATH: where the shell looks for commands', layout: 'chain', hot: 0,
      stats: [['Separator', ':'], ['Order', 'left to right'], ['Which one runs?', 'which'], ['Add a folder', 'export PATH=...']],
      say: 'When you type java, the shell does not search the whole disk. It checks each folder in PATH, from left to right, and runs the first java it finds. which java tells you which one that is. To make a different version win, put its folder at the front of PATH. Breaking PATH completely is why commands suddenly say command not found.',
      key: '<code>PATH=/a:/b:/c</code> is searched <b>left to right</b>; the first match wins. <code>which java</code> shows the winner.',
      cmd: '$ echo $PATH\n/usr/local/bin:/usr/bin:/bin\n$ which java\n/usr/bin/java',
      term: ['$ echo $PATH', '/usr/local/bin:/usr/bin:/bin', '$ which java', '/usr/bin/java', '$ export PATH=/opt/jdk11/bin:$PATH', '$ which java', '/opt/jdk11/bin/java   ← front of PATH wins'],
      boxes: [['/usr/local/bin', 'checked 1st'], ['/usr/bin', 'checked 2nd'], ['/bin', 'checked 3rd'], ['not found', 'command not found']] }),
    S({ tag: 'JAVA', n: 'Switch Java', t: 'Real task: switch the server from Java 17 to 11',
      stats: [['Installed', '11 and 17'], ['Now running', '17'], ['JAVA_HOME', 'where Java lives'], ['Goal', 'Java 11']],
      say: 'A legacy app needs Java 11, but the server defaults to 17. Both are installed under user lib j v m. Set JAVA_HOME to the Java 11 folder, which tools like Maven and Tomcat read, and put JAVA_HOME slash bin at the front of PATH so the java command finds version 11 first. Check with java dash version. On Red Hat, alternatives dash dash config java can also switch the system default.',
      key: '<code>export JAVA_HOME=/usr/lib/jvm/java-11-openjdk</code> + <code>export PATH=$JAVA_HOME/bin:$PATH</code> → <code>java -version</code> says 11.',
      cmd: '$ ls /usr/lib/jvm\njava-11-openjdk  java-17-openjdk\n$ export JAVA_HOME=/usr/lib/jvm/java-11-openjdk\n$ export PATH=$JAVA_HOME/bin:$PATH\n$ java -version\nopenjdk version "11.0.25"',
      term: ['$ java -version', 'openjdk version "17.0.13"', '$ ls /usr/lib/jvm', 'java-11-openjdk  java-17-openjdk', '$ export JAVA_HOME=/usr/lib/jvm/java-11-openjdk', '$ export PATH=$JAVA_HOME/bin:$PATH', '$ java -version', 'openjdk version "11.0.25"'],
      boxes: [['JAVA_HOME', 'read by Maven, Tomcat'], ['PATH front', 'java finds 11 first'], ['java -version', 'verify'], ['alternatives', 'system-wide option']], hot: 1 }),
    S({ tag: 'PERSIST', n: '.bashrc', t: 'Make it permanent: ~/.bashrc and aliases',
      stats: [['Lost at', 'logout'], ['Runs at login', '~/.bashrc'], ['Apply now', 'source ~/.bashrc'], ['Shortcut', 'alias']],
      say: 'export only lasts for the current session; log out and it is gone. To keep it, add the export line to dot bashrc in your home folder, which Bash runs every time you log in. Use two arrows so you append and do not wipe the file. source dot bashrc applies it right away. Aliases work the same way: alias l l equals l s dash l a makes a shortcut, and putting it in dot bashrc keeps it.',
      key: "<code>echo 'export JAVA_HOME=/usr/lib/jvm/java-11-openjdk' &gt;&gt; ~/.bashrc</code> → <code>source ~/.bashrc</code>. Note <code>&gt;&gt;</code>, not <code>&gt;</code>. For all users: <code>/etc/profile.d/</code>.",
      cmd: "$ echo 'export JAVA_HOME=/usr/lib/jvm/java-11-openjdk' >> ~/.bashrc\n$ echo \"alias ll='ls -la'\" >> ~/.bashrc\n$ source ~/.bashrc",
      term: ["$ echo 'export JAVA_HOME=...java-11-openjdk' >> ~/.bashrc", "$ echo \"alias ll='ls -la'\" >> ~/.bashrc", '$ source ~/.bashrc', '$ exit', '(log in again)', '$ echo $JAVA_HOME', '/usr/lib/jvm/java-11-openjdk   ← still set'],
      boxes: [['export', 'this session only'], ['~/.bashrc', 'runs at every login'], ['source', 'apply without re-login'], ['alias', 'your own shortcuts']] }),
  ],
};
