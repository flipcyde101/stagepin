# Launch post draft (not sent)

Status: DRAFT. Nothing here has been posted. Posting needs the owner's approval.

## Channel 1: Hacker News (Show HN)

**Title:** Show HN: Stagepin - self-hosted click-to-comment review for any staging site

**Body:**

I like the comment-on-the-preview workflow that some hosting platforms offer: a reviewer clicks the thing that looks wrong and leaves a note right there. But it only works if the site is deployed on that platform, and I wanted it for local dev servers, internal staging boxes and client sites hosted anywhere.

stagepin is a small reverse proxy. Point it at any URL (`npx stagepin --upstream http://localhost:3000`) and it serves the same site with a review overlay added. Nothing changes in your app's code. Reviewers Alt+Click an element to pin a comment. Each pin records the element, the viewport, and the recent console errors and failed network requests, so a "this button does nothing" comment arrives with the 500 that caused it.

Pins live in a local SQLite file. You can set a guest password for client reviews and push a pin to a GitHub issue or PR with one click.

The overlay runs in a Shadow DOM so it does not fight with the page's CSS. There are no runtime dependencies beyond Node 24, and there is a Dockerfile if you want it as a sidecar.

`npx stagepin --demo` starts a sample page with a seeded pin.

Limits: it rewrites HTML responses, so apps with a strict Content-Security-Policy or unusual streaming may need the script-tag fallback; and it is a review tool for trusted reviewers, not something to put on the open internet without the password and a TLS proxy in front.

Repo: https://github.com/flipcyde101/stagepin (MIT)

## Channel 2: r/webdev or r/selfhosted (short form)

**Title:** I built a self-hosted way to leave pinned comments on any staging site

First three paragraphs plus the repo link. r/selfhosted readers will want the Docker compose snippet in the first comment.

## Channel 3: LinkedIn (portfolio angle)

Review feedback is most useful when it is attached to the exact element and the exact error. stagepin adds click-to-comment review to any site through a reverse proxy, keeps the data on your own machine, and can send each pin to GitHub. Open source, MIT: https://github.com/flipcyde101/stagepin

## Before posting

- Merge the release-polish PR so the README matches the post.
- Verify the limits paragraph before posting: behavior under a strict Content-Security-Policy was not tested when this draft was written.
- Check the wording about other vendors' preview comments: describe stagepin as an alternative and avoid implying any affiliation.
- Be available for a few hours after posting to answer comments.
