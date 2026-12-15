import assert from "node:assert/strict";
import { test } from "node:test";

import worker from "./index.js";

const entry = { name: "Tester", email: "test@example.org", message: "Hello" };
const post = (body, inbox, headers = {}) =>
  worker.fetch(
    new Request("https://example.org/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
    }),
    { INBOX: inbox }
  );

test("acknowledges a submission after saving it", async () => {
  const records = new Map();
  const response = await post(JSON.stringify(entry), {
    put: (key, value) => records.set(key, value),
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { received: true });
  assert.equal(records.size, 1);
  const { date, ...saved } = JSON.parse(records.values().next().value);
  assert.ok(Date.parse(date));
  assert.deepEqual(saved, entry);
});

test("rejects invalid submissions before accessing storage", async () => {
  const malformed = await post("{");
  const invalid = await post(JSON.stringify({ ...entry, email: "invalid" }));
  const oversized = await post("a".repeat(16_001));
  const foreign = await post("{}", undefined, {
    origin: "https://other.example",
  });
  assert.equal(malformed.status, 400);
  assert.equal(invalid.status, 400);
  assert.equal(oversized.status, 413);
  assert.equal(foreign.status, 403);
});
test("does not acknowledge failed writes", async () => {
  const response = await post(JSON.stringify(entry), {
    put: () => {
      throw new Error("storage unavailable");
    },
  });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { received: false });
});
