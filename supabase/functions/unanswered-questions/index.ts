const allowedOrigins = new Set(
  (Deno.env.get('QUESTION_ALLOWED_ORIGINS') ?? '').split(',').map(value => value.trim()).filter(Boolean),
);
const interests = new Set(['question', 'blog', 'brief']);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const unavailable = 'The form is temporarily unavailable. You can still use Google Forms or email.';

async function readBody(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let input = '';
  let size = 0;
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
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const json = (body: object, status = 200) => Response.json(body, { headers, status });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const siteKey = Deno.env.get('TURNSTILE_SITE_KEY');
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!siteKey || !secret || !url || !serviceKey) return json({ error: unavailable }, 503);
  const table = url + '/rest/v1/unanswered_questions';
  const auth = { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey };

  if (request.method === 'GET') {
    try {
      const health = await fetch(table + '?select=id&limit=1', {
        method: 'HEAD', headers: auth, signal: AbortSignal.timeout(4000),
      });
      return health.ok ? json({ siteKey }) : json({ error: unavailable }, 503);
    } catch {
      return json({ error: unavailable }, 503);
    }
  }

  let data;
  try {
    data = await readBody(request);
  } catch {
    return json({ error: 'Invalid submission.' }, 400);
  }
  const field = (key: string) => typeof data?.[key] === 'string' ? data[key].trim() : '';
  const id = field('id');
  const question = field('question');
  const name = field('name');
  const email = field('email');
  const interest = field('interest');
  const token = field('token');
  if (!uuid.test(id) || !question || question.length > 3000 || name.length > 100 ||
      !interests.has(interest) || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
    return json({ error: 'Check your question and optional contact details, then try again.' }, 400);
  }
  if (!token || token.length > 2048) return json({ error: 'Complete the spam check.' }, 400);

  try {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!verification.ok) return json({ error: unavailable }, 503);
    const result = await verification.json();
    if (!result.success || result.hostname !== new URL(origin).hostname || result.action !== 'unanswered_question') {
      return json({ error: 'The spam check could not be verified. Please try again.' }, 403);
    }
    const save = await fetch(table + '?on_conflict=id', {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ id, question, contributor_name: name || null, reply_email: email || null, interest }),
      signal: AbortSignal.timeout(5000),
    });
    return save.ok ? json({ saved: true }, 201) : json({ error: unavailable }, 503);
  } catch {
    return json({ error: unavailable }, 503);
  }
});
