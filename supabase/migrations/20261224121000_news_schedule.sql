-- Fetch news twice a day. The secret is generated inside the database and never leaves it in plain sight.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'news_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'news_cron_secret');
  end if;
end $$;

create or replace function public.check_cron_secret(_secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'news_cron_secret' and decrypted_secret = _secret)
$$;
revoke all on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

select cron.schedule(job.name, job.schedule, $$
  select net.http_post(
    url := 'https://bkshwokzfkoueeglrsda.supabase.co/functions/v1/fetch-news',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'news_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000)
$$) from (values ('fetch-news-morning', '0 5 * * *'), ('fetch-news-afternoon', '0 16 * * *')) as job(name, schedule);
