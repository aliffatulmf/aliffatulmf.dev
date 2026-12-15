import { parseContact } from "./contact.js";

const reply = (status) =>
  Response.json({ received: status === 201 }, { status });

const submit = async (request, inbox) => {
  if (request.method !== "POST") {
    return reply(405);
  }
  if (request.headers.get("content-type") !== "application/json") {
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
  const entry = parseContact(JSON.parse(body));
  if (!entry) {
    return reply(400);
  }
  await inbox.put(crypto.randomUUID(), JSON.stringify(entry));
  return reply(201);
};

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/api/contact") {
      return new Response("Not found", { status: 404 });
    }
    try {
      return await submit(request, env.INBOX);
    } catch (error) {
      return reply(error instanceof SyntaxError ? 400 : 500);
    }
  },
};
