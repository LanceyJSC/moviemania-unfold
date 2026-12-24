-- SceneBurn database structure, taken from the live database when it moved off Lovable (Dec 2026).


create type public.app_role as enum ('admin', 'moderator', 'member');

create type public.subscription_tier as enum ('free', 'pro');

create table public.ratings (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  rating integer not null,
  created_at timestamp with time zone default now() not null
);

create table public.profiles (
  id uuid not null,
  username text,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  follower_count integer default 0,
  following_count integer default 0,
  bio text,
  theme_color text default 'default'::text,
  featured_badges text[] default '{}'::text[],
  profile_effects text default 'none'::text
);

create table public.notifications (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  type text not null,
  title text not null,
  message text,
  data jsonb,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

create table public.activity_likes (
  id uuid default gen_random_uuid() not null,
  activity_id uuid not null,
  user_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table public.user_reviews (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  rating integer,
  review_text text,
  is_spoiler boolean default false,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  media_type text default 'movie'::text,
  season_number integer,
  episode_number integer
);

create table public.user_stats (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movies_watched integer default 0,
  total_watch_time integer default 0,
  reviews_written integer default 0,
  average_rating double precision,
  favorite_genres text[],
  activity_streak integer default 0,
  level integer default 1,
  experience_points integer default 0,
  updated_at timestamp with time zone default now() not null,
  total_movies_watched integer default 0,
  total_hours_watched integer default 0,
  total_ratings integer default 0,
  watching_streak integer default 0,
  last_activity_date timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  total_tv_shows_watched integer default 0,
  total_tv_hours_watched integer default 0
);

create table public.watchlist_collections (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  description text,
  is_public boolean default false,
  color text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.user_preferences (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  preferred_genres text[],
  preferred_actors text[],
  preferred_directors text[],
  location_latitude double precision,
  location_longitude double precision,
  location_city text,
  location_country text,
  notifications_enabled boolean default true,
  email_notifications boolean default true,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.user_locations (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamp with time zone default now() not null
);

create table public.user_roles (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  role public.app_role not null
);

create table public.activity_comments (
  id uuid default gen_random_uuid() not null,
  activity_id uuid not null,
  user_id uuid not null,
  content text not null,
  created_at timestamp with time zone default now() not null
);

create table public.user_subscriptions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  tier public.subscription_tier default 'free'::public.subscription_tier not null,
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_price_id text,
  status text default 'active'::text not null,
  current_period_start timestamp with time zone,
  current_period_end timestamp with time zone,
  cancel_at_period_end boolean default false,
  canceled_at timestamp with time zone,
  grace_period_end timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.user_follows (
  id uuid default gen_random_uuid() not null,
  follower_id uuid not null,
  following_id uuid not null,
  created_at timestamp with time zone default now()
);

create table public.watchlist (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  list_type text default 'watchlist'::text not null,
  created_at timestamp with time zone default now() not null,
  media_type text default 'movie'::text,
  is_public boolean default false
);

create table public.review_comments (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  review_id uuid,
  content text not null,
  created_at timestamp with time zone default now()
);

create table public.user_lists (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  description text,
  is_public boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  tags text[] default '{}'::text[]
);

create table public.review_likes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  review_id uuid,
  created_at timestamp with time zone default now()
);

create table public.smart_lists (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  description text,
  criteria jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table public.cinemas (
  id uuid default gen_random_uuid() not null,
  name text not null,
  address text,
  city text,
  country text,
  latitude double precision,
  longitude double precision,
  website text,
  phone text,
  chain text,
  created_at timestamp with time zone default now() not null
);

create table public.cinema_showtimes (
  id uuid default gen_random_uuid() not null,
  cinema_id uuid not null,
  movie_title text not null,
  showtime timestamp with time zone not null,
  booking_url text,
  ticket_price text,
  scraped_at timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null,
  movie_id integer
);

create table public.filter_presets (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  filters jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.user_tags (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  name text not null,
  color text default '#ef4444'::text,
  created_at timestamp with time zone default now()
);

create table public.media_tags (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  tag_id uuid not null,
  movie_id integer not null,
  media_type text default 'movie'::text,
  created_at timestamp with time zone default now()
);

create table public.enhanced_watchlist_items (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  collection_id uuid,
  priority text default 'medium'::text,
  notes text,
  mood_tags text[],
  progress_percent integer default 0,
  watched_at timestamp with time zone,
  added_at timestamp with time zone default now() not null,
  media_type text default 'movie'::text
);

create table public.list_items (
  id uuid default gen_random_uuid() not null,
  list_id uuid,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  "position" integer default 0,
  notes text,
  added_at timestamp with time zone default now()
);

create table public.list_likes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  list_id uuid,
  created_at timestamp with time zone default now()
);

create table public.activity_feed (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  activity_type text not null,
  target_type text,
  target_id text,
  movie_id integer,
  movie_title text,
  movie_poster text,
  metadata jsonb,
  created_at timestamp with time zone default now()
);

create table public.news_articles (
  id uuid default gen_random_uuid() not null,
  slug text not null,
  title text not null,
  excerpt text,
  content text,
  source_url text,
  source_name text,
  featured_image text,
  status text default 'draft'::text not null,
  published_at timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.movie_diary (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  watched_date date default CURRENT_DATE not null,
  notes text,
  rating integer,
  created_at timestamp with time zone default now() not null,
  is_public boolean default false,
  runtime integer
);

create table public.tv_diary (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  tv_id integer not null,
  tv_title text not null,
  tv_poster text,
  season_number integer,
  episode_number integer,
  watched_date date default CURRENT_DATE not null,
  notes text,
  rating integer,
  created_at timestamp with time zone default now() not null,
  runtime integer,
  is_public boolean default false
);

create table public.blog_posts (
  id uuid default gen_random_uuid() not null,
  slug text not null,
  title text not null,
  excerpt text,
  content text,
  featured_image text,
  author_id uuid,
  status text default 'draft'::text not null,
  published_at timestamp with time zone,
  seo_title text,
  seo_description text,
  seo_keywords text[],
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.user_ratings (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  movie_id integer not null,
  movie_title text not null,
  movie_poster text,
  rating integer,
  created_at timestamp with time zone default now() not null,
  media_type text default 'movie'::text,
  is_public boolean default false
);

alter table public.profiles add constraint "profiles_pkey" PRIMARY KEY (id);

alter table public.user_roles add constraint "user_roles_pkey" PRIMARY KEY (id);

alter table public.cinemas add constraint "cinemas_pkey" PRIMARY KEY (id);

alter table public.cinema_showtimes add constraint "cinema_showtimes_pkey" PRIMARY KEY (id);

alter table public.enhanced_watchlist_items add constraint "enhanced_watchlist_items_pkey" PRIMARY KEY (id);

alter table public.watchlist_collections add constraint "watchlist_collections_pkey" PRIMARY KEY (id);

alter table public.user_ratings add constraint "user_ratings_pkey" PRIMARY KEY (id);

alter table public.user_stats add constraint "user_stats_pkey" PRIMARY KEY (id);

alter table public.user_preferences add constraint "user_preferences_pkey" PRIMARY KEY (id);

alter table public.user_locations add constraint "user_locations_pkey" PRIMARY KEY (id);

alter table public.notifications add constraint "notifications_pkey" PRIMARY KEY (id);

alter table public.user_reviews add constraint "user_reviews_pkey" PRIMARY KEY (id);

alter table public.watchlist add constraint "watchlist_pkey" PRIMARY KEY (id);

alter table public.user_subscriptions add constraint "user_subscriptions_pkey" PRIMARY KEY (id);

alter table public.ratings add constraint "ratings_pkey" PRIMARY KEY (id);

alter table public.movie_diary add constraint "movie_diary_pkey" PRIMARY KEY (id);

alter table public.tv_diary add constraint "tv_diary_pkey" PRIMARY KEY (id);

alter table public.user_follows add constraint "user_follows_pkey" PRIMARY KEY (id);

alter table public.review_likes add constraint "review_likes_pkey" PRIMARY KEY (id);

alter table public.review_comments add constraint "review_comments_pkey" PRIMARY KEY (id);

alter table public.user_lists add constraint "user_lists_pkey" PRIMARY KEY (id);

alter table public.list_items add constraint "list_items_pkey" PRIMARY KEY (id);

alter table public.list_likes add constraint "list_likes_pkey" PRIMARY KEY (id);

alter table public.activity_feed add constraint "activity_feed_pkey" PRIMARY KEY (id);

alter table public.filter_presets add constraint "filter_presets_pkey" PRIMARY KEY (id);

alter table public.smart_lists add constraint "smart_lists_pkey" PRIMARY KEY (id);

alter table public.user_tags add constraint "user_tags_pkey" PRIMARY KEY (id);

alter table public.media_tags add constraint "media_tags_pkey" PRIMARY KEY (id);

alter table public.blog_posts add constraint "blog_posts_pkey" PRIMARY KEY (id);

alter table public.news_articles add constraint "news_articles_pkey" PRIMARY KEY (id);

alter table public.activity_likes add constraint "activity_likes_pkey" PRIMARY KEY (id);

alter table public.activity_comments add constraint "activity_comments_pkey" PRIMARY KEY (id);

alter table public.profiles add constraint "profiles_username_key" UNIQUE (username);

alter table public.user_roles add constraint "user_roles_user_id_role_key" UNIQUE (user_id, role);

alter table public.user_ratings add constraint "user_ratings_user_id_movie_id_key" UNIQUE (user_id, movie_id);

alter table public.user_stats add constraint "user_stats_user_id_key" UNIQUE (user_id);

alter table public.user_preferences add constraint "user_preferences_user_id_key" UNIQUE (user_id);

alter table public.watchlist add constraint "watchlist_user_id_movie_id_list_type_key" UNIQUE (user_id, movie_id, list_type);

alter table public.user_subscriptions add constraint "user_subscriptions_user_id_key" UNIQUE (user_id);

alter table public.ratings add constraint "ratings_user_id_movie_id_key" UNIQUE (user_id, movie_id);

alter table public.user_follows add constraint "user_follows_follower_id_following_id_key" UNIQUE (follower_id, following_id);

alter table public.review_likes add constraint "review_likes_user_id_review_id_key" UNIQUE (user_id, review_id);

alter table public.list_likes add constraint "list_likes_user_id_list_id_key" UNIQUE (user_id, list_id);

alter table public.media_tags add constraint "media_tags_user_id_tag_id_movie_id_media_type_key" UNIQUE (user_id, tag_id, movie_id, media_type);

alter table public.blog_posts add constraint "blog_posts_slug_key" UNIQUE (slug);

alter table public.news_articles add constraint "news_articles_slug_key" UNIQUE (slug);

alter table public.activity_likes add constraint "activity_likes_activity_id_user_id_key" UNIQUE (activity_id, user_id);

alter table public.user_ratings add constraint "user_ratings_rating_check" CHECK (((rating >= 1) AND (rating <= 10)));

alter table public.user_reviews add constraint "user_reviews_rating_check" CHECK (((rating >= 1) AND (rating <= 10)));

alter table public.ratings add constraint "ratings_rating_check" CHECK (((rating >= 1) AND (rating <= 10)));

alter table public.movie_diary add constraint "movie_diary_rating_check" CHECK (((rating >= 1) AND (rating <= 10)));

alter table public.tv_diary add constraint "tv_diary_rating_check" CHECK (((rating >= 1) AND (rating <= 10)));

alter table public.user_follows add constraint "user_follows_check" CHECK ((follower_id <> following_id));

alter table public.profiles add constraint "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_roles add constraint "user_roles_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.cinema_showtimes add constraint "cinema_showtimes_cinema_id_fkey" FOREIGN KEY (cinema_id) REFERENCES public.cinemas(id) ON DELETE CASCADE;

alter table public.enhanced_watchlist_items add constraint "enhanced_watchlist_items_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.watchlist_collections add constraint "watchlist_collections_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.enhanced_watchlist_items add constraint "fk_collection" FOREIGN KEY (collection_id) REFERENCES public.watchlist_collections(id) ON DELETE SET NULL;

alter table public.user_ratings add constraint "user_ratings_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_stats add constraint "user_stats_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_preferences add constraint "user_preferences_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_locations add constraint "user_locations_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.notifications add constraint "notifications_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_reviews add constraint "user_reviews_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.watchlist add constraint "watchlist_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.ratings add constraint "ratings_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.review_likes add constraint "review_likes_review_id_fkey" FOREIGN KEY (review_id) REFERENCES public.user_reviews(id) ON DELETE CASCADE;

alter table public.review_comments add constraint "review_comments_review_id_fkey" FOREIGN KEY (review_id) REFERENCES public.user_reviews(id) ON DELETE CASCADE;

alter table public.list_items add constraint "list_items_list_id_fkey" FOREIGN KEY (list_id) REFERENCES public.user_lists(id) ON DELETE CASCADE;

alter table public.list_likes add constraint "list_likes_list_id_fkey" FOREIGN KEY (list_id) REFERENCES public.user_lists(id) ON DELETE CASCADE;

alter table public.user_subscriptions add constraint "user_subscriptions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.filter_presets add constraint "filter_presets_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.media_tags add constraint "media_tags_tag_id_fkey" FOREIGN KEY (tag_id) REFERENCES public.user_tags(id) ON DELETE CASCADE;

alter table public.blog_posts add constraint "blog_posts_author_id_fkey" FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX idx_activity_likes_activity ON public.activity_likes USING btree (activity_id);

CREATE UNIQUE INDEX user_reviews_user_media_unique ON public.user_reviews USING btree (user_id, movie_id, COALESCE(season_number, '-1'::integer), COALESCE(episode_number, '-1'::integer));

CREATE INDEX idx_activity_comments_activity ON public.activity_comments USING btree (activity_id);

CREATE INDEX idx_user_follows_follower ON public.user_follows USING btree (follower_id);

CREATE INDEX idx_user_follows_following ON public.user_follows USING btree (following_id);

CREATE INDEX idx_review_likes_review ON public.review_likes USING btree (review_id);

CREATE INDEX idx_list_items_list ON public.list_items USING btree (list_id);

CREATE INDEX idx_activity_feed_user ON public.activity_feed USING btree (user_id);

CREATE INDEX idx_activity_feed_created ON public.activity_feed USING btree (created_at DESC);

CREATE INDEX idx_news_articles_status ON public.news_articles USING btree (status);

CREATE INDEX idx_news_articles_published_at ON public.news_articles USING btree (published_at DESC);

CREATE INDEX idx_movie_diary_user_id ON public.movie_diary USING btree (user_id);

CREATE INDEX idx_movie_diary_watched_date ON public.movie_diary USING btree (watched_date DESC);

CREATE INDEX idx_tv_diary_user_id ON public.tv_diary USING btree (user_id);

CREATE INDEX idx_tv_diary_watched_date ON public.tv_diary USING btree (watched_date DESC);

CREATE INDEX idx_blog_posts_slug ON public.blog_posts USING btree (slug);

CREATE INDEX idx_blog_posts_status ON public.blog_posts USING btree (status);

CREATE INDEX idx_blog_posts_published_at ON public.blog_posts USING btree (published_at DESC);

CREATE OR REPLACE FUNCTION public.generate_friend_suggestions(p_user_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- This is a placeholder - suggestions are generated in application code
  NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_subscription_tier(_user_id uuid)
 RETURNS public.subscription_tier
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT tier FROM public.user_subscriptions 
     WHERE user_id = _user_id 
       AND (status IN ('active', 'trialing') OR (status = 'past_due' AND grace_period_end > now()))),
    'free'::public.subscription_tier
  )
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, username, full_name)
  VALUES (new.id, new.raw_user_meta_data ->> 'username', new.raw_user_meta_data ->> 'full_name');
  RETURN new;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.user_subscriptions (user_id, tier, status)
  VALUES (NEW.id, 'free', 'active');
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_pro_subscription(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_subscriptions
    WHERE user_id = _user_id
      AND tier = 'pro'
      AND (
        status IN ('active', 'trialing')
        OR (status = 'past_due' AND grace_period_end > now())
      )
  )
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_activity_comment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  commenter_name text;
  target_user uuid;
  target_movie text;
BEGIN
  SELECT user_id, movie_title INTO target_user, target_movie
  FROM public.activity_feed WHERE id = NEW.activity_id;
  IF target_user IS NULL OR target_user = NEW.user_id THEN
    RETURN NEW;
  END IF;
  SELECT COALESCE(username, 'Someone') INTO commenter_name
  FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    target_user,
    'activity_comment',
    'New comment',
    commenter_name || ' commented on your activity' || COALESCE(' on ' || target_movie, ''),
    jsonb_build_object('activity_id', NEW.activity_id, 'commenter_id', NEW.user_id, 'username', commenter_name)
  );
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_activity_like()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  liker_name text;
  target_user uuid;
  target_movie text;
BEGIN
  SELECT user_id, movie_title INTO target_user, target_movie
  FROM public.activity_feed WHERE id = NEW.activity_id;
  IF target_user IS NULL OR target_user = NEW.user_id THEN
    RETURN NEW;
  END IF;
  SELECT COALESCE(username, 'Someone') INTO liker_name
  FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    target_user,
    'activity_like',
    'New like',
    liker_name || ' liked your activity' || COALESCE(' on ' || target_movie, ''),
    jsonb_build_object('activity_id', NEW.activity_id, 'liker_id', NEW.user_id, 'username', liker_name)
  );
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_follow()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  follower_name text;
BEGIN
  SELECT COALESCE(username, 'Someone') INTO follower_name
  FROM public.profiles WHERE id = NEW.follower_id;
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    NEW.following_id,
    'follow',
    'New follower',
    follower_name || ' started following you',
    jsonb_build_object('follower_id', NEW.follower_id, 'username', follower_name)
  );
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_follow_counts()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    UPDATE profiles SET follower_count = follower_count + 1 WHERE id = NEW.following_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE profiles SET following_count = GREATEST(following_count - 1, 0) WHERE id = OLD.follower_id;
    UPDATE profiles SET follower_count = GREATEST(follower_count - 1, 0) WHERE id = OLD.following_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE TRIGGER on_follow_change AFTER INSERT OR DELETE ON public.user_follows FOR EACH ROW EXECUTE FUNCTION public.update_follow_counts();

CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_subscriptions_updated_at BEFORE UPDATE ON public.user_subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_filter_presets_updated_at BEFORE UPDATE ON public.filter_presets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_news_articles_updated_at BEFORE UPDATE ON public.news_articles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_smart_lists_updated_at BEFORE UPDATE ON public.smart_lists FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_notify_on_follow AFTER INSERT ON public.user_follows FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

CREATE TRIGGER trg_notify_on_activity_like AFTER INSERT ON public.activity_likes FOR EACH ROW EXECUTE FUNCTION public.notify_on_activity_like();

CREATE TRIGGER trg_notify_on_activity_comment AFTER INSERT ON public.activity_comments FOR EACH ROW EXECUTE FUNCTION public.notify_on_activity_comment();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_watchlist_collections_updated_at BEFORE UPDATE ON public.watchlist_collections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_reviews_updated_at BEFORE UPDATE ON public.user_reviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

alter table public.ratings enable row level security;

alter table public.profiles enable row level security;

alter table public.notifications enable row level security;

alter table public.activity_likes enable row level security;

alter table public.user_reviews enable row level security;

alter table public.user_stats enable row level security;

alter table public.watchlist_collections enable row level security;

alter table public.user_preferences enable row level security;

alter table public.user_locations enable row level security;

alter table public.user_roles enable row level security;

alter table public.activity_comments enable row level security;

alter table public.user_subscriptions enable row level security;

alter table public.user_follows enable row level security;

alter table public.watchlist enable row level security;

alter table public.review_comments enable row level security;

alter table public.user_lists enable row level security;

alter table public.review_likes enable row level security;

alter table public.smart_lists enable row level security;

alter table public.cinemas enable row level security;

alter table public.cinema_showtimes enable row level security;

alter table public.filter_presets enable row level security;

alter table public.user_tags enable row level security;

alter table public.media_tags enable row level security;

alter table public.enhanced_watchlist_items enable row level security;

alter table public.list_items enable row level security;

alter table public.list_likes enable row level security;

alter table public.activity_feed enable row level security;

alter table public.news_articles enable row level security;

alter table public.movie_diary enable row level security;

alter table public.tv_diary enable row level security;

alter table public.blog_posts enable row level security;

alter table public.user_ratings enable row level security;

create policy "Users can update own profile" on public.profiles for update to public using ((auth.uid() = id));

create policy "Users can insert own profile" on public.profiles for insert to public with check ((auth.uid() = id));

create policy "Cinemas are viewable by everyone" on public.cinemas for select to public using (true);

create policy "Admins can manage cinemas" on public.cinemas for all to public using (has_role(auth.uid(), 'admin'::public.app_role));

create policy "Showtimes are viewable by everyone" on public.cinema_showtimes for select to public using (true);

create policy "Users can add to movie diary" on public.movie_diary for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own movie diary" on public.movie_diary for update to public using ((auth.uid() = user_id));

create policy "Users can delete from movie diary" on public.movie_diary for delete to public using ((auth.uid() = user_id));

create policy "Users can add to tv diary" on public.tv_diary for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own tv diary" on public.tv_diary for update to public using ((auth.uid() = user_id));

create policy "Users can delete from tv diary" on public.tv_diary for delete to public using ((auth.uid() = user_id));

create policy "Users can view own stats" on public.user_stats for select to public using ((auth.uid() = user_id));

create policy "Users can view own roles" on public.user_roles for select to public using ((auth.uid() = user_id));

create policy "Users can view own subscription" on public.user_subscriptions for select to public using ((auth.uid() = user_id));

create policy "Anyone can view public list items" on public.list_items for select to public using ((EXISTS ( SELECT 1
   FROM user_lists
  WHERE ((user_lists.id = list_items.list_id) AND (user_lists.is_public OR (user_lists.user_id = auth.uid()))))));

create policy "Authenticated users can view tv diary entries" on public.tv_diary for select to public using ((auth.uid() IS NOT NULL));

create policy "Users can view own watchlist" on public.enhanced_watchlist_items for select to public using ((auth.uid() = user_id));

create policy "Users can manage own watchlist" on public.enhanced_watchlist_items for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own watchlist" on public.enhanced_watchlist_items for update to public using ((auth.uid() = user_id));

create policy "Users can delete from watchlist" on public.enhanced_watchlist_items for delete to public using ((auth.uid() = user_id));

create policy "Users can view own collections" on public.watchlist_collections for select to public using (((auth.uid() = user_id) OR is_public));

create policy "Users can manage own collections" on public.watchlist_collections for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own collections" on public.watchlist_collections for update to public using ((auth.uid() = user_id));

create policy "Users can delete own collections" on public.watchlist_collections for delete to public using ((auth.uid() = user_id));

create policy "Users can rate movies" on public.user_ratings for insert to public with check ((auth.uid() = user_id));

create policy "Users can update ratings" on public.user_ratings for update to public using ((auth.uid() = user_id));

create policy "Users can delete ratings" on public.user_ratings for delete to public using ((auth.uid() = user_id));

create policy "Users can manage own stats" on public.user_stats for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own stats" on public.user_stats for update to public using ((auth.uid() = user_id));

create policy "Users can view own preferences" on public.user_preferences for select to public using ((auth.uid() = user_id));

create policy "Users can manage preferences" on public.user_preferences for insert to public with check ((auth.uid() = user_id));

create policy "Users can update preferences" on public.user_preferences for update to public using ((auth.uid() = user_id));

create policy "Users can view own locations" on public.user_locations for select to public using ((auth.uid() = user_id));

create policy "Users can manage locations" on public.user_locations for insert to public with check ((auth.uid() = user_id));

create policy "Users can delete locations" on public.user_locations for delete to public using ((auth.uid() = user_id));

create policy "Users can view own notifications" on public.notifications for select to public using ((auth.uid() = user_id));

create policy "Users can update own notifications" on public.notifications for update to public using ((auth.uid() = user_id));

create policy "Users can follow others" on public.user_follows for insert to public with check ((auth.uid() = follower_id));

create policy "Users can unfollow" on public.user_follows for delete to public using ((auth.uid() = follower_id));

create policy "Users can like reviews" on public.review_likes for insert to public with check ((auth.uid() = user_id));

create policy "Users can create reviews" on public.user_reviews for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own reviews" on public.user_reviews for update to public using ((auth.uid() = user_id));

create policy "Users can delete own reviews" on public.user_reviews for delete to public using ((auth.uid() = user_id));

create policy "Users can unlike reviews" on public.review_likes for delete to public using ((auth.uid() = user_id));

create policy "Users can manage watchlist" on public.watchlist for insert to public with check ((auth.uid() = user_id));

create policy "Users can update watchlist" on public.watchlist for update to public using ((auth.uid() = user_id));

create policy "Users can delete from watchlist" on public.watchlist for delete to public using ((auth.uid() = user_id));

create policy "Users can rate" on public.ratings for insert to public with check ((auth.uid() = user_id));

create policy "Users can update ratings" on public.ratings for update to public using ((auth.uid() = user_id));

create policy "Users can delete ratings" on public.ratings for delete to public using ((auth.uid() = user_id));

create policy "Users can add comments" on public.review_comments for insert to public with check ((auth.uid() = user_id));

create policy "Users can delete own comments" on public.review_comments for delete to public using ((auth.uid() = user_id));

create policy "Users can update own comments" on public.review_comments for update to public using ((auth.uid() = user_id));

create policy "Anyone can view public lists" on public.user_lists for select to public using ((is_public OR (auth.uid() = user_id)));

create policy "Users can create lists" on public.user_lists for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own lists" on public.user_lists for update to public using ((auth.uid() = user_id));

create policy "Users can delete own lists" on public.user_lists for delete to public using ((auth.uid() = user_id));

create policy "Profiles viewable by authenticated users" on public.profiles for select to public using ((auth.uid() IS NOT NULL));

create policy "List owners can add items" on public.list_items for insert to public with check ((EXISTS ( SELECT 1
   FROM user_lists
  WHERE ((user_lists.id = list_items.list_id) AND (user_lists.user_id = auth.uid())))));

create policy "List owners can update items" on public.list_items for update to public using ((EXISTS ( SELECT 1
   FROM user_lists
  WHERE ((user_lists.id = list_items.list_id) AND (user_lists.user_id = auth.uid())))));

create policy "List owners can delete items" on public.list_items for delete to public using ((EXISTS ( SELECT 1
   FROM user_lists
  WHERE ((user_lists.id = list_items.list_id) AND (user_lists.user_id = auth.uid())))));

create policy "Users can like lists" on public.list_likes for insert to public with check ((auth.uid() = user_id));

create policy "Users can unlike lists" on public.list_likes for delete to public using ((auth.uid() = user_id));

create policy "Users can create own activity" on public.activity_feed for insert to public with check ((auth.uid() = user_id));

create policy "Users can view diary entries" on public.movie_diary for select to public using (((auth.uid() = user_id) OR (is_public = true)));

create policy "Activity viewable by owner or followers" on public.activity_feed for select to public using (((auth.uid() = user_id) OR (EXISTS ( SELECT 1
   FROM user_follows
  WHERE ((user_follows.following_id = activity_feed.user_id) AND (user_follows.follower_id = auth.uid()))))));

create policy "Users can update own locations" on public.user_locations for update to public using ((auth.uid() = user_id));

create policy "Reviews viewable by authenticated users" on public.user_reviews for select to public using ((auth.uid() IS NOT NULL));

create policy "Users can view watchlist entries" on public.watchlist for select to public using (((auth.uid() = user_id) OR (is_public = true)));

create policy "Only admins can manage other users roles" on public.user_roles for all to public using ((has_role(auth.uid(), 'admin'::public.app_role) AND (auth.uid() <> user_id))) with check ((has_role(auth.uid(), 'admin'::public.app_role) AND (auth.uid() <> user_id)));

create policy "Users can view own ratings or public ratings" on public.user_ratings for select to public using (((auth.uid() = user_id) OR (is_public = true)));

create policy "Users can view own ratings only" on public.ratings for select to public using ((auth.uid() = user_id));

create policy "Authenticated users can view review likes" on public.review_likes for select to public using ((auth.uid() IS NOT NULL));

create policy "Authenticated users can view comments" on public.review_comments for select to public using ((auth.uid() IS NOT NULL));

create policy "Authenticated users can view list likes" on public.list_likes for select to public using ((auth.uid() IS NOT NULL));

create policy "Authenticated users can view follows" on public.user_follows for select to public using ((auth.uid() IS NOT NULL));

create policy "Users can delete own notifications" on public.notifications for delete to public using ((auth.uid() = user_id));

create policy "Users can delete own activity" on public.activity_feed for delete to public using ((auth.uid() = user_id));

create policy "Admins can manage cinema showtimes" on public.cinema_showtimes for all to public using (has_role(auth.uid(), 'admin'::public.app_role)) with check (has_role(auth.uid(), 'admin'::public.app_role));

create policy "Users can manage own filter presets" on public.filter_presets for all to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));

