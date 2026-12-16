// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const ansiblePlaybooks: Lesson = {
  id: 'ansible-playbooks', t: 'Playbooks: automation you can save and repeat', min: 8, lvl: 'Beginner',
  will: ['Read YAML confidently', 'Write a playbook with plays and tasks', 'Check syntax and dry-run with --check', 'Read the play recap', 'Build a LAMP server playbook'],
  scenes: [
    S({ tag: 'YAML', n: 'YAML', t: 'YAML in five minutes',
      stats: [['Indent', 'spaces, never tabs'], ['List item', '- '], ['Key/value', 'key: value'], ['Starts with', '---']],
      say: 'Playbooks are written in YAML, which uses indentation to show structure. Use two spaces, never tabs. A line starting with a dash and a space is a list item. key colon space value is a setting. A file usually starts with three dashes. Almost every beginner error is indentation: a task indented one space too far or too little. Your editor\'s YAML mode and the syntax check catch these.',
      key: 'Two-space indents (no tabs) · <code>- </code> list item · <code>key: value</code> · <code>---</code> at the top. Most errors are <b>indentation</b>.',
      cmd: '---\n- name: Web servers\n  hosts: web\n  tasks:\n    - name: Install nginx\n      dnf:\n        name: nginx\n        state: present',
      term: ['---', '- name: Web servers        # a list of plays', '  hosts: web', '  become: true', '  tasks:                   # a list of tasks', '    - name: Install nginx', '      dnf:', '        name: nginx', '        state: present'],
      boxes: [['---', 'start of document'], ['- item', 'a list entry'], ['key: value', 'a setting'], ['2 spaces', 'never tabs']] }),
    S({ tag: 'SHAPE', n: 'Plays & tasks', t: 'A playbook is plays, and plays are tasks', layout: 'chain', hot: 2,
      stats: [['Playbook', 'one .yml file'], ['Play', 'hosts + tasks'], ['Task', 'name + module'], ['Order', 'top to bottom']],
      say: 'A playbook is a YAML file containing one or more plays. Each play picks a group of hosts, whether to become root, and a list of tasks. Each task has a readable name and calls one module with its arguments. Ansible runs task one on all hosts in the group, then task two on all of them, and so on, from top to bottom. Good task names make the output read like a checklist.',
      key: 'Playbook → <b>plays</b> (<code>hosts</code>, <code>become</code>, <code>tasks</code>) → <b>tasks</b> (<code>name</code> + one module). Runs top to bottom, each task on all hosts.',
      cmd: '- name: Configure web servers\n  hosts: web\n  become: true\n  tasks:\n    - name: Install nginx\n      dnf: { name: nginx, state: present }\n    - name: Start nginx\n      service: { name: nginx, state: started, enabled: true }',
      term: ['- name: Configure web servers', '  hosts: web', '  become: true', '  tasks:', '    - name: Install nginx', '      dnf: { name: nginx, state: present }', '    - name: Start and enable nginx', '      service: { name: nginx, state: started, enabled: true }'],
      boxes: [['playbook.yml', 'the file'], ['play', 'hosts: web'], ['task', 'name + module'], ['module', 'dnf, service, copy']] }),
    S({ tag: 'RUN', n: 'Run & recap', t: 'Check it, dry-run it, run it',
      stats: [['Syntax', '--syntax-check'], ['Dry run', '--check --diff'], ['Run', 'ansible-playbook'], ['Summary', 'PLAY RECAP']],
      say: 'First run ansible-playbook with dash dash syntax check to catch YAML mistakes without touching servers. Then dash dash check runs a dry run that reports what would change, and dash dash diff shows the line differences in files. Then run it for real. The play recap at the end counts ok, changed, unreachable and failed per host. Run it a second time: if changed is zero, your playbook is idempotent.',
      key: '<code>--syntax-check</code> → <code>--check --diff</code> (dry run) → run → read <b>PLAY RECAP</b>. Second run with <code>changed=0</code> = idempotent. <code>-l web1</code> limits to one host.',
      cmd: '$ ansible-playbook web.yml --syntax-check\n$ ansible-playbook web.yml --check --diff\n$ ansible-playbook web.yml',
      term: ['$ ansible-playbook web.yml --syntax-check', 'playbook: web.yml', '$ ansible-playbook web.yml', 'TASK [Install nginx] ***', 'changed: [web1]', 'changed: [web2]', 'PLAY RECAP ***', 'web1 : ok=3 changed=2 unreachable=0 failed=0', 'web2 : ok=3 changed=2 unreachable=0 failed=0'],
      boxes: [['--syntax-check', 'YAML ok?'], ['--check --diff', 'what would change'], ['run', 'apply it'], ['PLAY RECAP', 'per-host totals']] }),
    S({ tag: 'LAMP', n: 'LAMP example', t: 'Example: a LAMP web server in one playbook',
      stats: [['L', 'Linux'], ['A', 'Apache (httpd)'], ['M', 'MariaDB/MySQL'], ['P', 'PHP']],
      say: 'A classic exercise is a LAMP server: Linux, Apache, MariaDB and PHP. The playbook installs the three packages with one task using a list, copies a PHP test page into the web root, and makes sure Apache and the database are started and enabled. Run it on one fresh server or fifty: the result is the same. Note that on Red Hat family systems Apache is called httpd.',
      key: '<code>dnf: name=[httpd, mariadb-server, php] state=present</code> → <code>copy</code> index.php to <code>/var/www/html</code> → <code>service</code> httpd and mariadb started + enabled.',
      cmd: '- hosts: web\n  become: true\n  tasks:\n    - dnf: { name: [httpd, mariadb-server, php], state: present }\n    - copy: { src: index.php, dest: /var/www/html/index.php }\n    - service: { name: httpd, state: started, enabled: true }\n    - service: { name: mariadb, state: started, enabled: true }',
      term: ['- name: LAMP server', '  hosts: web', '  become: true', '  tasks:', '    - dnf: { name: [httpd, mariadb-server, php], state: present }', '    - copy: { src: index.php, dest: /var/www/html/index.php }', '    - service: { name: httpd, state: started, enabled: true }', '    - service: { name: mariadb, state: started, enabled: true }'],
      boxes: [['httpd', 'web server'], ['mariadb', 'database'], ['php', 'language'], ['/var/www/html', 'web root']] }),
  ],
};
