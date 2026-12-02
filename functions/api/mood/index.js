import { validateEntry, validDay } from '../../../src/lib/mood.mjs';

const scope = '/api/mood';
const sessionCookie = '__Host-ma-mood';
const stateCookie = '__Host-ma-mood-state';
const sessionSeconds = 8 * 3600;
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
const reply = (payload, status = 200) => Response.json(payload, {status, headers});
const cookie = (name, value, age) => `${name}=${value}; Max-Age=${age}; Path=/; Secure; HttpOnly; SameSite=Lax`;
const readCookie = (request, name) => (request.headers.get('Cookie') || '').split(/;\s*/).find(item => item.startsWith(name + '='))?.slice(name.length + 1);
const random = () => [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, '0')).join('');
const hash = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const digest = async value => base64url(await hash(value));
const redirect = (location, ...cookies) => {
  const response = new Response(null, {status: 303, headers: {...headers, Location: location}});
  for (const value of cookies) response.headers.append('Set-Cookie', value);
  return response;
};

async function signIn(request, env, url, db) {
  const callback = env.MOOD_ORIGIN + scope + '/callback';
  if (url.pathname.endsWith('/login')) {
    const state = random();
    const verifier = random();
    const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    google.search = new URLSearchParams({
      client_id: env.MOOD_GOOGLE_CLIENT_ID, redirect_uri: callback, response_type: 'code',
      scope: 'openid', state, code_challenge: await digest(verifier), code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return redirect(google.href, cookie(stateCookie, state + '.' + verifier, 600));
  }
  const fail = () => redirect('/mood/?signin=failed', cookie(stateCookie, '', 0));
  const [state, verifier] = (readCookie(request, stateCookie) || '').split('.');
  const code = url.searchParams.get('code');
  if (!state || !verifier || state !== url.searchParams.get('state') || !code) return fail();
  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({
      code, code_verifier: verifier, client_id: env.MOOD_GOOGLE_CLIENT_ID,
      client_secret: env.MOOD_GOOGLE_CLIENT_SECRET, redirect_uri: callback, grant_type: 'authorization_code',
    }),
  });
  if (!token.ok) return fail();
  const {access_token: accessToken} = await token.json();
  if (typeof accessToken !== 'string' || !accessToken) return fail();
  const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {headers: {Authorization: 'Bearer ' + accessToken}});
  if (!info.ok) return fail();
  const {sub} = await info.json();
  if (typeof sub !== 'string' || !sub || sub.length > 255) return fail();
  const session = random();
  const now = Math.floor(Date.now() / 1000);
  const previous = readCookie(request, sessionCookie);
  const cleanup = previous
    ? db.prepare('DELETE FROM mood_sessions WHERE expires <= ? OR token_hash = ?').bind(now, await digest(previous))
    : db.prepare('DELETE FROM mood_sessions WHERE expires <= ?').bind(now);
  await db.batch([cleanup, db.prepare('INSERT INTO mood_sessions VALUES (?, ?, ?)').bind(await digest(session), 'google:' + sub, now + sessionSeconds)]);
  return redirect('/mood/?account=1', cookie(sessionCookie, session, sessionSeconds), cookie(stateCookie, '', 0));
}

