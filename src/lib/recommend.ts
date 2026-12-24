interface Title {
  id: number;
  genre_ids?: number[];
  genres?: { id: number }[];
  origin_country?: string[];
  original_language?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  poster_path?: string | null;
}

const yearOf = (t: Title) => Number((t.release_date || t.first_air_date || '').slice(0, 4)) || null;
const genresOf = (t: Title) => t.genre_ids || t.genres?.map((g) => g.id) || [];

/** Keeps suggestions that are well liked and genuinely similar to `source`, closest match first. */
export function pickSimilar<T extends Title>(source: Title, candidates: T[], isSeen: (id: number) => boolean): T[] {
  const sourceGenres = genresOf(source);
  const sourceYear = yearOf(source);
  return candidates
    .filter((c) => c.poster_path && c.id !== source.id && !isSeen(c.id))
    .filter((c) => (c.vote_average || 0) >= 6.5 && (c.vote_count || 0) >= 50)
    .map((c) => {
      const genres = genresOf(c);
      const shared = genres.filter((g) => sourceGenres.includes(g)).length;
      const overlap = shared / Math.max(1, new Set([...genres, ...sourceGenres]).size);
      const year = yearOf(c);
      const gap = sourceYear && year ? Math.abs(sourceYear - year) : 15;
      const sameCountry = !!c.origin_country?.some((country) => source.origin_country?.includes(country));
      const sameLanguage = c.original_language === source.original_language;
      const score = overlap * 4 + (sameCountry ? 1 : 0) + (sameLanguage ? 0.5 : 0) + (c.vote_average || 0) / 10 - gap / 15;
      return { title: c, shared, gap, score };
    })
    .filter((c) => c.shared > 0 && c.gap <= 25)
    .sort((a, b) => b.score - a.score)
    .map((c) => c.title);
}
