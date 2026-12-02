# Unanswered Questions backend

Use the Cloudflare Pages preview environment and a separate D1 database for testing. Apply migrations/unanswered-questions.sql to that database, then bind it as ENQUIRIES_DB. Configure TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY with a widget that permits the preview hostname. Set UNANSWERED_INBOX_TOKEN as a Pages secret using a unique random value of at least 32 characters, then redeploy the preview. Keep the token outside source control and share it only with authorized inbox reviewers.

Open /unanswered-questions/ and send a clearly labeled staging question. Open /unanswered-questions-inbox/ and use the preview key to confirm the question appears and status changes persist. Verify that the inbox API rejects an unauthenticated request. Use a separate token, widget configuration and database binding for production.
