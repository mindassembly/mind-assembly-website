const formats = new Set(['Voice', 'Live text']);
const unavailable = 'The request form is temporarily unavailable. Please try again later.';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function turnstileKeys(env) {
  if (env.EAR_TURNSTILE_SITE_KEY && env.EAR_TURNSTILE_SECRET_KEY) {
    return { siteKey: env.EAR_TURNSTILE_SITE_KEY, secret: env.EAR_TURNSTILE_SECRET_KEY };
  }
  return { siteKey: env.TURNSTILE_SITE_KEY, secret: env.TURNSTILE_SECRET_KEY };
}

async function readBody(request) {
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let input = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(input + decoder.decode());
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        return null;
      }
      input += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}

function sameOrigin(request) {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

export async function onRequestGet({ env }) {
  const { siteKey, secret } = turnstileKeys(env);
  if (!env.ENQUIRIES_DB || !siteKey || !secret) return json({ error: unavailable }, 503);
  try {
    await env.ENQUIRIES_DB.prepare('SELECT id FROM ear_requests LIMIT 1').first();
    return json({ siteKey });
  } catch {
    return json({ error: unavailable }, 503);
  }
}

export async function onRequestPost({ request, env }) {
  const { siteKey, secret } = turnstileKeys(env);
  if (!env.ENQUIRIES_DB || !siteKey || !secret) return json({ error: unavailable }, 503);
  if (!sameOrigin(request)) return json({ error: 'Submit from the Ear page.' }, 403);
  const data = await readBody(request);
  const field = key => typeof data?.[key] === 'string' ? data[key].trim() : '';
  const name = field('name');
  const email = field('email');
  const format = field('format');
  const token = field('token');
  const id = field('id');
  if (!uuid.test(id) || name.length > 80 || !formats.has(format) ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      data?.adult !== 'on' || data?.scope !== 'on' || data?.contact !== 'on') {
    return json({ error: 'Check your email, format, and consent confirmations.' }, 400);
  }
  if (!token || token.length > 2048) return json({ error: 'Complete the spam check.' }, 400);
  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000)
    });
    if (!check.ok) return json({ error: unavailable }, 503);
    const verification = await check.json();
    if (!verification.success || verification.hostname !== new URL(request.url).hostname || verification.action !== 'ear_request') {
      return json({ error: 'The spam check could not be verified. Please try again.' }, 403);
    }
    const saved = await env.ENQUIRIES_DB.prepare(
      'INSERT INTO ear_requests (id, nickname, reply_email, format, consent_version) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
    ).bind(id, name || null, email, format, 'ear-v1').run();
    if (!saved.success) return json({ error: unavailable }, 503);
    const confirmed = await env.ENQUIRIES_DB.prepare(
      'SELECT id FROM ear_requests WHERE id = ? AND reply_email = ? AND format = ?'
    ).bind(id, email, format).first();
    if (!confirmed || confirmed.id !== id) return json({ error: 'Your request could not be confirmed. Please try again.' }, 503);
    return json({ saved: true, receipt: id }, 201);
  } catch {
    return json({ error: unavailable }, 503);
  }
}
