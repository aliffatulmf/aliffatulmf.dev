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

CI runs on every branch push, pull request update and merge queue check. A push with multiple commits checks the tip once. Run `npm run verify` locally to run Ultracite, the Worker tests, the Vite build and a Wrangler deployment dry run. CI uses Node.js 26 LTS and `npm ci`.

After a successful CI push run on `main`, a read-only job checks that the tested SHA matches a pull request merged into `main` in this repository. Only a match starts the production job. Direct pushes, tags and unmerged closures cannot deploy. The deployment job checks out the merged commit, repeats verification and checks that the commit is still the tip of `main` before publishing. Production jobs run one at a time.

### First deployment

1. Put both workflows on the default branch. An initial push to `main` only runs CI.
2. In GitHub Settings → Environments, create `production`, restrict deployments to `main` and add the environment secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Scope the API token to the target account with Workers Scripts Edit and Workers KV Storage Edit permissions.
3. Confirm the Worker name `me` in `wrangler.json` and its URL `https://me.aliffatulmf.workers.dev`. Configure a workers.dev subdomain in Cloudflare if the account has none. Leave separate automatic Git deployments disabled to keep GitHub Actions as the only publisher.
4. Merge a PR into `main`. Check the Deploy Cloudflare Worker run for the URL. A custom domain can be attached separately in Cloudflare.

Wrangler serves `dist/` as static assets. The Worker validates POST requests to `/api/contact` and stores messages in the private `INBOX` KV binding. The configured namespace ID preserves the existing inbox across deployments. Review submissions in Cloudflare KV. Records include names, email addresses and messages and remain until deleted. No email notifications are sent.
