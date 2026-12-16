# Atikova Matchmaking — Civic pilots

Static landing page for the Atikova civic-pilot matchmaking concept.

**Live:** https://matchmaking.atikova.com

## Structure

- `index.html` — the whole site (inline CSS + small JS for the mobile menu and theme filters)
- `robots.txt` — content-signals robots file
- `_headers` — response headers (CSP etc.), applied automatically by Cloudflare Pages

## Deployment

This repo is connected to a **Cloudflare Pages** project (production branch: `main`),
serving the custom domain `matchmaking.atikova.com`.

To publish a change: edit the files and push to `main` — Cloudflare Pages builds
and deploys automatically. Preview deployments are created for pull requests.

No build step: `main` is served as-is (output directory: repo root).
