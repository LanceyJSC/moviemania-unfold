// One place for every total shown on Collection, Stats and Profile, so the pages always agree.
interface MovieEntry { movie_id: number; runtime?: number | null; watched_date?: string | null }
interface EpisodeEntry {
  tv_id: number;
  season_number: number | null;
  episode_number: number | null;
  runtime?: number | null;
  watched_date?: string | null;
}
interface RatingEntry { movie_id: number; media_type: string | null; rating: number | null }

const DEFAULT_MOVIE_MINUTES = 120;
const DEFAULT_EPISODE_MINUTES = 45;
const XP = { movie: 10, episode: 5, review: 10 };

/** Reaching level 2 takes 100 points, level 3 a further 200, level 4 a further 300, and so on. */
const pointsForLevel = (level: number) => 50 * level * (level - 1);

export function levelFromPoints(points: number) {
  let level = 1;
  while (points >= pointsForLevel(level + 1)) level++;
  const start = pointsForLevel(level);
  return { level, earned: points - start, needed: pointsForLevel(level + 1) - start };
}

function currentStreak(dates: (string | null | undefined)[], today = new Date()) {
  const days = new Set(dates.filter(Boolean).map((d) => (d as string).slice(0, 10)));
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(key(day))) day.setDate(day.getDate() - 1); // today still counts as unfinished
  let streak = 0;
  while (days.has(key(day))) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

export function computeWatchStats(
  movieDiary: MovieEntry[],
  tvDiary: EpisodeEntry[],
  ratings: RatingEntry[],
  reviewCount = 0,
) {
  const movieMinutes = new Map<number, number>();
  ratings.filter((r) => r.media_type !== 'tv').forEach((r) => movieMinutes.set(r.movie_id, DEFAULT_MOVIE_MINUTES));
  movieDiary.forEach((m) => movieMinutes.set(m.movie_id, m.runtime || DEFAULT_MOVIE_MINUTES));

  const shows = new Set<number>(tvDiary.map((e) => e.tv_id));
  ratings.filter((r) => r.media_type === 'tv').forEach((r) => shows.add(r.movie_id));
  const tvMinutes = tvDiary.reduce((total, e) => total + (e.runtime || DEFAULT_EPISODE_MINUTES), 0);
  const episodes = tvDiary.filter((e) => e.episode_number !== null).length;

  const scores = ratings.map((r) => r.rating).filter((r): r is number => !!r);
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const points = movieMinutes.size * XP.movie + episodes * XP.episode + reviewCount * XP.review;

  return {
    movies: movieMinutes.size,
    shows: shows.size,
    episodes,
    movieHours: Math.round([...movieMinutes.values()].reduce((a, b) => a + b, 0) / 60),
    tvHours: Math.round(tvMinutes / 60),
    ratingCount: scores.length,
    averageRating: Math.round(average * 10) / 10,
    streak: currentStreak([...movieDiary, ...tvDiary].map((e) => e.watched_date)),
    points,
    level: levelFromPoints(points).level,
  };
}
