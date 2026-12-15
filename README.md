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

The contact form stores submissions in `.private/inbox.jsonl` when running the Vite development or preview server. Static hosting alone does not provide this endpoint.

## GitHub Actions

CI runs on every branch push, pull request update and merge queue check. Run `npm run verify` locally to run Ultracite and the Worker tests, then build and validate the deployment with the Cloudflare CLI (`cf`). CI uses Node.js 26 and `npm ci`.

The **Deploy Cloudflare Worker** workflow runs independently of CI on pushes to `main`, including direct pushes and merges. It builds once and publishes with `cf deploy --prebuilt`. Deployments run one at a time, and a build is skipped if its commit has been superseded on `main`.

The workflow uses `CLOUDFLARE_ACCOUNT_ID` from the `production` environment and `CLOUDFLARE_API_TOKEN` from the repository to publish `me` at `https://me.aliffatulmf.workers.dev`. The deployment URL and status are available in the deploy workflow run.

Cloudflare serves the Vite client build as static assets. The Worker validates POST requests to `/api/contact` and stores messages in the private `INBOX` KV binding. The configured namespace ID preserves the existing inbox across deployments. Review submissions in Cloudflare KV. Records include names, email addresses and messages and remain until deleted. No email notifications are sent.
