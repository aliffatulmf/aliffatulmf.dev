import { parseContact } from "./contact.js";
import { verifyContact } from "./turnstile.js";

const reply = (status, headers) =>
  Response.json({ received: status === 201 }, { status, headers });

const digest = async (value) => {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return btoa(String.fromCodePoint(...new Uint8Array(bytes)));
};

const forward = async (entry, token, ip, env, ctx) => {
  if (import.meta.env?.DEV) {
    const valid = await verifyContact(
      token,
      "1x0000000000000000000000000000000AA",
      ip ?? "127.0.0.1"
    );
    if (!valid) {
      return reply(403);
    }
    return Response.json({ preview: true, received: false });
  }
  if (!ip || !env.TURNSTILE_SECRET || !env.RESEND_API_KEY || !env.CONTACT_TO) {
    return reply(503);
  }
  if (!(await verifyContact(token, env.TURNSTILE_SECRET, ip))) {
    return reply(403);
  }
  const limits = ctx.exports.ContactLimits.getByName("portfolio");
  const id = crypto.randomUUID();
  const wait = await limits.reserve(
    id,
    await digest(entry.email.toLowerCase()),
    await digest(ip)
  );
  if (wait) {
    return reply(429, { "Retry-After": String(wait) });
  }
  // Keep the reservation on a timeout. Resend may already have accepted it.
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "manual",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      body: JSON.stringify({
        from: "Portfolio <onboarding@resend.dev>",
        to: [env.CONTACT_TO],
        reply_to: entry.email,
        subject: "New portfolio contact",
        text: `Name: ${entry.name}\nEmail: ${entry.email}\n\n${entry.message}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      await limits.release(id);
      return reply(502);
    }
    const result = await response.json();
    return reply(result?.id ? 201 : 502);
  } catch {
    return reply(502);
  }
};

const submit = async (request, env, ctx) => {
  if (request.method !== "POST") {
    return reply(405);
  }
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return reply(415);
  }
  const { origin } = new URL(request.url);
  const caller = request.headers.get("origin");
  if (
    (caller && caller !== origin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return reply(403);
  }

  let body = "";
  if (request.body) {
    for await (const chunk of request.body.pipeThrough(
      new TextDecoderStream()
    )) {
      body += chunk;
      if (body.length > 16_000) {
        return reply(413);
      }
    }
  }
  const data = JSON.parse(body);
  const entry = parseContact(data);
  if (!entry) {
    return reply(400);
  }
  return await forward(
    entry,
    data["cf-turnstile-response"],
    request.headers.get("cf-connecting-ip"),
    env,
    ctx
  );
};

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== "/api/contact") {
      return new Response("Not found", { status: 404 });
    }
    try {
      return await submit(request, env, ctx);
    } catch (error) {
      return reply(error instanceof SyntaxError ? 400 : 500);
    }
  },
};
