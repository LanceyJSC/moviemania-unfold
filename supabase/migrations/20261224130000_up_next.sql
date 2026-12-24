-- Shows a member has chosen to hide from Up Next
create table public.up_next_hidden (
  user_id uuid not null references auth.users(id) on delete cascade,
  tv_id integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tv_id)
);
alter table public.up_next_hidden enable row level security;
create policy "Members manage their own hidden shows" on public.up_next_hidden
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.up_next_hidden from anon, authenticated;
grant select, insert, update, delete on public.up_next_hidden to authenticated;
grant all on public.up_next_hidden to service_role;

-- Never send the same reminder twice
create unique index notifications_user_key on public.notifications (user_id, (data->>'key')) where data ? 'key';

-- Look for new episodes and watchlist film releases every morning
select cron.schedule('new-episodes', '0 8 * * *', $$
  select net.http_post(
    url := 'https://bkshwokzfkoueeglrsda.supabase.co/functions/v1/new-episodes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'news_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000)
$$);
