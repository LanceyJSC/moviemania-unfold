import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { tmdbService } from '@/lib/tmdb';
import { findNextEpisode, furthestWatched, EpisodeRef } from '@/lib/upNext';
import { useAuth } from './useAuth';
import { useDiary } from './useDiary';

const MAX_SHOWS = 24;

export interface UpNextItem {
  tvId: number;
  title: string;
  poster: string | null;
  backdrop: string | null;
  season: number;
  episode: number;
  episodeName: string | null;
  still: string | null;
  runtime: number | null;
  status: 'ready' | 'upcoming';
  remaining: number;
  airDate: string | null;
  started: boolean;
}

export const useUpNext = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { tvDiary, addTVDiaryEntry, isLoading: diaryLoading } = useDiary();

  const extras = useQuery({
    queryKey: ['up-next-extras', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [hidden, watchlist] = await Promise.all([
        supabase.from('up_next_hidden').select('tv_id').eq('user_id', user!.id),
        supabase.from('enhanced_watchlist_items').select('movie_id').eq('user_id', user!.id).eq('media_type', 'tv'),
      ]);
      if (hidden.error) throw hidden.error;
      if (watchlist.error) throw watchlist.error;
      return { hidden: hidden.data.map((r) => r.tv_id), watchlist: watchlist.data.map((r) => r.movie_id) };
    },
  });

  // Most recently watched shows first, then shows on the watchlist that haven't been started
  const shows = useMemo(() => {
    if (!extras.data) return [];
    const hidden = new Set(extras.data.hidden);
    const byShow = new Map<number, typeof tvDiary>();
    tvDiary.forEach((entry) => byShow.set(entry.tv_id, [...(byShow.get(entry.tv_id) || []), entry]));
    const result: { tvId: number; watched: EpisodeRef | null }[] = [];
    byShow.forEach((entries, tvId) => {
      const watched = furthestWatched(entries);
      if (watched) result.push({ tvId, watched });
    });
    extras.data.watchlist.forEach((tvId) => {
      if (!result.some((s) => s.tvId === tvId)) result.push({ tvId, watched: null });
    });
    return result.filter((s) => !hidden.has(s.tvId)).slice(0, MAX_SHOWS);
  }, [tvDiary, extras.data]);

  const signature = shows.map((s) => `${s.tvId}:${s.watched?.season ?? 0}:${s.watched?.episode ?? 0}`).join(',');
  const itemsQuery = useQuery({
    queryKey: ['up-next', user?.id, signature],
    enabled: !!user && shows.length > 0,
    placeholderData: (previous: UpNextItem[] | undefined) => previous,
    queryFn: async () => {
      const results = await Promise.allSettled(
        shows.map(async ({ tvId, watched }): Promise<UpNextItem | null> => {
          const show = await tmdbService.getTVShowDetails(tvId);
          const next = findNextEpisode(watched, show);
          if (next.status === 'caught-up') return null;
          const season = await tmdbService.getSeasonDetails(tvId, next.season).catch(() => null) as any;
          const episode = season?.episodes?.find((e: any) => e.episode_number === next.episode);
          return {
            tvId,
            title: show.name,
            poster: show.poster_path,
            backdrop: show.backdrop_path,
            season: next.season,
            episode: next.episode,
            episodeName: episode?.name || null,
            still: episode?.still_path || null,
            runtime: episode?.runtime || show.episode_run_time?.[0] || null,
            status: next.status,
            remaining: next.status === 'ready' ? next.remaining : 0,
            airDate: next.status === 'upcoming' ? next.airDate : episode?.air_date || null,
            started: !!watched,
          };
        })
      );
      return results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
    },
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
    queryClient.invalidateQueries({ queryKey: ['up-next-extras'] });
  };

  const markWatched = useMutation({
    mutationFn: async (item: UpNextItem) => {
      const entry = await addTVDiaryEntry.mutateAsync({
        tv_id: item.tvId,
        tv_title: item.title,
        tv_poster: item.poster,
        season_number: item.season,
        episode_number: item.episode,
        watched_date: format(new Date(), 'yyyy-MM-dd'),
        rating: null,
        notes: null,
        runtime: item.runtime,
      });
      // Marks the show as watched without touching a rating that is already there
      const [title, activity] = await Promise.all([
        supabase.from('user_ratings').upsert(
          { user_id: user!.id, movie_id: item.tvId, movie_title: item.title, movie_poster: item.poster, media_type: 'tv', is_public: true },
          { onConflict: 'user_id,movie_id,media_type', ignoreDuplicates: true }
        ),
        supabase.from('activity_feed').insert({
          user_id: user!.id,
          activity_type: 'watched',
          target_type: 'tv',
          movie_id: item.tvId,
          movie_title: item.title,
          movie_poster: item.poster,
          metadata: { media_type: 'tv', season_number: item.season, episode_number: item.episode },
        }).select('id').single(),
      ]);
      if (title.error) console.error('Could not mark the show as watched:', title.error);
      if (activity.error) console.error('Could not add to activity:', activity.error);
      return { entryId: entry.id as string, activityId: activity.data?.id };
    },
    onSuccess: ({ entryId, activityId }, item) => {
      refresh();
      toast.success(`${item.title} S${item.season} E${item.episode} watched`, {
        action: {
          label: 'Undo',
          onClick: async () => {
            const { error } = await supabase.from('tv_diary').delete().eq('id', entryId);
            if (error) return void toast.error("Couldn't undo that. Please try again.");
            if (activityId) await supabase.from('activity_feed').delete().eq('id', activityId);
            refresh();
          },
        },
      });
    },
  });

  const hideShow = async (item: UpNextItem) => {
    const { error } = await supabase.from('up_next_hidden').upsert({ user_id: user!.id, tv_id: item.tvId });
    if (error) return void toast.error("Couldn't hide that show. Please try again.");
    refresh();
    toast(`${item.title} hidden from Up Next`, {
      action: {
        label: 'Undo',
        onClick: async () => {
          await supabase.from('up_next_hidden').delete().eq('user_id', user!.id).eq('tv_id', item.tvId);
          refresh();
        },
      },
    });
  };

  const items = shows.length ? itemsQuery.data || [] : [];
  return {
    ready: items.filter((i) => i.status === 'ready'),
    upcoming: items
      .filter((i) => i.status === 'upcoming')
      .sort((a, b) => (a.airDate || '9999').localeCompare(b.airDate || '9999')),
    hasShows: shows.length > 0,
    isLoading: diaryLoading || extras.isLoading || (shows.length > 0 && itemsQuery.isLoading),
    isError: extras.isError || itemsQuery.isError,
    markWatched,
    hideShow,
  };
};
