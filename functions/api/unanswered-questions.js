const interests = new Set(['question', 'blog', 'brief']);
const statuses = new Set(['new', 'in_review', 'followed_up']);
const unavailable = 'The submission form is temporarily unavailable. You can still use Google Forms or email.';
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

async function authorized(request, env) {
  const expected = env.UNANSWERED_INBOX_TOKEN;
  const presented = request.headers.get('Authorization')?.match(/^Bearer (\S{32,256})$/)?.[1];
  if (!expected || expected.length < 32 || !presented) return false;
  const encode = new TextEncoder();
  const [left, right] = await Promise.all([presented, expected].map(value =>
    crypto.subtle.digest('SHA-256', encode.encode(value))
  ));
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let difference = 0;
  for (let index = 0; index < a.length; index++) difference |= a[index] ^ b[index];
  return difference === 0;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.get('view') !== 'inbox') {
    if (!ready(env)) return json({ error: unavailable }, 503);
    try {
      await env.ENQUIRIES_DB.prepare('SELECT id FROM unanswered_questions LIMIT 1').first();
      return json({ siteKey: env.TURNSTILE_SITE_KEY });
    } catch {
      return json({ error: unavailable }, 503);
    }
  }

  if (!env.ENQUIRIES_DB || !env.UNANSWERED_INBOX_TOKEN) return json({ error: 'The inbox is not configured.' }, 503);
  if (!(await authorized(request, env))) return json({ error: 'Enter a valid team access key.' }, 401);
  const page = Number(url.searchParams.get('page') ?? '0');
  if (!Number.isSafeInteger(page) || page < 0 || page > 10000) return json({ error: 'Invalid inbox page.' }, 400);
  try {
    const { results } = await env.ENQUIRIES_DB.prepare(
      'SELECT id, question, contributor_name, reply_email, interest, status, created_at FROM unanswered_questions ORDER BY created_at DESC, id DESC LIMIT 31 OFFSET ?'
    ).bind(page * 30).all();
    return json({ entries: results.slice(0, 30), hasMore: results.length > 30 });
  } catch {
    return json({ error: 'The inbox could not be loaded.' }, 503);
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

export async function onRequestPatch({ request, env }) {
  if (!env.ENQUIRIES_DB || !env.UNANSWERED_INBOX_TOKEN) return json({ error: 'The inbox is not configured.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Update from the inbox page.' }, 403);
  if (!(await authorized(request, env))) return json({ error: 'Enter a valid team access key.' }, 401);
  const data = await readBody(request);
  if (typeof data?.id !== 'string' || !uuid.test(data.id) || !statuses.has(data.status)) {
    return json({ error: 'Invalid submission or status.' }, 400);
  }
  try {
    const result = await env.ENQUIRIES_DB.prepare('UPDATE unanswered_questions SET status = ? WHERE id = ?')
      .bind(data.status, data.id).run();
    if (!result.success) return json({ error: 'Status could not be saved.' }, 503);
    return result.meta.changes ? json({ saved: true }) : json({ error: 'Submission not found.' }, 404);
  } catch {
    return json({ error: 'Status could not be saved.' }, 503);
  }
}
