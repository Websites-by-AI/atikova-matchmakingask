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

## Intake wiring (added 2026-12-17)

The `#apply` form posts same-origin to `functions/api/requests.js`, which forwards the
free text to the Atikova intake agent (`https://autonomous.atikova.com/api/requests`).
The agent only ever stores a `pending_review` record; a human approves before anything
reaches a counterparty. `_headers` allows `form-action 'self'` and `connect-src 'self'`
for exactly this path. The unrelated "Dating project" block was removed from the page.
Tests: `node --test test/requests.test.mjs` (8 tests).
