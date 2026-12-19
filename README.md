# The Ops Lab

Animated, narrated DevOps lessons, from Linux to Kubernetes, CI/CD, AWS, Terraform and Grafana, one scene at a time.
Built for beginners, working engineers and interview prep.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out
```

## Deploy to Vercel

1. Go to vercel.com → **Add New → Project** → import this GitHub repo.
2. Framework preset: **Next.js**. Leave the build settings at their defaults.
3. Click **Deploy**. Every push to `main` redeploys automatically.

## Curriculum (10 tracks, in learning order)

| # | Track | Ready now |
|---|-------|-----------|
| 1 | Linux | All 15 lessons (complete) |
| 2 | Networking | All 5 lessons (complete) |
| 3 | Git | All 8 lessons (complete) |
| 4 | Docker | All 9 lessons (complete) |
| 5 | Kubernetes | All 11 lessons (complete) |
| 6 | CI/CD | All 12 lessons (complete) |
| 7 | AWS Cloud Basics | All 9 lessons (complete) |
| 8 | Terraform | All 10 lessons (complete) |
| 9 | Ansible | All 6 lessons (complete) |
| 10 | Prometheus & Grafana | All 6 lessons (complete) |

Each track runs Beginner → Intermediate → Interview prep. The full lesson list is in `content/curriculum.ts`.

## Roadmap

- **Phase 1 (done):** Next.js project, lesson player, full curriculum outline.
- **Phase 2–3 (done):** all 62 lessons across 9 tracks (Linux 13, Git 8, CI/CD 11), including an interview-prep lesson per track.
- **Done:** day/night themes, Playground (pretend terminal for Linux with pipes, Docker and Compose, kubectl, Git and Terraform at /playground).
- **Done:** Certification for all 9 tracks (10-question exams, 70% to pass, printable certificate saved in the browser). Add more tracks in components/Certification.tsx (BANK).
- **Done:** Labs: 10 guided missions in the pretend terminal (content/labs.ts) with self-checking steps and hints, covering every track. Playground modes: Linux, Docker, kubectl, Git, Terraform, Networking, CI/CD, AWS CLI, Prometheus.
- **Done:** Interview Prep (/interview): 225 questions, 25 for every topic (14 theory, 6 practical, 5 troubleshooting). Practicals for Linux, Git, Docker, Kubernetes and Terraform are auto-checked in the terminal. Questions live in content/interview.ts.
- **Done:** Flashcards (decks, flip, missed cards come back, keyboard 1/2/3) and Mock Interview (multi-topic, timer, read aloud, key-point self-check, follow-up, scored report).
- **Done:** Scenarios: 9 interactive incident stories (one per topic) with real output per move, downtime score, root cause, ideal path and prevention. Stories live in content/scenarios.ts.
- **Done:** Privacy Policy (/privacy, with a button to delete saved progress), Terms of Use (/terms, Indian law) and Contact (/contact, opens the visitor's email app to admin@theopslab.com), plus a site-wide footer.
- **Done:** Linux expansion from the class lectures: 8 new lessons (13 total), about 60 new Playground commands, 5 new labs (15 total), 16 more Linux interview questions, and a searchable Linux command reference (/commands, 77 commands with Try it buttons).
- **Done:** Git expansion from lectures 65-72: 4 new Git lessons + DevOps tool chain lesson, a full Git simulator in the Playground, 5 new Git labs (20 labs total), 15 more Git interview questions (40), Git tab on the Commands page (31 commands), and 40-question exam pools for every track (360 questions).
- **Done:** Ansible track from lectures 81-85: 6 lessons (agentless setup with keys + become, ad-hoc modules, playbooks, variables/loops/when/handlers/tags, templates/roles/Galaxy/Vault, and a Jenkins → Ansible → Tomcat project), an Ansible Playground mode (control node managing web1, web2, db1), 3 Ansible labs (23 total), 28 interview questions with 3 auto-checked practicals, a 40-question exam, and an Ansible tab on the Commands page (24 commands). Site total: 68 lessons, 10 tracks.
- **Done:** Docker stage 1 from lectures 86-91: 4 new Docker lessons (why containers, running containers, Dockerfile build and push, Swarm with a Jenkins deploy). Site total: 72 lessons.
- **Done:** Kubernetes stage 2 from lectures 92-99: 5 new lessons (first cluster with minikube/kops/namespaces, workloads incl. Jobs/CronJobs/DaemonSets, Services and Ingress, storage/resources/HPA/quotas, scheduling/sidecars/RBAC/Argo CD). Site total: 77 lessons.
- **Done:** Docker + Kubernetes stage 3: about 50 new Playground commands (docker tag/login/push/history/stats/kill/attach/system prune, Swarm services and stacks; kubectl contexts, set image, rollout history, ReplicaSets, endpoints, HPA, CronJobs, DaemonSets, PVCs, RBAC can-i, taints, plus a broken "shop" namespace to fix), 4 new labs (27 total), 31 new interview questions (Docker 40, Kubernetes 41), 3 new scenarios (18 total), 39 new exam questions on the new topics (Docker 58, Kubernetes 61), and Docker and kubectl tabs on the Commands page (29 + 28 commands).
- **Done:** Terraform stage 1 from lectures 101-107: 6 new lessons (first project done safely, variables/types/functions, count/for_each/lifecycle, workspaces and remote state, VPC + ALB project, existing infrastructure). Site total: 83 lessons.
- **Done:** Project lessons stage 2 from lectures 100 and 108-110: monitoring setup (kube-prometheus-stack, node_exporter, Alloy), CodePipeline to a three-tier app, ECR to ECS Fargate with CI/CD, and a DevSecOps pipeline to EKS. Site total: 87 lessons.
- **Done:** Terraform practice (stages 3-4): a full Terraform Playground simulator (init/fmt/validate, saved plans, count and tfvars, workspaces, S3 backend migration, stuck lock + force-unlock, drift with -refresh-only, -replace, import blocks with generated config, state list/show/mv/rm), 4 Terraform labs (31 total), Terraform and AWS CLI tabs on the Commands page (24 + 12 commands, with new ECR/ECS/SSM/CodePipeline commands in the AWS simulator), 26 interview questions (Terraform 40, AWS 31, Prometheus & Grafana 30), 4 scenarios (22 total) and 20 Terraform exam questions (60). Site total: 87 lessons, 10 tracks.
- **Done:** Home page: a "Continue where you left off" card and the route list of tracks with lesson counts (the full lesson-list cards were removed from the home page; lessons are in the sidebar, the 8-week path and search) (lib/progress.ts saves the last lesson opened). Sharing and search engines: link preview image (app/og.png, built at build time), favicon (app/icon.svg), sitemap.xml, robots.txt, and a description and canonical URL for every lesson page.
- **Done:** Site search: a Search button in the header, or Ctrl+K / Cmd+K / "/" anywhere. Finds lessons, commands, labs, interview questions and scenarios (index in lib/search-index.ts, loaded only when search opens). Deep links: /commands/?topic=k8s&q=rollout, /labs/?lab=ID, /interview/?topic=docker&q=ID, /interview/?scenario=ID.
- **Done:** My progress (/progress): daily streak (any finished lesson, lab, exam, scenario or interview mark counts), a 16-week activity chart, totals, per-track progress and what to do next. The header shows the streak and links there.
- **Done:** Back up and restore progress on /progress: downloads every opslab-* entry as a JSON file and merges a restored file with what the browser already has (lib/backup.ts). Nothing is uploaded.
- **Done:** Command flashcards on /commands (Flashcards tab, or /commands/?view=cards): every command in the reference for the chosen tool, both ways round (command → what it does, task → which command), decks per group, weak and new cards, marks saved as opslab-cmdcards.
- **Done:** DevOps in 8 weeks (/path): a week-by-week order through every lesson, lab, scenario and exam, with ticks from saved progress and a "you are here" week. The plan lives in content/path.ts; lessons listed there that are not written yet are skipped, and `npm run dev` warns about any finished lesson that is not on the path.
- **Done:** Capstone project (/capstone): "Shopfront", a small Flask app taken through Git, Docker, Terraform (ECR, OIDC role, VPC and EKS modules), GitHub Actions with a Trivy scan, Ansible, Argo CD, Prometheus and Grafana, then an incident drill, postmortem and teardown. 9 milestones with real files, copy buttons, "done when" checks (saved as opslab-capstone) and lessons to revise. Content in content/capstone.ts.
- **Done:** 4 new lessons: Python for automation and YAML and JSON (Linux track), Secrets management with Vault, Secrets Manager, OIDC and External Secrets, and a hands-on cloud cost waste hunt (AWS track). All four are on the 8-week path. Site total: 91 lessons.
- **Done:** Accessibility pass (axe-core, WCAG 2 AA, light and dark, desktop and phone: no violations on the main pages): text colours that keep 4.5:1 contrast (--brand-tx, --brand-bg, --c-tx, --tc-tx in globals.css; --brand stays the decorative orange), a main landmark and "Skip to content" link on every page, heading order, visible keyboard focus, labelled diagrams and logo link, underlined links in body text, keyboard-scrollable code, and reduced motion respected site-wide. Phone header fits on one row on lesson pages.
- **Done:** Upgraded Next.js 14.2 → 16.5.3 (includes the December 2026 security fixes) and React 18 → 19. Builds use Turbopack; lesson pages read `params` as a Promise; `npm run lint` (removed from Next 16) is replaced by `npm run typecheck`. Needs Node 20.9 or newer.
- **Done:** Four narration voices: three recorded Kokoro voices (Heart, the default; Michael; Fenrir) and Samantha, Apple's built-in voice, which is listed only on Apple devices. No other browser voices are offered. `npm run voice` (scripts/make-voice.mts) records every narration sentence for each voice in RECORDED_VOICES (lib/narration.ts) into public/voice/<id>.mp3 plus manifest.json. Kokoro is an open-source voice (Apache-2.0) that runs on your own computer with no account or key (setup steps at the top of scripts/kokoro-voice.py); a new voice takes about an hour on 4 CPU cores, and `--voice kokoro:am_michael` records one voice only. A Google Cloud voice id such as `en-US-Chirp3-HD-Charon` also works and needs GOOGLE_TTS_API_KEY. Only new or changed sentences are recorded (files are named by a hash of voice and text); `--dry` counts, `--prune` removes clips for text that no longer exists. A sentence with no clip is read by the device's own voice. Words the voice mispronounces (AWS, IAM, CI/CD…) are spelled out in the SAY list in scripts/kokoro-voice.py. Samantha can't be recorded for the site: Apple's license allows its voices only on the device.
- **Done:** Narration-synced diagrams (lib/stage.ts). While a lesson plays, each part of the diagram appears when the voice mentions it (a word on the part matched in a sentence; parts with no match keep their place in the build), the part being explained glows while earlier parts step back, and terminal lines type themselves out. Browsing scenes by hand shows the normal animation. Moving dots stay hidden until their motion starts. Reduced-motion settings turn the syncing off.
- **Done:** Lesson videos for YouTube, Shorts and Reels. `npm run video -- <track> <lesson> <scene|all> [--vertical]` (scripts/make-video.mts) turns a lesson scene into a 1080p MP4 in videos/ (git-ignored): the diagram builds as the recorded Heart voice mentions each part, the part being explained glows, terminal lines type themselves out, captions run underneath, and a closing card shows the site address. `--vertical` makes 1080x1920 with a camera that follows the part being explained. Needs `npm run build` first (it reuses the site's CSS), ffmpeg, the voice clips, and `npx playwright install chromium` once.
- **Done:** Calmer, narration-paced diagrams: helpers write each element's delay as --d (seconds) and the player sets --pace, so while a lesson plays the drawing builds up over about 70% of the scene's narration (1x to 3x slower); browsing by hand stays at normal speed. Softer pop-in and slower flowing wires.
- **Done:** Lesson quiz: 3 quick questions at the end of every lesson (273 in all, in content/quizzes/, one file per group of tracks). Each answer shows right or wrong with a one-line reason; the best score is saved as opslab-quiz and finishing a quiz counts toward the daily streak. Options are shuffled by a fixed hash, so the right answer's position varies. When you add a lesson, add its quiz under the lesson id (a lesson with no quiz simply shows none).
- **Done:** "Read this lesson": under the player, the whole lesson as text (goals, then each scene's narration, key idea and commands), rendered on the server so search engines can read it (components/LessonText.tsx). It starts folded.
- **Next:** more scenarios per topic; sign-up and accounts (update the Privacy Policy first)
- **Phase 4:** playground, hands-on labs, certification, team/student dashboards.

## Lesson workflow

1. **Pick the topic** in `content/curriculum.ts` (each planned lesson is a `soon(...)` entry).
2. **Write the script:** 6 to 8 scenes, each with narration, a key idea and a real command.
3. **Draw the scenes** with the helpers in `lib/svg.ts` (for custom elements use `d(seconds)` or `style="--d:0.4"`, not `animation-delay`, so the timing follows the narration) (`node`, `zone`, `wire`, `dot`, `term`, `meter`, …) on a 720×390 canvas.
4. **Add the file** `content/lessons/<id>.ts` and swap the `soon(...)` entry for the import.
5. **Check** on desktop and phone with `npm run dev`, run `npm run voice` to record the new narration, then push. Vercel deploys it.

## How a scene is defined

```ts
{
  tag: 'BOOT', n: 'Boot', t: 'Power on to login prompt',
  stats: [['Stage','firmware'], ['Elapsed','0.0 s'], ['PID 1','systemd'], ['Target','multi-user']],
  say: 'Narration, split into captions by sentence…',
  key: 'Key idea, <b>bold allowed</b>.',
  cmd: '$ systemd-analyze\nStartup finished in 2.1s',
  svg: () => node(20,150,100,80,'Power','button',0.3) + wire('M60 190 L660 190') + dot('M70 190 L650 190', 5),
}
```

## Project layout

```
app/                     pages (home, /learn/[track]/[lesson], /playground), sitemap.ts, robots.ts, og.png (share image), icon.svg
components/Playground.tsx pretend terminal: Linux, Docker and kubectl simulators
components/Player.tsx    lesson player: scenes, narration, captions, progress
components/Header.tsx
content/curriculum.ts    10 tracks and every lesson
content/lessons/*.ts     one file per finished lesson
lib/svg.ts               drawing helpers for animated scenes
lib/progress.ts          saved-progress keys, activity log and streak helpers
lib/site.ts              site URL, name and description (change SITE_URL if the domain changes)
```

Narration plays the recorded clips in public/voice (see `npm run voice` above), so it sounds the same everywhere. lib/voices.ts offers Samantha as the only browser voice, on Apple devices; the voice settings button in the lesson player lets visitors choose (saved as opslab-voice). Progress and your day/night theme choice are saved in the browser (every key starts with opslab-; see the Privacy Policy table).