export async function onRequest({request, env}) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  const method = request.method;
  const db = env.ENQUIRIES_DB;
  if (env.MOOD_ENABLED !== 'true' || url.protocol !== 'https:' || url.origin !== env.MOOD_ORIGIN ||
      !db || !env.MOOD_GOOGLE_CLIENT_ID || !env.MOOD_GOOGLE_CLIENT_SECRET) {
    return reply({error: 'Mood & Reflection is currently unavailable.'}, 503);
  }
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) return reply({error: 'Request origin rejected.'}, 403);
  try {
    if (method === 'GET' && ['/login', '/callback'].some(part => path === scope + part)) {
      return await signIn(request, env, new URL(path + url.search, url.origin), db);
    }
    const session = readCookie(request, sessionCookie);
    if (!session || !/^[a-f0-9]{64}$/.test(session)) return reply({error: 'Sign in to continue.'}, 401);
    const tokenHash = await digest(session);
    const auth = await db.prepare('SELECT owner FROM mood_sessions WHERE token_hash = ? AND expires > ?')
      .bind(tokenHash, Math.floor(Date.now() / 1000)).first();
    if (!auth) return reply({error: 'Sign in to continue.'}, 401);
    const {owner} = auth;
    const now = Math.floor(Date.now() / 1000);

    if (path === scope + '/logout' && method === 'POST') {
      await db.prepare('DELETE FROM mood_sessions WHERE token_hash = ?').bind(tokenHash).run();
      return new Response(null, {status: 204, headers: {...headers, 'Set-Cookie': cookie(sessionCookie, '', 0)}});
    }
    if (path !== scope) return reply({error: 'Page unavailable.'}, 404);
    if (method === 'GET') {
      const [accounts, entries] = await db.batch([
        db.prepare('SELECT paused,cadence FROM mood_accounts WHERE owner = ?').bind(owner),
        db.prepare('SELECT payload FROM mood_entries WHERE owner = ? ORDER BY day DESC').bind(owner),
      ]);
      return reply({settings: accounts.results[0] ?? null, entries: entries.results.map(row => JSON.parse(row.payload))});
    }
    if (method === 'DELETE' && url.searchParams.get('account') === 'true') {
      await db.batch([
        db.prepare('DELETE FROM mood_accounts WHERE owner = ? AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)')
          .bind(owner, tokenHash, now),
        db.prepare('DELETE FROM mood_sessions WHERE owner = ? AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)')
          .bind(owner, tokenHash, now),
      ]);
      return new Response(null, {status: 204, headers: {...headers, 'Set-Cookie': cookie(sessionCookie, '', 0)}});
    }
    if (method === 'DELETE' && validDay(url.searchParams.get('day'))) {
      await db.prepare('DELETE FROM mood_entries WHERE owner = ? AND day = ? AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)')
        .bind(owner, url.searchParams.get('day'), tokenHash, now).run();
      return reply({ok: true});
    }
    if (!['POST', 'PUT', 'PATCH'].includes(method)) return reply({error: 'Method unavailable.'}, 405);
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply({error: 'Send JSON.'}, 415);
    const reader = request.body?.getReader();
    if (!reader) return reply({error: 'Missing data.'}, 400);
    let bytes = 0;
    let raw = '';
    const decoder = new TextDecoder();
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 65536) {
        await reader.cancel();
        return reply({error: 'Entry is too long.'}, 413);
      }
      raw += decoder.decode(value, {stream:true});
    }
    let body;
    try { body = JSON.parse(raw + decoder.decode()); } catch { return reply({error: 'Invalid JSON.'}, 400); }
    if (method === 'POST' && body?.optIn === true) {
      await db.prepare('INSERT OR IGNORE INTO mood_accounts(owner) SELECT owner FROM mood_sessions WHERE token_hash = ? AND expires > ?')
        .bind(tokenHash, now).run();
      return reply({ok: true});
    }
    if (method === 'PATCH' && ['daily','weekly'].includes(body?.cadence) && typeof body.paused === 'boolean') {
      await db.prepare('UPDATE mood_accounts SET paused = ?, cadence = ? WHERE owner = ? AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)')
        .bind(Number(body.paused), body.cadence, owner, tokenHash, now).run();
      return reply({ok: true});
    }
    const entry = validateEntry(body);
    if (method !== 'PUT' || !entry) return reply({error: 'Check the required ratings and optional fields.'}, 400);
    const payload = JSON.stringify(entry);
    // Creation honours pause; editing an existing day is permitted while paused.
    const stmt = body.edit === true
      ? db.prepare('UPDATE mood_entries SET payload = ? WHERE owner = ? AND day = ? AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)').bind(payload, owner, entry.day, tokenHash, now)
      : db.prepare(`WITH requested(day,payload,owner) AS (VALUES (?, ?, ?))
          INSERT OR IGNORE INTO mood_entries(owner,day,payload)
          SELECT account.owner, requested.day, requested.payload
          FROM mood_accounts AS account JOIN requested ON requested.owner = account.owner
          WHERE account.paused = 0
            AND EXISTS (SELECT 1 FROM mood_sessions WHERE token_hash = ? AND expires > ?)
            AND (account.cadence = 'daily' OR NOT EXISTS (
              SELECT 1 FROM mood_entries
              WHERE owner = account.owner AND day BETWEEN
                date(requested.day, '-6 days', 'weekday 1') AND date(requested.day, '-6 days', 'weekday 1', '+6 days')
            ))`).bind(entry.day, payload, owner, tokenHash, now);
    const result = await stmt.run();
    return result.meta.changes ? reply({ok: true}) : reply({error: 'This entry could not be saved. Check your history and tracking settings.'}, 409);
  } catch {
    return reply({error: 'Mood & Reflection is currently unavailable.'}, 503);
  }
}
