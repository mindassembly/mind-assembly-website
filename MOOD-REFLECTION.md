# Mood & Reflection deployment and security review

The feature lives at `/mood/` on the existing Astro site. The checked-out `explore-astro` branch had no accounts, profiles, identity provider or dashboard. Its Cloudflare Pages enquiry function already used an `ENQUIRIES_DB` binding. Mood & Reflection uses the same binding with separately named tables and adds Google OpenID Connect as the first sign-in method. Google supplies a stable account identifier. Signing in creates an expiring session. Selecting “Start my tracker” creates the tracker. No guest data is migrated.

## Schema and access

`migrations/0002_mood_reflection.sql` creates three tables.

| Table | Data |
| --- | --- |
| `mood_accounts` | Google subject with a provider prefix, pause state, daily or weekly cadence |
| `mood_sessions` | SHA-256 hash of a random session token, owner and expiration |
| `mood_entries` | Owner, local calendar day, JSON payload containing ratings and optional context and reflections |

D1 runs SQLite, so it has no Supabase RLS policies. The Worker is the access-control boundary and never sends the D1 binding to a browser. The API looks up the owner in a server-side session and uses that owner in parameterised SELECT, INSERT, UPDATE and DELETE operations. A composite key ensures one entry per owner and day. A database foreign key cascades on tracker deletion. The same transaction revokes all of that owner's tracker sessions. The account-level action deletes the Mind Assembly tracker and its active entries. The person's Google account remains under their control.

The Pages handler requires a configured HTTPS origin and exact Origin matches for writes. Login uses a fixed callback URL, random state and PKCE. The server exchanges the authorization code directly with Google and retrieves the subject from Google's UserInfo endpoint. Cookies are Secure, HttpOnly, host-only and SameSite=Lax. Private API responses use no-store. The static page applies no-store, CSP, no-referrer and noindex headers. Personal values render through text nodes or form properties. The API sends no data to other site routes or third parties. Do not add analytics, session replay, request body logging or third-party scripts to these routes. XSS anywhere else on the same origin could still act as a signed-in user. Review every same-origin application before going live.

Browser-side AES-GCM encryption via Web Crypto is technically feasible, but would need a separate passphrase or a cross-device key and recovery design. A browser-only key would prevent cross-device decryption, and losing the only key would permanently lose access. This branch leaves free text readable to authorised administrators and discloses that in the tracker. D1 Time Travel may retain prior versions for 7 days on Free or 30 days on Paid. Confirm the actual plan, administrator access, operational log settings, external backups, and deletion handling after any restore before accepting personal data.

## Launch checklist

1. Keep automatic previews disabled for this branch if they share production data. For secure staging, create or select a sandbox D1 database, bind it as `ENQUIRIES_DB` on the protected preview environment, and apply only the intended migrations. Use two dedicated test users and synthetic entries. Never configure staging against the production database.
2. Create a Google OAuth web client for the staging origin. Register exactly `https://<staging-host>/api/mood/callback`. Configure `MOOD_ORIGIN` as that HTTPS origin with no trailing slash. Set `MOOD_GOOGLE_CLIENT_ID` and the encrypted `MOOD_GOOGLE_CLIENT_SECRET` as server-side Pages settings. Set `MOOD_ENABLED=true` for that environment only after the database is ready. Optional build-time `PUBLIC_MOOD_LINK=true` adds the tracker to Astro navigation and the main privacy page.
3. Run `npm ci`, `npm run build`, and `node --test tests/mood.test.mjs` with Node 24. In staging, confirm provider sign-in and callback routing, the actual D1 binding and foreign key behavior, secure cookies, server response headers, exact-origin writes, and isolation with two independent browser profiles as well as unauthenticated requests. Check access to each person's entry through list, create, edit, delete and export. Confirm all sessions end after tracker deletion. Spot-check Safari and a screen reader.
4. After approval, apply the additive migration to the existing production D1 binding, configure a production OAuth client and callback, and enable the server runtime flag. Set the optional navigation flag when ready to make the tracker discoverable. Disable the runtime flag to stop access without deleting existing records.

## Verified locally

The live handler was exercised against an in-memory SQLite database with two distinct seeded sessions. Tests cover unauthenticated access, origin rejection, OAuth state rejection and fixed redirect construction, opt-in, owner-scoped reads and writes, untouched ratings, pause and resume, weekly boundaries, per-entry deletion, tracker deletion, and session revocation. Date windows and five-per-group comparison thresholds are covered independently. Chromium used synthetic API responses for interaction and responsive checks. These checks do not establish that Google login, deployed Cloudflare routing, or the production D1 configuration works end to end.

## Reference documentation

- [Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/)
- [Cloudflare D1 recovery](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Google web server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Tele MANAS](https://telemanas.mohfw.gov.in/)
- [India Emergency Response Support System](https://www.mha.gov.in/emergency-response-support-system-erss)
