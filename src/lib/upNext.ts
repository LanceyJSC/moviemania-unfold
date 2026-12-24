export interface EpisodeRef {
  season: number;
  episode: number;
}

interface AiredEpisode {
  season_number: number;
  episode_number: number;
  air_date: string | null;
}

interface ShowSchedule {
  seasons?: { season_number: number; episode_count: number }[];
  last_episode_to_air?: AiredEpisode | null;
  next_episode_to_air?: AiredEpisode | null;
}

export type NextEpisode =
  | (EpisodeRef & { status: 'ready'; remaining: number })
  | (EpisodeRef & { status: 'upcoming'; airDate: string | null })
  | { status: 'caught-up' };

const isAfter = (a: EpisodeRef, b: EpisodeRef) =>
  a.season > b.season || (a.season === b.season && a.episode > b.episode);

const toRef = (e: AiredEpisode): EpisodeRef => ({ season: e.season_number, episode: e.episode_number });

/** The furthest point someone has reached. A season logged without an episode counts as the whole season. */
export function furthestWatched(entries: { season_number: number | null; episode_number: number | null }[]): EpisodeRef | null {
  return entries.reduce<EpisodeRef | null>((best, entry) => {
    if (!entry.season_number) return best;
    const ref = { season: entry.season_number, episode: entry.episode_number ?? Infinity };
    return !best || isAfter(ref, best) ? ref : best;
  }, null);
}

/** Works out what to watch after `watched` (or from the start, if null). */
export function findNextEpisode(watched: EpisodeRef | null, show: ShowSchedule): NextEpisode {
  const seasons = (show.seasons || [])
    .filter((s) => s.season_number > 0 && s.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);
  const last = show.last_episode_to_air ? toRef(show.last_episode_to_air) : null;

  let next: EpisodeRef | null = null;
  if (!watched) {
    next = seasons[0] ? { season: seasons[0].season_number, episode: 1 } : null;
  } else {
    const current = seasons.find((s) => s.season_number === watched.season);
    if (current && watched.episode < current.episode_count) {
      next = { season: watched.season, episode: watched.episode + 1 };
    } else {
      const following = seasons.find((s) => s.season_number > watched.season);
      next = following ? { season: following.season_number, episode: 1 } : null;
    }
  }

  if (next && last && !isAfter(next, last)) {
    const start = next;
    const remaining = seasons
      .filter((s) => s.season_number >= start.season && s.season_number <= last.season)
      .reduce((total, s) => {
        const from = s.season_number === start.season ? start.episode : 1;
        const to = s.season_number === last.season ? last.episode : s.episode_count;
        return total + Math.max(0, to - from + 1);
      }, 0);
    return { ...next, status: 'ready', remaining };
  }

  const upcoming = show.next_episode_to_air;
  if (upcoming) return { ...toRef(upcoming), status: 'upcoming', airDate: upcoming.air_date };
  return { status: 'caught-up' };
}
