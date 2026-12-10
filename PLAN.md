# Portfolio + Content Manager: Build Plan

Owner: Hermon Abdissa, PhD student, CSE, University of Michigan
Repo: `git@github.com:Mercury1565/portfolio.git`
Design guide: `.agents/skills/apple-design/SKILL.md` (apple-design skill)

---

## 1. Goals

1. **Meet the assignment.** Bio (1–2 paragraphs), current research (at least 1 paragraph, one per project),
   contact info that is easy to find, a link to the CV, and extras (photo, socials, projects, interests).
   Host it on GitHub Pages and/or `public.websites.umich.edu/~<uniqname>`.
2. **Promote the work.** A visitor (professor, recruiter, reviewer) should know who Hermon is, what the research is about,
   and how to get in touch within 10 seconds.
3. **Grow with the PhD.** Adding a publication, talk, news item or project takes about a minute in the
   content manager, with no HTML editing. Empty sections (such as Publications today) hide themselves
   or show a clean "forthcoming" state.

---

## 2. Architecture

```
portfolio/                         (one repo, two apps, one content folder)
├── content/                       ← the single source of truth (plain files in git)
│   ├── profile.json               name, title, bio, photo, links, contact, interests
│   ├── research/*.md              current research projects (frontmatter + body)
│   ├── publications/*.json        status: accepted | published | preprint | under-review
│   ├── projects/*.md              personal/engineering projects (GitHub picks)
│   ├── news/*.json                dated one-liners ("Paper accepted at …")
│   └── notes/*.md                 optional blog (hidden until the first post)
├── public/                        cv.pdf, headshot, project images
├── site/                          the public portfolio (Astro, static output)
├── admin/                         the companion content manager (Vite + React SPA)
└── .github/workflows/deploy.yml   build + deploy on every push to main
```

**Why this shape**
- **Content lives as files in git**: no database, no server, free hosting, full history, works with
  both GitHub Pages and UMich AFS (both serve static files only).
- **Astro** for the site: content collections with typed schemas (a publication missing a venue fails
  the build instead of rendering badly), zero JS by default (fast), and plain static HTML output.
- **The admin writes the same files** the site reads. Saving in the admin creates a git commit, and the
  GitHub Action rebuilds and redeploys the site in about a minute.

---

## 3. The public site

### Information architecture (one scrolling home page plus a few detail pages)

| Section | Content | Assignment item |
|---|---|---|
| Hero | Photo, name, "PhD student, CSE @ University of Michigan", one-line research statement, buttons: **Email** · **CV** · GitHub · LinkedIn · Scholar | Contact, CV, extras |
| About | 2 paragraphs: background (AAU ECE, A2SV, industry), research interests, goals | Bio |
| Research | One card per current project (paragraph + tags + links), with a detail page per project | Research |
| Publications | Auto-grouped by year; badges for *Accepted* / *To appear*; links to PDF, arXiv, code, BibTeX (copy button). Shows "forthcoming" until published | Grows over time |
| News | The latest 5 items, with a full archive page | Grows over time |
| Projects | Selected engineering projects with tech stack and repo links | Extras |
| Beyond research | Interests and hobbies (short) | Extras |
| Contact / footer | Email (`hermong@umich.edu`), office/lab, socials, CV again | Contact |

Pages: `/`, `/research/[slug]`, `/projects/[slug]`, `/publications`, `/news`, `/cv` (redirects to the PDF), `/notes` (later).

### Design (apple-design skill applied)
- **Restraint and purpose (§16):** one accent color, generous whitespace, content first. Nav labels name
  what they contain ("Research", "Publications"), not vague umbrellas.
- **Typography (§15):** system font stack with optical sizing; negative tracking on display sizes, about 0 on
  body; tight leading on headings and about 1.6 on body; spacing in `rem` so user text-size settings scale the layout.
- **Materials (§12):** sticky translucent nav (`backdrop-filter`) with a scroll-edge fade instead of a hard
  border; solid fallback under `prefers-reduced-transparency` and `prefers-contrast: more`.
- **Response (§1):** press feedback on pointer-down (`:active` scale 0.97) for buttons and cards.
- **Motion (§4, §7):** critically damped springs only (no bounce on things that just appear). Project/research
  cards open a detail sheet that grows from the clicked card and returns to it (spatial consistency). On
  mobile the sheet is drag-to-dismiss with velocity handoff and rubber-banding (§2, §5, §6, §9).
  Everything is interruptible.
- **Accessibility (§14):** `prefers-reduced-motion` swaps springs for cross-fades; light/dark follows
  the OS with a toggle; semantic HTML, keyboard navigable, WCAG AA contrast.
- **SEO and sharing:** `<meta>` description, Open Graph card (name + photo), `schema.org/Person` JSON-LD,
  sitemap. This is what makes "Hermon Abdissa" searchable.

---

## 4. The companion content manager (admin)

A small web app built for this site's content types:

- **Profile:** edit bio and links, upload a new headshot, **replace the CV PDF** (drag and drop).
- **Publications:** a form with authors (Hermon auto-bolded), venue, year, status, and links.
  **Paste BibTeX → auto-fill.** One-click "mark as published" when the accepted paper comes out.
- **Research / Projects:** a Markdown editor with live preview; **"Import from GitHub URL"** pre-fills
  the title, description, language and topics from the GitHub API.
- **News:** a date plus a one-liner, with optional "post to news when publishing a paper".
- **Preview:** the card renders with the site's own styles before saving.
- **Publish:** each save is a commit on `main` → the Action deploys. The admin shows deploy status.

