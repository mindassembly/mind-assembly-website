import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {onRequest} from '../functions/api/mood/index.js';
import {guestRequest} from '../src/lib/mood-guest.mjs';
import {calendar, comparisons, validateEntry} from '../src/lib/mood.mjs';

const entry = (day, overrides = {}) => ({
  day, mood:0, energy:5, load:10, emotion:'Mixed emotions', hours:null, quality:null,
  factors:[], notes:['','', ''], ...overrides,
});
const origin = 'https://tracker.example';
const rawTokenA = 'a'.repeat(64);
const rawTokenB = 'b'.repeat(64);

function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0002_mood_reflection.sql', import.meta.url), 'utf8'));
  const expires = Math.floor(Date.now() / 1000) + 3600;
  for (const [token, owner] of [[rawTokenA, 'google:A'], [rawTokenB, 'google:B']]) {
    db.prepare('INSERT INTO mood_sessions VALUES (?,?,?)').run(createHash('sha256').update(token).digest('base64url'), owner, expires);
  }
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {bind(...args) {
        return {
          first: () => statement.get(...args),
          run: () => ({meta:statement.run(...args)}),
          batch: () => statement.columns().length ? {results:statement.all(...args)} : statement.run(...args),
        };
      }};
    },
    batch(statements) {
      db.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.batch());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

function client(env, token, caller = origin) {
  return (method, body, suffix = '') => onRequest({
    env,
    request:new Request(origin + '/api/mood' + suffix, {
      method,
      headers:{
        Origin:caller,
        ...(token ? {Cookie:'__Host-ma-mood=' + token} : {}),
        ...(body ? {'Content-Type':'application/json'} : {}),
      },
      body:body ? JSON.stringify(body) : undefined,
    }),
  });
}

test('auth, owner isolation, empty ratings, pause, cadence, and deletion through the handler', async () => {
  const env = {ENQUIRIES_DB:database(), MOOD_ENABLED:'true', MOOD_ORIGIN:origin, MOOD_GOOGLE_CLIENT_ID:'test', MOOD_GOOGLE_CLIENT_SECRET:'test'};
  const a = client(env, rawTokenA);
  const b = client(env, rawTokenB);
  const anonymous = client(env);
  const day = '2026-11-30';
  const example = entry(day, {notes:['Private A','','']});
  assert.equal((await client({...env, MOOD_ENABLED:'false'}, rawTokenA)('GET')).status, 503);
  for (const method of ['GET','POST','PUT','PATCH','DELETE']) assert.equal((await anonymous(method)).status, 401);
  assert.equal((await client(env, rawTokenA, 'https://other.example')('POST', {optIn:true})).status, 403);
  const login = await anonymous('GET', null, '/login');
  assert.equal(login.status, 303);
  const authorize = new URL(login.headers.get('Location'));
  assert.equal(authorize.hostname, 'accounts.google.com');
  assert.equal(authorize.searchParams.get('redirect_uri'), origin + '/api/mood/callback');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
  assert.match(login.headers.get('Set-Cookie'), /Secure; HttpOnly; SameSite=Lax/);
  assert.equal((await anonymous('GET', null, '/callback?state=wrong&code=bad')).headers.get('Location'), '/mood/?signin=failed');
  assert.equal((await a('PUT', example)).status, 409);
  for (const user of [a,b]) assert.equal((await user('POST',{optIn:true})).status, 200);
  assert.equal((await a('PUT',{...example,mood:null})).status, 400);
  assert.equal((await a('PUT',example)).status, 200);
  assert.equal((await a('PUT',example)).status, 409);
  assert.deepEqual((await (await b('GET')).json()).entries, []);
  assert.equal((await b('PUT',{...example, owner:'google:A', edit:true})).status, 409);
  assert.equal((await b('DELETE',null,'?day=' + day)).status, 200);
  assert.equal((await b('PUT',entry(day,{mood:9}))).status, 200);
  const mine = await a('GET');
  assert.match(mine.headers.get('Cache-Control'), /no-store/);
  assert.deepEqual((await mine.json()).entries, [example]);
  assert.equal((await a('PATCH',{paused:true,cadence:'weekly'})).status, 200);
  assert.equal((await a('PUT',entry('2026-12-07'))).status, 409);
  assert.equal((await a('PUT',{...example, mood:6, edit:true})).status, 200);
  assert.equal((await a('PATCH',{paused:false,cadence:'weekly'})).status, 200);
  assert.equal((await a('PUT',entry('2026-12-06'))).status, 409);
  assert.equal((await a('PUT',entry('2026-12-07'))).status, 200);
  assert.equal((await a('DELETE',null,'?day=2026-12-07')).status, 200);
  assert.equal((await a('DELETE',null,'?account=true')).status, 204);
  assert.equal((await a('GET')).status, 401);
  assert.equal((await (await b('GET')).json()).entries[0].mood, 9);
  assert.equal((await b('POST',null,'/logout')).status, 204);
  assert.equal((await b('GET')).status, 401);
});
test('calendar dates cross months and years, with exact inclusive windows', () => {
  assert.deepEqual(calendar(7,'2026-01-03'), [
    '2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03',
  ]);
  const rolling = calendar(30,'2024-03-01');
  assert.equal(rolling.length, 30);
  assert.equal(rolling[0], '2024-02-01');
  assert.ok(rolling.includes('2024-02-29'));
  assert.equal(validateEntry(entry('2026-02-29')), null);
});
test('comparisons need five entries in both groups and skip unreported context', () => {
  const days = calendar(30,'2026-07-01');
  const longer = days.slice(0,5).map(day => entry(day,{hours:7,mood:6,factors:['Academic pressure']}));
  const shorter = days.slice(5,10).map(day => entry(day,{hours:5,mood:4,factors:['Social connection']}));
  const skipped = days.slice(10,20).map(day => entry(day));
  assert.deepEqual(comparisons([...longer,...shorter.slice(0,4),...skipped]), []);
  const result = comparisons([...longer,...shorter,...skipped]);
  assert.equal(result[0].firstMean, '6.0');
  assert.equal(result[0].secondMean, '4.0');
  assert.equal(result[1].secondCount, 5);
});

test('guest check-ins persist in their own browser storage and can be removed', () => {
  function storage() {
    const values = new Map();
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    };
  }
  const browser = storage();
  const run = (method = 'GET', data, query) => guestRequest(browser, method, data, query);
  assert.deepEqual(run().entries, []);
  const day = '2026-11-30';
  assert.throws(() => run('PUT', entry(day, {mood:null})), /required ratings/);
  run('PUT', entry(day, {notes:['Sample guest entry','','']}));
  assert.equal(run().entries[0].notes[0], 'Sample guest entry');
  assert.deepEqual(guestRequest(storage(), 'GET').entries, []);
  run('PUT', entry(day, {edit:true, mood:7}));
  assert.equal(run().entries[0].mood, 7);
  run('PATCH', {paused:true,cadence:'weekly'});
  assert.throws(() => run('PUT', entry('2026-12-07')), /tracking settings/);
  run('PATCH', {paused:false,cadence:'weekly'});
  assert.throws(() => run('PUT', entry('2026-12-06')), /already have an entry/);
  run('PUT', entry('2026-12-07'));
  run('DELETE', null, '?day=' + day);
  assert.equal(run().entries.length, 1);
  run('DELETE', null, '?account=true');
  assert.deepEqual(run(), {entries:[],settings:{paused:false,cadence:'daily'}});
  assert.throws(() => guestRequest({...browser,setItem() { throw new Error('Quota'); }}, 'PUT', entry(day)), /storage is available/);
});
