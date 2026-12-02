create table if not exists public.unanswered_questions (
  id uuid primary key,
  question text not null check (char_length(btrim(question)) between 1 and 3000),
  contributor_name text check (char_length(contributor_name) <= 100),
  reply_email text check (char_length(reply_email) <= 254),
  interest text not null check (interest in ('question', 'blog', 'brief')),
  status text not null default 'new' check (status in ('new', 'in_review', 'followed_up')),
  created_at timestamptz not null default now()
);

alter table public.unanswered_questions enable row level security;
revoke all on public.unanswered_questions from public, anon, authenticated;
grant insert, select on public.unanswered_questions to service_role;
