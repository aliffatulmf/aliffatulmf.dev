# aliffatulmf.dev

Personal portfolio website built with React and Vite.

## Getting started

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

## Commands

```bash
npm run build   # Build for production
npm run preview # Preview the build locally
npm run check  # Run Ultracite checks
npm run fix    # Apply formatting and lint fixes
```

The Cloudflare Vite plugin runs the contact Worker locally. With `npm run dev`, Cloudflare test keys validate the form without sending email or consuming production quotas. Use `npm test` for offline testing with mocked delivery.

## GitHub Actions

CI runs on every branch push, pull request update and merge queue check. Run `npm run verify` locally to run Ultracite and the Worker tests, then build and validate the deployment with the Cloudflare CLI (`cf`). CI uses Node.js 26 and `npm ci`.

On pushes to `main`, CI calls **Deploy Cloudflare Worker** only after the check job succeeds for that commit. Pull requests and merge queue runs only run checks. The production job rebuilds, dry-runs the exact deployment bundle, and checks that the commit is still current before publishing. Deployments run one at a time. After a successful deployment, the tagging job creates the package version tag if it does not already exist.

The workflow uses `CLOUDFLARE_ACCOUNT_ID` from the `production` environment and `CLOUDFLARE_API_TOKEN` from the repository to publish `me` at `https://me.aliffatulmf.workers.dev`. The deployment URL and status are available in the deploy workflow run.

## Contact delivery

The Worker forwards valid submissions to the fixed `CONTACT_TO` address using the `RESEND_API_KEY` Worker secret. Both secrets live in Cloudflare. The test sender `onboarding@resend.dev` requires the recipient to be the Resend account owner. Replies go to the submitted email address. A 201 response means Resend accepted the message. The legacy KV inbox is preserved for historical records only.

One SQLite Durable Object reserves both quotas before sending. Each rolling 24-hour period allows two sends per case-insensitive address across networks and five per Cloudflare client IP across addresses. Only hashed identifiers, reservation IDs and expiry times are stored. An alarm removes expired reservations. Blocked requests return 429 with Retry-After. Explicit provider rejections release the reservation. Ambiguous timeouts count toward the limits to prevent exceeding the cap.

Turnstile uses Non-Interactive mode with interaction-only appearance. The public site key is scoped to `me.aliffatulmf.workers.dev`. Keep `TURNSTILE_SECRET` in Cloudflare Worker secrets. The Worker checks the hostname and contact action before reserving either quota. Local tests mock Siteverify. Localhost cannot submit to production.
