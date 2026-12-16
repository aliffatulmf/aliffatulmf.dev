import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import worker from "./index.js";
import { initialize, reserve } from "./limits.js";

const verification = {
  success: true,
  action: "contact",
  hostname: "me.aliffatulmf.workers.dev",
};
const entry = {
  "cf-turnstile-response": "sample-token",
  name: "Tester",
  email: "test@example.org",
  message: "Hello",
};
const setup = (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sql = { exec: (query, ...args) => db.prepare(query).all(...args) };
  initialize(sql);
  const limits = {
    reserve: (id, email, ip) => reserve(sql, id, email, ip, Date.now()),
    release: (id) => sql.exec("DELETE FROM sends WHERE id = ?", id),
  };
  const send = t.mock.fn(() => Response.json({ id: "accepted" }));
  const verify = t.mock.fn(() => Response.json(verification));
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return verify(url, options);
    }
    return send(url, options);
  });
  const post = (data = entry, ip = "192.0.2.1", headers = {}) =>
    worker.fetch(
      new Request("https://example.org/api/contact", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "cf-connecting-ip": ip,
          ...headers,
        },
        body: typeof data === "string" ? data : JSON.stringify(data),
      }),
      {
        TURNSTILE_SECRET: "private-verification",
        RESEND_API_KEY: "private-mail",
        CONTACT_TO: "owner@example.org",
      },
      { exports: { ContactLimits: { getByName: () => limits } } }
    );
  const status = async (...args) => {
    const response = await post(...args);
    return response.status;
  };
  return { post, send, status, verify };
};

test("forwards plain text to the owner with the visitor as reply-to", async (t) => {
  const { post, send } = setup(t);
  const result = await post({ ...entry, to: "other@example.org" });
  assert.equal(result.status, 201);
  assert.deepEqual(await result.json(), { received: true });
  const [url, options] = send.mock.calls[0].arguments;
  assert.equal(url, "https://api.resend.com/emails");
  const body = JSON.parse(options.body);
  assert.deepEqual(body.to, ["owner@example.org"]);
  assert.equal(body.reply_to, entry.email);
  assert.match(body.text, /Tester.*Hello/su);
});

test("limits simultaneous sends across IPs and email casing for a rolling day", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1 });
  const { post, send, status } = setup(t);
  const results = await Promise.all([
    post(),
    post(entry, "192.0.2.2"),
    post({ ...entry, email: "Test@example.org" }, "192.0.2.3"),
  ]);
  assert.equal(send.mock.callCount(), 2);
  const blocked = results.find((r) => r.status === 429);
  assert.equal(blocked.headers.get("Retry-After"), "86400");
  t.mock.timers.tick(86_400_000);
  assert.equal(await status(), 201);
});

test("sixth message from one IP is blocked even with a fresh address", async (t) => {
  const { status } = setup(t);
  const statuses = await Promise.all(
    ["a", "a", "b", "b", "c"].map((email) =>
      status({ ...entry, email: `${email}@example.org` })
    )
  );
  assert.deepEqual(statuses, [201, 201, 201, 201, 201]);
  assert.equal(
    await status(entry, undefined, { "x-forwarded-for": "192.0.2.5" }),
    429
  );
  assert.equal(await status(entry, "192.0.2.2"), 201);
});

test("provider rejection is reported and releases capacity", async (t) => {
  const { send, status } = setup(t);
  send.mock.mockImplementationOnce(() => new Response(null, { status: 403 }));
  assert.equal(await status(), 502);
  assert.equal(await status(), 201);
  assert.equal(await status(), 201);
});

test("rejects invalid requests before sending", async (t) => {
  const { send, status } = setup(t);
  assert.equal(await status("{"), 400);
  assert.equal(await status({ ...entry, email: "a@b.com,c@d.com" }), 400);
  assert.equal(await status("a".repeat(16_001)), 413);
  assert.equal(await status(entry, ""), 503);
  assert.equal(
    await status(entry, undefined, { origin: "https://other.example" }),
    403
  );
  assert.equal(send.mock.callCount(), 0);
});

test("rejects missing, oversized, expired, wrong action and foreign hostname tokens before using quota", async (t) => {
  const { verify, status, send } = setup(t);
  assert.equal(
    await status({ ...entry, "cf-turnstile-response": undefined }),
    403
  );
  assert.equal(
    await status({ ...entry, "cf-turnstile-response": "x".repeat(2049) }),
    403
  );
  assert.equal(verify.mock.callCount(), 0);
  verify.mock.mockImplementationOnce(() =>
    Response.json({ ...verification, action: "login" })
  );
  verify.mock.mockImplementationOnce(
    () => Response.json({ ...verification, hostname: "localhost" }),
    1
  );
  verify.mock.mockImplementationOnce(
    () =>
      Response.json({
        success: false,
        "error-codes": ["timeout-or-duplicate"],
      }),
    2
  );
  verify.mock.mockImplementationOnce(() => {
    throw new Error("offline");
  }, 3);
  assert.equal(await status(), 403);
  assert.equal(await status(), 403);
  assert.equal(await status(), 403);
  assert.equal(await status(), 403);
  assert.equal(send.mock.callCount(), 0);
  assert.equal(await status(), 201);
  assert.equal(await status(), 201);
});

test("keeps credentials isolated and never returns provider errors", async (t) => {
  const { verify, send, post } = setup(t);
  send.mock.mockImplementationOnce(() =>
    Response.json({ message: "private-mail" }, { status: 401 })
  );
  const result = await post();
  assert.deepEqual(await result.json(), { received: false });
  const [, check] = verify.mock.calls[0].arguments;
  assert.equal(check.redirect, "manual");
  assert.deepEqual(Object.fromEntries(check.body), {
    secret: "private-verification",
    response: "sample-token",
    remoteip: "192.0.2.1",
  });
  assert.equal(check.headers, undefined);
  const [, mail] = send.mock.calls[0].arguments;
  assert.equal(mail.redirect, "manual");
  assert.equal(mail.headers.Authorization, "Bearer private-mail");
  assert.doesNotMatch(
    mail.body,
    /private-mail|private-verification|sample-token/u
  );
});

test("rejects redirects from either provider without following them", async (t) => {
  const { verify, send, status } = setup(t);
  verify.mock.mockImplementationOnce(() =>
    Response.redirect("https://other.example")
  );
  assert.equal(await status(), 403);
  assert.equal(send.mock.callCount(), 0);
  send.mock.mockImplementationOnce(() =>
    Response.redirect("https://other.example")
  );
  assert.equal(await status(), 502);
  assert.equal(send.mock.callCount(), 1);
});
