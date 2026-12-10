# Hermon Abdissa: personal website

My academic website, plus a local **site manager** for updating it without touching code.

- **Live (GitHub Pages):** https://mercury1565.github.io/portfolio/
- **UMich mirror:** https://public.websites.umich.edu/~hermong/

## Updating the site (day to day)

```bash
npm install          # first time only
npm run admin        # opens the site manager at http://localhost:4322
```

1. Edit anything: profile, research, publications, projects, news, notes, files.
   A live preview of the site sits on the right.
2. **Save** (or ⌘S). This writes the files in `content/` and updates the preview.
3. Go to **Publish** → describe the change → **Publish**. This commits and pushes to GitHub, and
   GitHub Actions rebuilds the live site in about a minute.
4. *(Optional)* Refresh the UMich copy: `npm run deploy:umich`.

Common tasks:

| I want to… | In the site manager |
|---|---|
| Upload my CV | Profile → Photo & CV → Upload. The `/cv/` link always points to the latest one. |
| Add my photo | Profile → Photo & CV → Upload (square or portrait, 800px+) |
| Add a paper | Publications → New → **Paste BibTeX** → check status/links → Save |
| Mark the accepted paper as published | Open it → Status: Published → add links → Save |
| Add Google Scholar / ORCID | Profile → Profiles & links |
| Post news | News → New → date + one sentence → Save |
| Add a project from GitHub | Projects → New → Import from GitHub → Save |
| Write a blog post | Notes → New (starts as a draft, hidden until you switch Draft off) |

Everything is plain files, so you can also edit `content/` directly in an editor.

## One-time setup

### GitHub Pages
1. Push this repo to GitHub (`Mercury1565/portfolio`).
2. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` now deploys (`.github/workflows/deploy.yml`).

### UMich web space (public.websites.umich.edu/~hermong)
1. Create your web space once, using ITS's [make webspace tool](https://teamdynamix.umich.edu/TDClient/30/Portal/KB/ArticleDet?ID=7243),
   or run `ssh hermong@login.itd.umich.edu` and then `~umweb/bin/make-webspace`.
   This creates `~/Public/html` in your AFS home with the right permissions. A brand-new AFS home
   can take up to 24 hours to show up on the web server.
2. From this folder run `npm run deploy:umich`. It builds the site for `/~hermong/` and uploads it to
   `sftp.itd.umich.edu:Public/html/` with `scp`.
   - `hermong@sftp.itd.umich.edu` is ssh's *user@host* format (your uniqname at the server), not an email address.
   - The password is your UMich (Kerberos) password, the same one you use for Okta. Nothing appears while you type.
   - If UMich asks for a second step, approve it in Okta Verify.
   Try `npm run deploy:umich -- --dry` first to build without uploading.
   Override with `UMICH_UNIQNAME`, `UMICH_HOST` or `UMICH_DIR` if needed.

## Project layout

```
content/             ← all site content (edited by the site manager)
  profile.json         name, bio, photo, CV, links, education, experience, interests
  research/*.md        research projects (summary paragraph + project page)
  publications/*.md    papers; the section appears once there is one
  projects/*.md        engineering projects
  news/*.md            dated updates
  notes/*.md           optional blog
public/uploads/      ← CV, photo, images, PDFs
src/                 ← the site (Astro). src/schemas.ts defines every content field.
admin/               ← the site manager (React + a small local API in admin/server/api.ts)
scripts/             ← admin launcher, UMich deploy
```

## Development

```bash
npm run dev          # site only, http://localhost:4321/portfolio/
npm run build        # production build → dist/
npm run check        # type-check
```

Design follows the `apple-design` skill (`.agents/skills/apple-design`): system typography with
size-specific tracking, a single accent, translucent navigation with a scroll-edge effect, instant
press feedback, critically damped spring motion, cards that grow into their pages (view transitions),
light/dark themes, and full support for reduced motion, reduced transparency and increased contrast.
