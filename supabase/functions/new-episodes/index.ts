// Runs every morning. Tells members when a show they watch had a new episode yesterday, or a film on their
// watchlist has just come out in the UK. Only the scheduled job (x-cron-secret) may run it.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// The same public key the website uses in the browser
const TMDB_API_KEY = Deno.env.get('TMDB_API_KEY') || '8265bd1679663a7ea12ac168da84d2e8';
const PAGE_SIZE = 1000;
const LOOKUPS_AT_ONCE = 10;
const DAYS_BACK = 3; // covers a missed run; the key below stops repeats
const RELEASE_KINDS: Record<number, string> = { 3: 'is out in cinemas', 4: 'is out to watch at home' };

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

async function tmdb(path: string) {
  const joiner = path.includes('?') ? '&' : '?';
  const response = await fetch(`https://api.themoviedb.org/3/${path}${joiner}api_key=${TMDB_API_KEY}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`TMDB ${response.status}`);
  return await response.json();
}

interface Note { key: string; title: string; message: string; link: string }

async function showNews(id: number, from: string, to: string): Promise<Note[]> {
  const show = await tmdb(`tv/${id}`);
  const last = show.last_episode_to_air;
  if (!last?.air_date || last.air_date < from || last.air_date > to) return [];
  const code = `S${last.season_number} E${last.episode_number}`;
  return [{
    key: `tv:${id}:${last.season_number}:${last.episode_number}`,
    title: `New episode of ${show.name}`,
    message: last.name ? `${code}, ${last.name}, is out now.` : `${code} is out now.`,
    link: `/tv/${id}/season/${last.season_number}/episode/${last.episode_number}`,
  }];
}

async function filmNews(id: number, from: string, to: string): Promise<Note[]> {
  const film = await tmdb(`movie/${id}?append_to_response=release_dates`);
  const uk = film.release_dates?.results?.find((r: { iso_3166_1: string }) => r.iso_3166_1 === 'GB');
  const notes: Note[] = [];
  for (const release of uk?.release_dates || []) {
    const date = String(release.release_date).slice(0, 10);
    if (!RELEASE_KINDS[release.type] || date < from || date > to) continue;
    notes.push({
      key: `movie:${id}:${release.type}`,
      title: `${film.title} ${RELEASE_KINDS[release.type]}`,
      message: 'It\'s on your watchlist.',
      link: `/movie/${id}`,
    });
  }
  return notes;
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const secret = req.headers.get('x-cron-secret');
  const { data: allowed } = secret ? await db.rpc('check_cron_secret', { _secret: secret }) : { data: false };
  if (allowed !== true) return reply({ error: 'Not allowed' }, 401);

  // deno-lint-ignore no-explicit-any
  async function readAll(table: string, columns: string, narrow = (q: any) => q): Promise<any[]> {
    const rows = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await narrow(db.from(table).select(columns)).range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < PAGE_SIZE) return rows;
    }
  }

  try {
    const [diary, watchlist, hidden, preferences, sent] = await Promise.all([
      readAll('tv_diary', 'user_id, tv_id', (q) => q.order('id')),
      readAll('enhanced_watchlist_items', 'user_id, movie_id, media_type', (q) => q.order('id')),
      readAll('up_next_hidden', 'user_id, tv_id', (q) => q.order('user_id').order('tv_id')),
      readAll('user_preferences', 'user_id, notifications_enabled', (q) => q.order('id')),
      readAll('notifications', 'user_id, data', (q) => q.gte('created_at', daysAgo(60)).order('id')),
    ]);

    const off = new Set(preferences.filter((p) => p.notifications_enabled === false).map((p) => p.user_id));
    const hiddenShows = new Set(hidden.map((h) => `${h.user_id}:tv:${h.tv_id}`));
    const followers = new Map<string, Set<string>>(); // "tv:123" -> member ids
    const follow = (userId: string, title: string) => {
      if (off.has(userId) || hiddenShows.has(`${userId}:${title}`)) return;
      if (!followers.has(title)) followers.set(title, new Set());
      followers.get(title)!.add(userId);
    };
    diary.forEach((d) => follow(d.user_id, `tv:${d.tv_id}`));
    watchlist.forEach((w) => follow(w.user_id, `${w.media_type === 'tv' ? 'tv' : 'movie'}:${w.movie_id}`));

    const alreadySent = new Set(sent.map((n) => `${n.user_id}|${n.data?.key}`));
    const from = daysAgo(DAYS_BACK);
    const rows: Record<string, unknown>[] = [];
    let failed = 0;
    const titles = [...followers.keys()];
    for (let i = 0; i < titles.length; i += LOOKUPS_AT_ONCE) {
      await Promise.all(titles.slice(i, i + LOOKUPS_AT_ONCE).map(async (title) => {
        const [kind, id] = title.split(':');
        try {
          // Episodes count from the day after they air, films from the day itself
          const notes = kind === 'tv'
            ? await showNews(Number(id), from, daysAgo(1))
            : await filmNews(Number(id), from, daysAgo(0));
          for (const note of notes) {
            for (const userId of followers.get(title)!) {
              if (alreadySent.has(`${userId}|${note.key}`)) continue;
              rows.push({
                user_id: userId,
                type: 'release',
                title: note.title,
                message: note.message,
                data: { key: note.key, link: note.link },
              });
            }
          }
        } catch (error) {
          failed++;
          console.error(`Could not check ${title}:`, error);
        }
      }));
    }
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from('notifications').insert(rows.slice(i, i + 500));
      if (error) throw error;
    }
    return reply({ success: true, checked: titles.length, sent: rows.length, failed });
  } catch (error) {
    console.error('new-episodes failed:', error);
    return reply({ success: false, error: 'Could not check for new episodes' }, 500);
  }
});
