# stagepin

**Self-hosted click-to-comment review for any website, an alternative to Vercel-style preview comments. Zero-code reverse proxy that injects a Shadow DOM visual feedback overlay, captures console and failed-network diagnostics, persists threads in SQLite, and pushes pins straight to GitHub Issues/PRs.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >=24](https://img.shields.io/badge/node-%3E%3D24.0.0-brightgreen.svg)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-informational.svg)](#architecture)

[![Watch the 15-second stagepin demo](https://github.com/flipcyde101/stagepin/releases/download/v0.1.0/stagepin-poster.png)](https://github.com/flipcyde101/stagepin/releases/download/v0.1.0/stagepin-demo.mp4)

[Watch the 15-second stagepin demo (MP4)](https://github.com/flipcyde101/stagepin/releases/download/v0.1.0/stagepin-demo.mp4)

## The problem

Getting design or QA feedback on a staging site usually means screenshots in chat with arrows drawn on them, and nobody records the console error that was on screen at the time. Hosted preview-comment tools fix that, but only if your site is deployed on their platform, and your review comments live on someone else's servers.

stagepin gives any site the same click-to-comment review, self-hosted. You run it in front of a local or staging URL; it serves the same pages with a small overlay added. Reviewers click an element to pin a comment, and each pin saves the element, the viewport, and recent console and failed-network events. Pins are stored in a local SQLite file and can be sent to a GitHub issue or PR.

---

## 30-second quick start

```bash
npx stagepin --demo
```

Starts a local staging preview at `http://127.0.0.1:8080` with a pre-seeded misaligned pricing card, a broken `/api/checkout` (`HTTP 500`), and live Shadow DOM pins. Press **Alt+Click** (or click **Pin Mode**) on any element to drop a comment with captured diagnostics.

To check it from a second terminal (real responses from the v0.1.0 build on Windows 11, Node 24.19; timestamps trimmed, JSON reformatted):

```bash
curl -s http://127.0.0.1:8080/__stagepin/api/pins
```

```json
[
  {
    "id": 1,
    "pagePath": "/",
    "selector": "#pro-card",
    "anchorText": "Pro Plan (Misaligned Card)",
    "author": "Design QA",
    "body": "Pro pricing card sits 18px lower than Starter card due to translateY(18px).",
    "status": "open",
    "diagnostics": {
      "viewportWidth": 1440,
      "viewportHeight": 900,
      "events": [
        { "kind": "network.error", "message": "Internal Server Error", "status": 500, "url": "/api/checkout" }
      ]
    },
    "replies": []
  }
]
```

The demo site and its seeded pin are fixtures. The proxy, overlay injection and pin storage are the real code paths: in the same run the proxied page returned HTTP 200 with the overlay script tag injected, and `POST /api/checkout` returned the deliberate HTTP 500.

## Install

| How | Command |
|---|---|
| Run without installing | `npx stagepin --demo` |
| Install globally | `npm install -g stagepin` |
| Docker | `docker compose up` with the `docker-compose.yml` below |
| From source | `git clone https://github.com/flipcyde101/stagepin && cd stagepin && npm ci && npm run build && node dist/cli.js --help` |

Needs Node 24 or newer. stagepin binds to `127.0.0.1` by default and stores pins in `~/.stagepin/stagepin.db` (change with `--db`). If you expose it beyond your own machine, set `--password`.

---

## Use it on your own site

```bash
# Proxy any local or staging website with zero code changes
npx stagepin --upstream http://localhost:3000 --port 8080

# Add a guest review password / magic link + 1-click GitHub PR comments
GITHUB_TOKEN=<your token> npx stagepin \
  --upstream http://localhost:3000 \
  --password "client-review" \
  --github owner/repo#42
```

### 10-Line Self-Hosted Docker Sidecar (`docker-compose.yml`)

```yaml
services:
  stagepin:
    build: .
    ports:
      - "8080:8080"
    environment:
      STAGEPIN_UPSTREAM: http://host.docker.internal:3000
      STAGEPIN_PASSWORD: ""
      GITHUB_TOKEN: ""
    volumes:
      - stagepin_data:/data
volumes:
  stagepin_data:
```

### 1-Line `<script>` Fallback (Same-Origin Path Routing)

When routing `/__stagepin/` on the same origin behind Caddy, Nginx, or Traefik instead of reverse-proxying HTML:

```html
<script defer src="/__stagepin/overlay.js"></script>
```

---

## How `stagepin` Works

- **Zero CSS leakage:** Renders all pins, badges, and thread drawers inside a Shadow DOM root so host site styles never break the reviewer UI and Stagepin never alters your app's CSS.
- **Decompress + CSP-safe proxy:** Cleanly decompresses `gzip`, `br`, and `deflate` HTML before injecting the deferred overlay script, updates `Content-Security-Policy` with a per-response nonce without stripping your existing rules, and passes non-HTML assets and WebSocket/HMR upgrades through untouched.
- **Automatic bug diagnostics:** Captures CSS selector, anchor text, viewport dimensions, relative coordinates, and the last 20 `console.error` / `window.error` / failed `fetch` (`HTTP >= 400`) events on every pin.
- **Zero-account client reviews:** Pass `--password` to require a password or share a 1-click magic link (`/?stagepin_key=...`) stored in an `HttpOnly` `SameSite=Lax` cookie verified with `crypto.timingSafeEqual`.
- **SQLite WAL + Live SSE:** Uses Node 24's built-in `node:sqlite` (zero native addons) and broadcasts pin creations, replies, and resolves live via Server-Sent Events.

---

## Honest Comparison

| Feature | `stagepin` | Vercel Preview Comments | MarkUp.io / BugHerd / Pastel |
|---|---|---|---|
| **Self-hosted / MIT open source** | **Yes** (single Node 24 package / Docker) | No (Vercel lock-in) | No (proprietary SaaS) |
| **Per-seat pricing** | **Free** | Paid tiers | \$29-\$79+/seat/mo |
| **Zero app code changes (reverse proxy)** | **Yes** | Vercel deployments only | Proxy / extension |
| **Console & failed `fetch` diagnostics** | **Yes** | Partial | Paid tiers |
| **Where commercial tools win** | (Self-hosted simplicity & zero deps) | Deep native Vercel PR preview integration | Managed cloud hosting, video screen recordings, Jira/Linear enterprise sync |

---

## Architecture

```mermaid
flowchart LR
    Browser["Reviewer Browser\n(Shadow DOM Overlay + SSE)"] --> Proxy["stagepin Reverse Proxy\n(Node 24 · CSP Nonce · WS Passthrough)"]
    Proxy --> Upstream["Any Staging / Local Site\n(Next.js · Rails · Static · CMS)"]
    Proxy --> DB["node:sqlite (WAL)\nPins · Threads · Diagnostics"]
    Proxy --> GH["GitHub Issues / PR Comments\n(1-Click Push)"]
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE)