create policy "Users can view own smart lists" on public.smart_lists for select to public using ((auth.uid() = user_id));

create policy "Users can create smart lists" on public.smart_lists for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own smart lists" on public.smart_lists for update to public using ((auth.uid() = user_id));

create policy "Users can delete own smart lists" on public.smart_lists for delete to public using ((auth.uid() = user_id));

create policy "Users can view own tags" on public.user_tags for select to public using ((auth.uid() = user_id));

create policy "Users can create tags" on public.user_tags for insert to public with check ((auth.uid() = user_id));

create policy "Users can update own tags" on public.user_tags for update to public using ((auth.uid() = user_id));

create policy "Users can delete own tags" on public.user_tags for delete to public using ((auth.uid() = user_id));

create policy "Users can view own media tags" on public.media_tags for select to public using ((auth.uid() = user_id));

create policy "Users can create media tags" on public.media_tags for insert to public with check ((auth.uid() = user_id));

create policy "Users can delete own media tags" on public.media_tags for delete to public using ((auth.uid() = user_id));

create policy "Published posts are viewable by everyone" on public.blog_posts for select to public using ((status = 'published'::text));

create policy "Authenticated can view activity likes" on public.activity_likes for select to authenticated using (true);

create policy "Admins can view all posts" on public.blog_posts for select to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can create posts" on public.blog_posts for insert to public with check ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can update posts" on public.blog_posts for update to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can delete posts" on public.blog_posts for delete to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Published news viewable by everyone" on public.news_articles for select to public using ((status = 'published'::text));

