# Unanswered Questions with Supabase

Use a Supabase project for preview. Apply the SQL migration in supabase/migrations through the SQL Editor or the CLI. The table denies public and authenticated Data API access. Project administrators can review rows and edit status in the Supabase Table Editor.

Deploy the unanswered-questions Edge Function. Keep JWT verification disabled for this one public function so that contributors can submit without an account. Set QUESTION_ALLOWED_ORIGINS to https://unanswered-questions-preview.mind-assembly-website.pages.dev, and set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY in Supabase Edge Function Secrets. The Turnstile widget must allow the preview hostname. Supabase supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the function. Never put the service role key or the Turnstile secret in the frontend.

Set submissionEndpoint in public/unanswered-questions-config.json to https://<project-ref>.supabase.co/functions/v1/unanswered-questions. This URL is public. Deploy the preview branch, submit a test question, and confirm it appears in the Table Editor. Check that anonymous Data API requests cannot list submissions and that the Table Editor can change status to in_review. Google Forms and Gmail are available while preview configuration is pending.
