import { supabase } from '@/integrations/supabase/client';
import { fetchAll } from './fetchAll';
import { computeWatchStats } from './watchStats';

/** Reads everything a member has logged and works out their all-time totals. */
export async function loadWatchStats(userId: string) {
  const [movieDiary, tvDiary, ratings, reviews] = await Promise.all([
    fetchAll((from, to) => supabase.from('movie_diary').select('movie_id, watched_date, runtime').eq('user_id', userId).order('id').range(from, to)),
    fetchAll((from, to) => supabase.from('tv_diary').select('tv_id, season_number, episode_number, watched_date, runtime').eq('user_id', userId).order('id').range(from, to)),
    fetchAll((from, to) => supabase.from('user_ratings').select('movie_id, media_type, rating, created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id').range(from, to)),
    supabase.from('user_reviews').select('id', { count: 'exact', head: true }).eq('user_id', userId),
  ]);
  if (reviews.error) throw reviews.error;
  const reviewCount = reviews.count ?? 0;
  return { movieDiary, tvDiary, ratings, reviewCount, totals: computeWatchStats(movieDiary, tvDiary, ratings, reviewCount) };
}
