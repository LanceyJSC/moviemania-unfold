import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://sceneburn.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/xml',
  'Cache-Control': 'public, max-age=3600',
};

const SITE_URL = 'https://sceneburn.com';
const TMDB_API_KEY = Deno.env.get('TMDB_API_KEY') || Deno.env.get('VITE_TMDB_API_KEY')
  || '8265bd1679663a7ea12ac168da84d2e8'; // same public key the website uses
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
}

async function fetchTMDBMovies(): Promise<SitemapUrl[]> {
  if (!TMDB_API_KEY) {
    console.log('No TMDB API key, skipping movie fetch');
    return [];
  }

  const urls: SitemapUrl[] = [];

  try {
    // Fetch multiple pages of popular movies
    for (let page = 1; page <= 5; page++) {
      const response = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&page=${page}`
      );
      const data = await response.json();
      
      for (const movie of data.results || []) {
        urls.push({
          loc: `${SITE_URL}/movie/${movie.id}`,
          changefreq: 'weekly',
          priority: '0.8'
        });
      }
    }

    // Also fetch trending movies
    const trendingResponse = await fetch(
      `https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_API_KEY}`
    );
    const trendingData = await trendingResponse.json();
    
    for (const movie of trendingData.results || []) {
      // Avoid duplicates
      if (!urls.some(u => u.loc === `${SITE_URL}/movie/${movie.id}`)) {
        urls.push({
          loc: `${SITE_URL}/movie/${movie.id}`,
          changefreq: 'daily',
          priority: '0.9'
        });
      }
    }
  } catch (error) {
    console.error('Error fetching movies from TMDB:', error);
  }

  return urls;
}

async function fetchTMDBTVShows(): Promise<SitemapUrl[]> {
  if (!TMDB_API_KEY) {
    console.log('No TMDB API key, skipping TV show fetch');
    return [];
  }

  const urls: SitemapUrl[] = [];

  try {
    // Fetch multiple pages of popular TV shows
    for (let page = 1; page <= 5; page++) {
      const response = await fetch(
        `https://api.themoviedb.org/3/tv/popular?api_key=${TMDB_API_KEY}&page=${page}`
      );
      const data = await response.json();
      
      for (const show of data.results || []) {
        urls.push({
          loc: `${SITE_URL}/tv/${show.id}`,
          changefreq: 'weekly',
          priority: '0.8'
        });
      }
    }

    // Also fetch trending TV shows
    const trendingResponse = await fetch(
      `https://api.themoviedb.org/3/trending/tv/week?api_key=${TMDB_API_KEY}`
    );
    const trendingData = await trendingResponse.json();
    
    for (const show of trendingData.results || []) {
      if (!urls.some(u => u.loc === `${SITE_URL}/tv/${show.id}`)) {
        urls.push({
          loc: `${SITE_URL}/tv/${show.id}`,
          changefreq: 'daily',
          priority: '0.9'
        });
      }
    }
  } catch (error) {
    console.error('Error fetching TV shows from TMDB:', error);
  }

  return urls;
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

async function fetchArticles(table: 'blog_posts' | 'news_articles', section: 'blog' | 'news'): Promise<SitemapUrl[]> {
  const rows = await fetchRows(`${table}?status=eq.published&select=slug,published_at,updated_at&order=published_at.desc,id`);
  return rows.map((row) => ({
    loc: `${SITE_URL}/${section}/${encodeURIComponent(row.slug)}`,
    lastmod: (row.updated_at || row.published_at)?.split('T')[0],
    changefreq: section === 'news' ? 'monthly' : 'weekly',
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

function generateSitemapXML(urls: SitemapUrl[]): string {
  const urlEntries = urls.map(url => `
  <url>
    <loc>${url.loc}</loc>
    ${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}
    ${url.changefreq ? `<changefreq>${url.changefreq}</changefreq>` : ''}
    ${url.priority ? `<priority>${url.priority}</priority>` : ''}
  </url>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Static Pages -->
  <url>
    <loc>${SITE_URL}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/movies</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/tv-shows</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/search</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/genres</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${SITE_URL}/blog</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/lists</loc>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${SITE_URL}/pro</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${SITE_URL}/news</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/members</loc>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>
  ${urlEntries}
</urlset>`;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('Generating sitemap...');

    // Fetch all URLs in parallel
    const [movieUrls, tvUrls, blogUrls, newsUrls, listUrls] = await Promise.all([
      fetchTMDBMovies(),
      fetchTMDBTVShows(),
      fetchArticles('blog_posts', 'blog'),
      fetchArticles('news_articles', 'news'),
      fetchPublicLists()
    ]);

    console.log(`Found ${movieUrls.length} movies, ${tvUrls.length} TV shows, ${blogUrls.length} blog posts, ${newsUrls.length} news articles, ${listUrls.length} lists`);

    // Combine all URLs
    const allUrls = [...movieUrls, ...tvUrls, ...blogUrls, ...newsUrls, ...listUrls];

    // Generate XML
    const xml = generateSitemapXML(allUrls);

    return new Response(xml, {
      headers: corsHeaders,
      status: 200
    });
  } catch (error) {
    console.error('Error generating sitemap:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate sitemap' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        status: 500
      }
    );
  }
});
