// Builds the sitemap for sceneburn.com. Public: it only lists pages anyone can open.
const SITE_URL = 'https://sceneburn.com';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
// The same public key the website uses in the browser
const TMDB_API_KEY = Deno.env.get('TMDB_API_KEY') || '8265bd1679663a7ea12ac168da84d2e8';

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq: string;
  priority: string;
}

const STATIC_PAGES: [string, string, string][] = [
  ['/', 'daily', '1.0'],
  ['/movies', 'daily', '0.9'],
  ['/tv-shows', 'daily', '0.9'],
  ['/search', 'weekly', '0.8'],
  ['/genres', 'monthly', '0.7'],
  ['/news', 'daily', '0.8'],
  ['/lists', 'daily', '0.7'],
  ['/pro', 'monthly', '0.6'],
  ['/terms', 'yearly', '0.2'],
  ['/privacy', 'yearly', '0.2'],
];

async function fetchTitles(kind: 'movie' | 'tv'): Promise<SitemapUrl[]> {
  const paths = [1, 2, 3, 4, 5].map((page) => `${kind}/popular?page=${page}&`);
  paths.push(`trending/${kind}/week?`);
  const ids = new Set<number>();
  await Promise.all(paths.map(async (path) => {
    try {
      const response = await fetch(`https://api.themoviedb.org/3/${path}api_key=${TMDB_API_KEY}`);
      if (!response.ok) throw new Error(`TMDB ${response.status}`);
      const data = await response.json();
      for (const item of data.results || []) ids.add(item.id);
    } catch (error) {
      console.error(`Error fetching ${kind} titles:`, error);
    }
  }));
  return [...ids].map((id) => ({ loc: `${SITE_URL}/${kind}/${id}`, changefreq: 'weekly', priority: '0.8' }));
}

async function fetchRows(path: string): Promise<Record<string, string>[]> {
  const rows: Record<string, string>[] = [];
  const pageSize = 1000;
  try {
    for (let offset = 0; offset < 20000; offset += pageSize) {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}&limit=${pageSize}&offset=${offset}`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      });
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
      const page = await response.json();
      rows.push(...page);
      if (page.length < pageSize) break;
    }
  } catch (error) {
    console.error(`Error fetching ${path}:`, error);
  }
  return rows;
}

async function fetchArticles(table: string, section: string, changefreq: string): Promise<SitemapUrl[]> {
  const rows = await fetchRows(`${table}?status=eq.published&select=slug,published_at,updated_at&order=published_at.desc,id`);
  return rows.map((row) => ({
    loc: `${SITE_URL}/${section}/${encodeURIComponent(row.slug)}`,
    lastmod: (row.updated_at || row.published_at)?.split('T')[0],
    changefreq,
    priority: '0.7',
  }));
}

async function fetchPublicLists(): Promise<SitemapUrl[]> {
  const rows = await fetchRows('user_lists?is_public=eq.true&select=id,updated_at&order=id');
  return rows.map((row) => ({
    loc: `${SITE_URL}/lists/${row.id}`,
    lastmod: row.updated_at?.split('T')[0],
    changefreq: 'weekly',
    priority: '0.5',
  }));
}

const toXml = (url: SitemapUrl) =>
  `<url><loc>${url.loc}</loc>${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}<changefreq>${url.changefreq}</changefreq><priority>${url.priority}</priority></url>`;

Deno.serve(async () => {
  const groups = await Promise.all([
    fetchTitles('movie'),
    fetchTitles('tv'),
    fetchArticles('blog_posts', 'blog', 'weekly'),
    fetchArticles('news_articles', 'news', 'monthly'),
    fetchPublicLists(),
  ]);
  const pages = STATIC_PAGES.map(([path, changefreq, priority]) => ({ loc: `${SITE_URL}${path}`, changefreq, priority }));
  const blogPosts = groups[2];
  if (blogPosts.length) pages.push({ loc: `${SITE_URL}/blog`, changefreq: 'daily', priority: '0.8' });
  const urls: SitemapUrl[] = [...pages, ...groups.flat()];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(toXml).join('\n')}\n</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
  });
});
