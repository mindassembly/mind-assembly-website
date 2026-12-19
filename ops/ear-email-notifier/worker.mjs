// Cloudflare Worker: mind-assembly-ear-notifier
// Cron: */2 * * * * (UTC). DB binds to existing enquiries D1; EMAIL is restricted to verified owner inbox.
// NOTIFY_TO: verified inbox; NOTIFY_SINCE: UTC activation timestamp. Use private Cloudflare settings.
// Required additive migration: CREATE TABLE IF NOT EXISTS ear_notification_receipts (request_id TEXT PRIMARY KEY REFERENCES ear_requests(id) ON DELETE CASCADE, notified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
// The receipt is written only after send succeeds. A crash between sending and writing can result in a repeat notice.
// Private scheduled Ear notifier. No fetch endpoint, no visitor details in email or logs.
export default {
  async scheduled(controller, env) {
    const { results } = await env.DB.prepare(
      'SELECT r.id FROM ear_requests r LEFT JOIN ear_notification_receipts n ON n.request_id = r.id WHERE r.created_at >= ? AND n.request_id IS NULL ORDER BY r.created_at, r.id LIMIT 50'
    ).bind(env.NOTIFY_SINCE).all();
    if (!results.length) return;
    const plural = results.length > 1;
    await env.EMAIL.send({
      from: 'reach@mindassembly.in',
      to: env.NOTIFY_TO,
      subject: plural ? 'New Ear requests received' : 'New Ear request received',
      text: plural ? 'New conversation requests are available. Please review them in your private Cloudflare dashboard.' : 'A new conversation request is available. Please review it in your private Cloudflare dashboard.'
    });
    await env.DB.batch(results.map(({id}) => env.DB.prepare(
      'INSERT OR IGNORE INTO ear_notification_receipts (request_id) SELECT id FROM ear_requests WHERE id = ?'
    ).bind(id)));
    console.log(JSON.stringify({ event: 'ear_notification_sent', requestCount: results.length }));
  },
  fetch() { return new Response('Not found', { status: 404 }); }
};
