# Changelog

All notable changes to stagepin are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-11-30

### Changed
- README adds the problem statement, recorded demo output and install options.
- Tagline in the CLI help, README and package description now reads "self-hosted click-to-comment review", described as an alternative to Vercel-style preview comments, to avoid implying affiliation.

### Added
- This changelog and a launch post draft (`docs/launch-draft.md`).
- `stagepin --provenance` prints JSON with the exact CLI artifact path, package name and version, Node version and SHA-256 (merged from `work/factory-installed-provenance-20261128`).

## [0.1.0] - 2026-11-21

First public release.

### Added
- Zero-code reverse proxy (`stagepin --upstream <url>`) that injects a Shadow DOM review overlay into proxied HTML.
- Click-to-pin comments anchored to an element, with threads and replies.
- Diagnostics captured with each pin: viewport, console events and failed network requests.
- Persistence in `node:sqlite`.
- Optional guest review password (`--password`) and push of pins to a GitHub issue or PR (`--github owner/repo#pr`, using `GITHUB_TOKEN`).
- `Dockerfile` and `docker-compose.yml` for running as a sidecar, and a `<script>` fallback for same-origin path routing.
- `stagepin --demo`: a built-in staging page with a seeded pin and a deliberately failing endpoint.
- No runtime dependencies.

[Unreleased]: https://github.com/flipcyde101/stagepin/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/flipcyde101/stagepin/releases/tag/v0.1.1
[0.1.0]: https://github.com/flipcyde101/stagepin/releases/tag/v0.1.0
