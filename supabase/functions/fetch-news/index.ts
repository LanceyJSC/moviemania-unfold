// Collects film and TV headlines from publishers' RSS feeds. Saves a short extract and a link, never the full story.
// Only the scheduled job (x-cron-secret) or a signed-in admin may run it.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

const RSS_FEEDS = [
  { url: 'https://variety.com/v/film/feed/', source: 'Variety Film' },
  { url: 'https://variety.com/v/tv/feed/', source: 'Variety TV' },
  { url: 'https://deadline.com/category/film/feed/', source: 'Deadline Film' },
  { url: 'https://deadline.com/category/tv/feed/', source: 'Deadline TV' },
  { url: 'https://collider.com/feed/', source: 'Collider' },
  { url: 'https://screenrant.com/movies/feed/', source: 'Screen Rant Movies' },
  { url: 'https://screenrant.com/tv/feed/', source: 'Screen Rant TV' },
  { url: 'https://movieweb.com/feed/', source: 'MovieWeb' },
  { url: 'https://www.slashfilm.com/feed/', source: 'SlashFilm' },
];

const ITEMS_PER_FEED = 5;
const MAX_NEW_STORIES = 15;
const EXCERPT_LENGTH = 300;

interface Story {
  title: string;
  link: string;
  excerpt: string;
  date: number;
  image: string | null;
  source: string;
}

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '...', mdash: '\u2014', ndash: '\u2013',
  lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"',
};

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole;
    const point = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : whole;
  });

function tag(xml: string, name: string): string {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return match ? match[1].replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '').trim() : '';
}

function toExcerpt(html: string): string {
  const text = decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' '))
    .replace(/The post .* appeared first on.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH - 3).replace(/\s+\S*$/, '')}...` : text;
}

function parseFeed(xml: string, source: string): Story[] {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, ITEMS_PER_FEED).map((item) => {
    const image = item.match(/<(?:media:content|media:thumbnail|enclosure)[^>]*url=["'](https:[^"']+)["']/i)
      || decode(item).match(/<img[^>]*src=["'](https:[^"']+)["']/i);
    return {
      title: decode(tag(item, 'title')),
      link: decode(tag(item, 'link')),
      excerpt: toExcerpt(tag(item, 'description') || tag(item, 'content:encoded')),
      date: Date.parse(tag(item, 'pubDate')) || 0,
      image: image ? decode(image[1]) : null,
      source,
    };
  }).filter((story) => story.title && /^https?:\/\//.test(story.link));
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  let allowed = false;
  const cronSecret = req.headers.get('x-cron-secret');
  const token = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
  if (cronSecret) {
    const { data } = await db.rpc('check_cron_secret', { _secret: cronSecret });
    allowed = data === true;
  } else if (token) {
    const { data: { user } } = await db.auth.getUser(token);
    if (user) {
      const { data } = await db.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      allowed = data === true;
    }
  }
  if (!allowed) return reply({ success: false, error: 'Not allowed' }, 401);

  try {
    const failed: string[] = [];
    const feeds = await Promise.all(RSS_FEEDS.map(async (feed) => {
      try {
        const response = await fetch(feed.url, {
          headers: { 'User-Agent': 'SceneBurn news reader (+https://sceneburn.com)', Accept: 'application/rss+xml, application/xml, text/xml' },
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return parseFeed(await response.text(), feed.source);
      } catch (error) {
        console.error(`Could not read ${feed.source}:`, error);
        failed.push(feed.source);
        return [];
      }
    }));

    const stories = [...new Map(feeds.flat().map((story) => [story.link, story])).values()];
    const known = new Set<string>();
    if (stories.length) {
      const { data, error } = await db.from('news_articles').select('source_url').in('source_url', stories.map((s) => s.link));
      if (error) throw error;
      for (const row of data) known.add(row.source_url);
    }

    const fresh = stories.filter((s) => !known.has(s.link)).sort((a, b) => b.date - a.date).slice(0, MAX_NEW_STORIES);
    const rows = fresh.map((story) => ({
      title: story.title,
      slug: `${story.title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80)}-${crypto.randomUUID().slice(0, 8)}`,
      excerpt: story.excerpt,
      source_name: story.source,
      source_url: story.link,
      featured_image: story.image,
      status: 'published',
      published_at: new Date(story.date ? Math.min(story.date, Date.now()) : Date.now()).toISOString(),
    }));
    if (rows.length) {
      const { error } = await db.from('news_articles').insert(rows);
      if (error) throw error;
    }
    return reply({ success: true, message: `Saved ${rows.length} new stories`, count: rows.length, failed });
  } catch (error) {
    console.error('fetch-news failed:', error);
    return reply({ success: false, error: 'Could not update the news' }, 500);
  }
});
