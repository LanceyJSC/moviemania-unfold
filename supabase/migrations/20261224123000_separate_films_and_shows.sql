-- TMDB numbers films and shows separately, so the same number can be both. Store the type everywhere.
alter table public.ratings add column media_type text not null default 'movie';
update public.ratings r set media_type = 'tv'
  from public.user_ratings u
  where u.user_id = r.user_id and u.movie_id = r.movie_id and u.media_type = 'tv';

-- Changing an existing rating used to update only user_ratings, so bring the other copy into line
update public.ratings r set rating = u.rating
  from public.user_ratings u
  where u.user_id = r.user_id and u.movie_id = r.movie_id and u.rating is not null and u.rating <> r.rating;

update public.user_ratings set media_type = 'movie' where media_type is null;
update public.watchlist set media_type = 'movie' where media_type is null;
update public.enhanced_watchlist_items set media_type = 'movie' where media_type is null;
alter table public.user_ratings alter column media_type set not null;
alter table public.watchlist alter column media_type set not null;
alter table public.enhanced_watchlist_items alter column media_type set default 'movie', alter column media_type set not null;

do $$
declare c record;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
    where contype = 'u' and conrelid in ('public.ratings'::regclass, 'public.user_ratings'::regclass, 'public.watchlist'::regclass)
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;
alter table public.ratings add constraint ratings_user_title_key unique (user_id, movie_id, media_type);
alter table public.user_ratings add constraint user_ratings_user_title_key unique (user_id, movie_id, media_type);
alter table public.watchlist add constraint watchlist_user_title_list_key unique (user_id, movie_id, media_type, list_type);

-- Lets a signed-in member delete their own account and everything attached to it, all or nothing.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  delete from public.activity_likes where user_id = me or activity_id in (select id from public.activity_feed where user_id = me);
  delete from public.activity_comments where user_id = me or activity_id in (select id from public.activity_feed where user_id = me);
  delete from public.activity_feed where user_id = me;
  delete from public.review_likes where user_id = me;
  delete from public.review_comments where user_id = me;
  delete from public.list_likes where user_id = me;
  delete from public.user_lists where user_id = me;
  delete from public.smart_lists where user_id = me;
  delete from public.media_tags where user_id = me;
  delete from public.user_tags where user_id = me;
  delete from public.movie_diary where user_id = me;
  delete from public.tv_diary where user_id = me;
  delete from public.user_follows where follower_id = me or following_id = me;
  delete from public.notifications where me::text in (data->>'follower_id', data->>'liker_id', data->>'commenter_id');
  -- Profile, ratings, reviews, watchlists, preferences and the rest go with the login itself
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
