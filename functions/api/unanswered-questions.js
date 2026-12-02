const interests = new Set(['question', 'blog', 'brief']);
const unavailable = 'The submission form is temporarily unavailable. You can still use email.';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function ready(env) {
  return env.ENQUIRIES_DB && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY;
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
  if (!ready(env)) return json({ error: unavailable }, 503);
  try {
    await env.ENQUIRIES_DB.prepare('SELECT id FROM unanswered_questions LIMIT 1').first();
    return json({ siteKey: env.TURNSTILE_SITE_KEY });
  } catch {
    return json({ error: unavailable }, 503);
  }
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: unavailable }, 503);
  if (!sameOrigin(request)) return json({ error: 'Submit from the project page.' }, 403);
  const data = await readBody(request);
  const field = key => typeof data?.[key] === 'string' ? data[key].trim() : '';
  const question = field('question');
  const name = field('name');
  const email = field('email');
  const interest = field('interest');
  const token = field('token');
  const id = field('id');
  if (!uuid.test(id) || !question || question.length > 3000 || name.length > 100 || !interests.has(interest) ||
      (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
    return json({ error: 'Check your question and optional contact details, then try again.' }, 400);
  }
  if (!token || token.length > 2048) return json({ error: 'Complete the spam check.' }, 400);
  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(5000)
    });
    if (!check.ok) return json({ error: unavailable }, 503);
    const verification = await check.json();
    if (!verification.success || verification.hostname !== new URL(request.url).hostname || verification.action !== 'unanswered_question') {
      return json({ error: 'The spam check could not be verified. Please try again.' }, 403);
    }
    const saved = await env.ENQUIRIES_DB.prepare(
      'INSERT INTO unanswered_questions (id, question, contributor_name, reply_email, interest) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
    ).bind(id, question, name || null, email || null, interest).run();
    return saved.success ? json({ saved: true }, 201) : json({ error: unavailable }, 503);
  } catch {
    return json({ error: unavailable }, 503);
  }
}
