import { appendFile, mkdir } from "node:fs/promises";

import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

import { parseContact } from "./worker/contact.js";

const handleContact = async (req, res) => {
  const reply = (status) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ received: status === 201 }));
  };

  if (req.method !== "POST") {
    return reply(405);
  }
  if (req.headers["content-type"] !== "application/json") {
    return reply(415);
  }
  if (req.headers["sec-fetch-site"] === "cross-site") {
    return reply(403);
  }

  try {
    let body = "";
    req.setEncoding("utf-8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 16_000) {
        return reply(413);
      }
    }
    const entry = parseContact(JSON.parse(body));
    if (!entry) {
      return reply(400);
    }
    await mkdir(".private", { recursive: true, mode: 0o700 });
    await appendFile(".private/inbox.jsonl", `${JSON.stringify(entry)}\n`, {
      mode: 0o600,
    });
    reply(201);
  } catch (error) {
    reply(error instanceof SyntaxError ? 400 : 500);
  }
};

const registerContact = (server) => {
  server.middlewares.use("/.private", (_req, res) => {
    res.writeHead(404).end();
  });
  server.middlewares.use("/api/contact", (req, res, forwardError) => {
    handleContact(req, res).catch(forwardError);
  });
};

export default defineConfig({
  publicDir: false,
  server: {
    fs: {
      // Keep Vite's default exclusions when adding the local inbox.
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem,key,p12,pfx,cer,der}",
        ".npmrc",
        ".yarnrc.yml",
        "**/.git/**",
        "**/.private/**",
      ],
    },
  },
  plugins: [
    {
      name: "portfolio-contact",
      configureServer: registerContact,
      configurePreviewServer: registerContact,
    },
    cloudflare(),
  ],
});