create policy "Admins can view all news" on public.news_articles for select to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can create news" on public.news_articles for insert to public with check ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can update news" on public.news_articles for update to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Admins can delete news" on public.news_articles for delete to public using ((EXISTS ( SELECT 1
   FROM user_roles
  WHERE ((user_roles.user_id = auth.uid()) AND (user_roles.role = 'admin'::public.app_role)))));

create policy "Users can like activities" on public.activity_likes for insert to authenticated with check ((auth.uid() = user_id));

create policy "Users can unlike activities" on public.activity_likes for delete to authenticated using ((auth.uid() = user_id));

create policy "Authenticated can view activity comments" on public.activity_comments for select to authenticated using (true);

create policy "Users can add activity comments" on public.activity_comments for insert to authenticated with check ((auth.uid() = user_id));

create policy "Users can update own activity comments" on public.activity_comments for update to authenticated using ((auth.uid() = user_id));

create policy "Users can delete own activity comments" on public.activity_comments for delete to authenticated using ((auth.uid() = user_id));

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
-- Nobody can give themselves Pro: only the server may write subscriptions.
revoke all on public.user_subscriptions from anon, authenticated;
grant select on public.user_subscriptions to authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, anon;
grant execute on function public.has_pro_subscription(uuid) to authenticated;
grant execute on function public.get_subscription_tier(uuid) to authenticated;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;

create policy "Users can upload own avatar" on storage.objects for insert to public with check (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

create policy "Users can update own avatar" on storage.objects for update to public using (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

create policy "Users can delete own avatar" on storage.objects for delete to public using (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

create policy "Anyone can view avatars" on storage.objects for select to public using ((bucket_id = 'avatars'::text));
