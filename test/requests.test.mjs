// Unit test for the matchmaking bridge (patch 3). No network: fetch is stubbed.
//   node --test requests.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequestOptions } from "../functions/api/requests.js";

let calls = [];
let nextStatus = 200, nextBody = { ok: true, id: "req_abc123", status: "pending_review" };
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  return { ok: nextStatus < 400, status: nextStatus, json: async () => nextBody };
};

const post = (body) => onRequestPost({ request: { text: async () => (typeof body === "string" ? body : JSON.stringify(body)) } });
const reset = () => { calls = []; nextStatus = 200; nextBody = { ok: true, id: "req_abc123", status: "pending_review" }; };

test("valid submission forwarded to the agent", async () => {
  reset();
  const r = await post({ text: "[university · food · Kadıköy] We can run a small composting study with students.", locale: "en" });
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.ok, true);
  assert.equal(j.id, "req_abc123");
  assert.equal(j.status, "pending_review");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://autonomous.atikova.com/api/requests");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.source, "web:matchmaking");
  assert.equal(sent.locale, "en");
  assert.equal(sent.ref, null);
  assert.match(sent.text, /^\[university · food · Kadıköy\]/);
});

test("empty / too-short text → 400, agent not called", async () => {
  reset();
  for (const body of [{}, { text: "" }, { text: "hi" }, { text:   "           " }]) {
    const r = await post(body);
    assert.equal(r.status, 400);
    assert.equal((await r.json()).ok, false);
  }
  assert.equal(calls.length, 0);
});

test("invalid JSON and oversized body rejected", async () => {
  reset();
  assert.equal((await post("{not json")).status, 400);
  const big = JSON.stringify({ text: "x".repeat(50 * 1024) });
  assert.equal((await post(big)).status, 413);
  assert.equal(calls.length, 0);
});

test("honeypot field → silently ignored, nothing sent", async () => {
  reset();
  const r = await post({ text: "a perfectly valid long message here", website: "http://spam.example" });
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.ignored, true);
  assert.equal(calls.length, 0);
});

test("agent error → 502 with friendly message, no internal leak", async () => {
  reset();
  nextStatus = 500; nextBody = { ok: false, error: "boom", reply_draft: "SECRET" };
  const r = await post({ text: "a perfectly valid long message here" });
  const j = await r.json();
  assert.equal(r.status, 502);
  assert.equal(j.ok, false);
  assert.equal(JSON.stringify(j).includes("SECRET"), false);
});

test("agent down (fetch throws) → 502", async () => {
  reset();
  const real = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("dns"); };
  const r = await post({ text: "a perfectly valid long message here" });
  globalThis.fetch = real;
  assert.equal(r.status, 502);
});

test("reply never carries agent internals (reply_draft / matches)", async () => {
  reset();
  nextBody = { ok: true, id: "req_1", status: "pending_review", reply_draft: "PRIVATE", matches: [{ x: 1 }] };
  const r = await post({ text: "a perfectly valid long message here" });
  const j = await r.json();
  assert.equal("reply_draft" in j, false);
  assert.equal("matches" in j, false);
});

test("OPTIONS answers 204", async () => {
  const r = await onRequestOptions();
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("allow"), "POST, OPTIONS");
});
