// /api/requests — same-origin bridge from matchmaking.atikova.com to the Atikova intake agent.
// The browser only ever talks to its own origin; the Pages Function forwards the free text
// to the agent's queue. Nothing is sent to any counterparty: the agent can only write a
// `pending_review` record, and a human approves before anything leaves the building.
//
//   POST /api/requests   {"text":"[university · food · Kadıköy] ...", "locale":"en", "ref":null}
//
// Safety:
//   - 400 on empty/short text (same contract as the agent: text is required)
//   - 40 KB body cap, 2 000-char text cap
//   - never echoes the agent's internal fields (reply_draft / matches) back to the browser
//   - agent down → 502 with a friendly message; the page shows "try again"
//   - honeypot field `website` is checked client-side; also rejected here if present

const AGENT = 'https://autonomous.atikova.com/api/requests';
const MAX_BODY = 40 * 1024;

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

export async function onRequestPost({ request }) {
  let raw = '';
  try { raw = await request.text(); } catch { return json({ ok: false, error: 'unreadable body' }, 400); }
  if (raw.length > MAX_BODY) return json({ ok: false, error: 'body too large' }, 413);

  let b = {};
  try { b = JSON.parse(raw); } catch { return json({ ok: false, error: 'invalid JSON' }, 400); }
  if (b && typeof b === 'object' && b.website) return json({ ok: true, id: null, ignored: true }); // honeypot

  const text = String(b.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 2000);
  if (text.length < 12) return json({ ok: false, error: 'text is required (at least 12 characters)' }, 400);

  const locale = ['en', 'tr', 'fa'].includes(b.locale) ? b.locale : 'en';
  const payload = { text, source: 'web:matchmaking', locale, ref: null };

  let r;
  try {
    r = await fetch(AGENT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return json({ ok: false, error: 'agent unreachable — please try again' }, 502);
  }

  let j = {};
  try { j = await r.json(); } catch { /* non-JSON from agent */ }
  if (!r.ok || !j.id) {
    return json({ ok: false, error: j.error || 'could not queue the request' }, 502);
  }

  // Pass through only what the page needs to show a reference.
  return json({ ok: true, id: j.id, status: j.status || 'pending_review' });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: { 'allow': 'POST, OPTIONS', 'access-control-allow-methods': 'POST, OPTIONS',
               'access-control-allow-headers': 'content-type' },
  });
}