**How the admin talks to GitHub (decision needed, see questions):**
- **A. Hosted admin + GitHub token (recommended).** The admin is a static page (for example
  `…/portfolio/admin/`). It holds no secrets. The first time, you paste a *fine-grained* GitHub token scoped
  to **only this repo, Contents: read/write**, and it is kept in that browser. Works from any device,
  including your phone. Anyone else who opens it can do nothing.
- **B. Local-only admin.** `npm run admin` on your laptop writes files and runs `git push`. This has the
  smallest security surface but only works at your machine.
- **C. Decap CMS** (off-the-shelf, GitHub OAuth). Generic forms, and it needs an OAuth proxy
  (Cloudflare Worker/Netlify). This is more moving parts than A for a worse fit.

---

## 5. Hosting and deploy

- **Primary: GitHub Pages** through a GitHub Action on every push to `main`.
  - Option 1: keep the repo name `portfolio` → `https://mercury1565.github.io/portfolio/`
  - Option 2: rename the repo to `Mercury1565.github.io` → `https://mercury1565.github.io/` (cleaner, recommended)
- **Assignment mirror: UMich web space** → `https://public.websites.umich.edu/~<uniqname>/`
  - You run `make webspace` once (part a of the ITS guide; needs your UMich login, so I can't do it).
  - `npm run deploy:umich` builds with the correct base path and uploads `dist/` to
    `sftp.itd.umich.edu:/afs/umich.edu/user/<u>/<uniqname>/Public/html/` with `sftp`/`rsync`. You run it
    because it needs your UMich (Kerberos) password and any Okta step.
  - Because AFS can't be updated from GitHub Actions, the admin's edits go live on GitHub Pages automatically.
    The UMich copy is either refreshed with one command or replaced with a tiny redirect page to the main site.
- **Optional:** a custom domain (`hermonabdissa.com`, about $12 a year) pointed at GitHub Pages.

---

## 6. Content plan (draft, to be confirmed)

**Positioning hypothesis** (from the CV and recent repos): *efficient perception systems for autonomous
machines: cutting the cost of LiDAR 3D object detection by reusing computation across frames, from the
algorithm down to the accelerator*, plus a strong hardware/computer-architecture streak.

**Research section (current):**
1. **Temporal reuse for 3D perception** (the Mnemosyne pipeline?) combines: `Point-Cloud-Similarity-Score`
   (frame-similarity gatekeeper), `mnemosyne_threshold_selector` (copy / reuse / fresh-inference thresholds),
   `warm_dfps_integration_with_mmdetection3d` + `mmdet_inference_experiment` (warm-started D-FPS in 3DSSD),
   `fps_voronoi` (adaptive point-cloud sampling).
2. **Exact 1-NN point-cloud distance on the Jetson Thor PVA** (`1nn-on-pva`): accelerating the
   similarity metric on edge hardware.
3. **LUT-Lock on LC2K** (`lut-on-lc2k`): logic locking of a pipelined processor with SAT-attack evaluation
   (research or course project?).
4. **Past: Evidence-based static branch prediction with GNNs** (BSc thesis, 99/100; `EBSBP-Using-GNNs`).

**Projects section (selected engineering):**
- `sv-kit`: debug and PPA workbench for SystemVerilog (flagship; it has screenshots)
- AI Research Copilot (Next.js + Convex + Firecrawl, from the CV)
- `Aura`: terminal AI code review before commit (Go, Bubble Tea)
- `DBTui`: keyboard-driven PostgreSQL TUI (Go)
- `http-server`: an HTTP server from raw sockets in C
- "More on GitHub →" for the rest

**Left out** (tutorial, learning, test or fork repos): Go-Learning-Path, React_Learning-Path, JS_Projects,
A2SV task repos, job_backend_escalate, mereb_firebase_dev_test, TutorHub forks, learn_cuda (empty), etc.

**Experience** (compact timeline in About, or left to the CV): PitronTech, Perago, WeyTech, A2SV.

---

## 7. Build phases

| Phase | Deliverable | Notes |
|---|---|---|
| 0 | Confirm answers to the open questions | blocks content, not code |
| 1 | Scaffold Astro site + content schemas + seed content from the CV and GitHub | `npm run dev` works |
| 2 | Design system + home page sections (apple-design) | light/dark, reduced motion |
| 3 | Detail pages, publications, news, SEO/OG, 404 | |
| 4 | GitHub Action → GitHub Pages | site live |
| 5 | Admin app: profile, publications (+BibTeX), research/projects (+GitHub import), news, uploads | |
| 6 | Admin ↔ GitHub API publishing + deploy status | |
| 7 | UMich mirror script + README "how to update my site" | you run the AFS steps |
| 8 | QA: Lighthouse (aim 95+), mobile, keyboard, screen-reader pass | |

---

## 8. Decisions (2026-12-10)

- **Admin:** local only (`npm run admin`), publishing with git commit + push. A hosted admin can come later.
- **Address:** `hermon.github.io` isn't available (the GitHub username `hermon` belongs to someone else),
  so the site is at `https://mercury1565.github.io/portfolio/`. UMich mirror: `public.websites.umich.edu/~hermong/`.
- **Accepted paper:** left out; Hermon will add it through the site manager.
- **Advisor/lab:** Prof. Valeria Bertacco, AB Lab (CSE, UMich).
- **LUT-Lock and PVA projects:** OK to feature.
- **CV and photo:** Hermon will upload them through the site manager.
- **Links:** LinkedIn now; Scholar and ORCID later, through the site manager.
- **Interests:** soccer, movies, oldies (Eagles, Queen, Don Williams).
- **Old Vercel portfolio:** leave as is.

## 9. Status

Phases 1–7 are built (site, design, detail pages, SEO, GitHub Pages workflow, site manager, UMich script).
See README.md for how to use it.
