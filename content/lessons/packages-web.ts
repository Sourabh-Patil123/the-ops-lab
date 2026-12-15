// @ts-nocheck
import type { Lesson } from '@/content/types';
import { S } from './_kit';

export const packagesWeb: Lesson = {
  id: 'packages-web', t: 'Installing software and running a web server', min: 9, lvl: 'Beginner',
  will: ['Install, inspect and remove packages with yum/dnf', 'Know the apt equivalents', 'Start, stop and enable services', 'Know where nginx and Apache keep config, pages and logs', 'Put nginx in front of an app as a reverse proxy'],
  scenes: [
    S({ tag: 'YUM', n: 'yum / dnf', t: 'Packages: install software the managed way',
      stats: [['Install', 'yum install -y'], ['Details', 'yum info'], ['Installed?', 'rpm -qa | grep'], ['Ubuntu', 'apt']],
      say: 'A package manager downloads software from trusted repositories, along with everything it depends on, and keeps track of what is installed. On Red Hat family systems that is yum, or its newer name dnf. yum install dash y installs without asking, which scripts and EC2 user data need. yum info describes a package, yum remove uninstalls, yum update upgrades everything, and rpm dash q a lists what is installed. On Ubuntu the same jobs are apt install, apt show and apt remove.',
      key: '<code>sudo yum install -y nginx</code> · <code>yum info nginx</code> · <code>sudo yum remove nginx</code> · <code>sudo yum update -y</code> · <code>rpm -qa | grep nginx</code>. Ubuntu: <code>apt</code>.',
      cmd: '$ sudo yum install -y nginx\n$ rpm -qa | grep nginx\nnginx-1.20.1-14.el9.x86_64',
      term: ['$ yum info httpd', 'Name    : httpd', 'Summary : Apache HTTP Server', '$ sudo yum install -y httpd', 'Installing: httpd  apr  mailcap', 'Complete!', '$ rpm -qa | grep httpd', 'httpd-2.4.57-5.el9.x86_64'],
      boxes: [['yum / dnf', 'RHEL, Amazon Linux'], ['apt', 'Debian, Ubuntu'], ['-y', 'say yes: needed in scripts'], ['rpm -qa', 'what is installed']] }),
    S({ tag: 'SERVICE', n: 'systemctl', t: 'Installed is not running: start and enable',
      stats: [['Start now', 'start'], ['At boot', 'enable'], ['Check', 'status'], ['Logs', 'journalctl -u']],
      say: 'Installing a server program does not start it. systemctl start runs it now; systemctl enable makes it start at every boot; enable dash dash now does both. status shows whether it is active and its latest log lines, and journalctl dash u shows its full log. The older service command still works and simply forwards to systemctl. To list every service, use list units with type service, and grep for the one you want.',
      key: '<code>sudo systemctl enable --now nginx</code> → <code>systemctl status nginx</code> → <code>journalctl -u nginx</code> if it fails. Old style: <code>service nginx status</code>.',
      cmd: '$ sudo systemctl enable --now nginx\n$ systemctl status nginx\n   Active: active (running)',
      term: ['$ systemctl status nginx', '   Active: inactive (dead)', '$ sudo systemctl enable --now nginx', '$ systemctl status nginx', '   Active: active (running)', '$ systemctl list-units --type=service \\', '     --all | grep nginx'],
      boxes: [['start / stop', 'right now'], ['enable / disable', 'at boot'], ['restart / reload', 'after config changes'], ['status / journalctl', 'is it ok? why not?']], hot: 1 }),
    S({ tag: 'PATHS', n: 'Where things live', t: 'nginx vs Apache: config, pages and logs',
      stats: [['nginx config', '/etc/nginx'], ['nginx pages', '/usr/share/nginx/html'], ['Apache config', '/etc/httpd'], ['Apache pages', '/var/www/html']],
      say: 'Every service splits into three places: config in etc, content somewhere under usr or var, and logs in var log. On Red Hat, nginx reads slash etc slash nginx slash nginx dot conf and serves pages from usr share nginx html. Apache, called httpd, reads etc httpd conf httpd dot conf and serves var www html. Both want port eighty, so only one can run at a time; the second fails with address already in use.',
      key: '<b>nginx</b>: <code>/etc/nginx/nginx.conf</code>, <code>/usr/share/nginx/html</code>, <code>/var/log/nginx</code>. <b>Apache</b>: <code>/etc/httpd/conf/httpd.conf</code>, <code>/var/www/html</code>, <code>/var/log/httpd</code>.',
      cmd: '$ echo "<h1>Hello</h1>" | sudo tee /usr/share/nginx/html/index.html\n$ curl localhost',
      term: ['$ sudo systemctl start httpd', 'Job for httpd.service failed.', '$ journalctl -u httpd | tail -1', 'Address already in use: 0.0.0.0:80', '$ sudo ss -tlnp | grep :80', 'LISTEN 0.0.0.0:80  users:(("nginx"))'],
      boxes: [['config', '/etc/nginx, /etc/httpd'], ['pages', '/usr/share/nginx/html, /var/www/html'], ['logs', '/var/log/nginx, /var/log/httpd'], ['port 80', 'one server at a time']], hot: 3 }),
    S({ tag: 'PROXY', n: 'Reverse proxy', t: 'nginx in front of your app', layout: 'chain', hot: 1,
      stats: [['Public port', '80/443'], ['App port', '8080'], ['Directive', 'proxy_pass'], ['Test', 'nginx -t']],
      say: 'Apps like Tomcat or Node usually listen on a high port such as 8080. nginx sits in front on port eighty, takes every request and passes it to the app with proxy pass. That gives you one public entry point, HTTPS in one place, and the option to spread load over several app servers. On AWS the target can be an internal load balancer\'s DNS name. Always run nginx dash t before reloading. And never redirect HTTP to HTTPS until a certificate is installed, or every visitor hits an error.',
      key: '<code>location / { proxy_pass http://127.0.0.1:8080; }</code> → <code>sudo nginx -t</code> → <code>sudo systemctl reload nginx</code>. No HTTPS redirect without a certificate.',
      cmd: 'server {\n  listen 80;\n  location / { proxy_pass http://127.0.0.1:8080; }\n}',
      term: ['# /etc/nginx/conf.d/app.conf', 'server {', '    listen 80;', '    location / {', '        proxy_pass http://127.0.0.1:8080;', '    }', '}', '$ sudo nginx -t && sudo systemctl reload nginx'],
      boxes: [['Browser', 'http://site:80'], ['nginx :80', 'reverse proxy'], ['App :8080', 'Tomcat / Node'], ['Database', 'private']] }),
  ],
};
