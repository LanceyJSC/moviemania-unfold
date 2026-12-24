// Gives every film, show, person, story and list its own title, description and picture when a link is
// shared or read by a search engine. If anything goes wrong the normal page is served unchanged.
const SITE = 'https://sceneburn.com';
const TMDB_KEY = '8265bd1679663a7ea12ac168da84d2e8'; // the same public key the website uses in the browser
const SUPABASE_URL = 'https://bkshwokzfkoueeglrsda.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2XY1nYc8rA545Lfr4nfJ1w_mJIobswC'; // public
const LOOKUP_TIMEOUT = 2500;

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const shorten = (text, max = 200) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
};

const getJson = async (url, headers = {}) => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(LOOKUP_TIMEOUT) });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response.json();
};
const tmdb = (path) => getJson(`https://api.themoviedb.org/3/${path}?api_key=${TMDB_KEY}`);
const table = async (query) => (await getJson(`${SUPABASE_URL}/rest/v1/${query}`, { apikey: SUPABASE_KEY }))[0];

const picture = (wide, tall) => {
  if (wide) return { url: `https://image.tmdb.org/t/p/w1280${wide}`, width: 1280, height: 720, wide: true };
  if (tall) return { url: `https://image.tmdb.org/t/p/w500${tall}`, width: 500, height: 750, wide: false };
  return null;
};

export async function describe(pathname) {
  let match = pathname.match(/^\/(movie|tv)\/(\d+)(?:\/season\/(\d+)(?:\/episode\/(\d+))?)?(?:\/|$)/);
  if (match) {
    const [, kind, id, season, episode] = match;
    const item = await tmdb(`${kind}/${id}`);
    const name = item.title || item.name;
    const year = (item.release_date || item.first_air_date || '').slice(0, 4);
    const part = season ? `, Season ${season}${episode ? ` Episode ${episode}` : ''}` : '';
    return {
      title: `${name}${part}${year && !part ? ` (${year})` : ''} - SceneBurn`,
      description: shorten(item.overview) || `Track, rate and review ${name} on SceneBurn.`,
      image: picture(item.backdrop_path, item.poster_path),
      type: kind === 'tv' ? 'video.tv_show' : 'video.movie',
    };
  }
  match = pathname.match(/^\/actor\/(\d+)\/?$/);
  if (match) {
    const person = await tmdb(`person/${match[1]}`);
    return {
      title: `${person.name} - SceneBurn`,
      description: shorten(person.biography) || `Films and TV shows with ${person.name}.`,
      image: picture(null, person.profile_path),
      type: 'profile',
    };
  }
  match = pathname.match(/^\/(news|blog)\/([^/]+)\/?$/);
  if (match) {
    const source = match[1] === 'news' ? 'news_articles' : 'blog_posts';
    const slug = encodeURIComponent(decodeURIComponent(match[2]));
    const story = await table(`${source}?slug=eq.${slug}&status=eq.published&select=title,excerpt,featured_image`);
    if (!story) return null;
    return {
      title: `${story.title} | SceneBurn`,
      description: shorten(story.excerpt || story.title),
      image: /^https:\/\//.test(story.featured_image || '') ? { url: story.featured_image, wide: true } : null,
      type: 'article',
    };
  }
  match = pathname.match(/^\/lists\/([0-9a-f-]{36})\/?$/i);
  if (match) {
    const list = await table(`user_lists?id=eq.${match[1]}&is_public=eq.true&select=name,description`);
    if (!list) return null;
    return {
      title: `${list.name} - SceneBurn`,
      description: shorten(list.description) || `${list.name}, a film and TV list on SceneBurn.`,
      image: null,
      type: 'website',
    };
  }
  return null;
}

export function applyPreview(html, page, pathname) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const url = escapeHtml(SITE + pathname.replace(/\/$/, ''));
  const image = page.image || { url: `${SITE}/og-image.jpg`, width: 1200, height: 630, wide: true };
  const meta = (kind, name, content) => `<meta ${kind}="${name}" data-rh="true" content="${content}" />`;
  // data-rh marks the tags the app itself swaps as you move between pages
  const tags = [
    `<title>${title}</title>`,
    `<link rel="canonical" data-rh="true" href="${url}" />`,
    meta('name', 'description', description),
    meta('property', 'og:site_name', 'SceneBurn'),
    meta('property', 'og:type', page.type),
    meta('property', 'og:url', url),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:image', escapeHtml(image.url)),
    ...(image.width ? [meta('property', 'og:image:width', image.width), meta('property', 'og:image:height', image.height)] : []),
    meta('name', 'twitter:card', image.wide ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', escapeHtml(image.url)),
  ].join('\n    ');
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<(?:meta|link)\b[^>]*\bdata-rh="true"[^>]*>\s*/g, '')
    .replace('</head>', () => `  ${tags}\n  </head>`);
}

export default async (request, context) => {
  const { pathname } = new URL(request.url);
  if (request.method !== 'GET') return;
  const lookup = describe(pathname).catch((error) => {
    console.error(`No preview for ${pathname}:`, error.message);
    return null;
  });
  const response = await context.next({ sendConditionalRequest: false });
  const page = await lookup;
  if (!page || response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('Netlify-CDN-Cache-Control', 'public, s-maxage=86400');
  return new Response(applyPreview(await response.text(), page, pathname), { status: 200, headers });
};

export const config = {
  path: ['/movie/*', '/tv/*', '/actor/*', '/news/*', '/blog/*', '/lists/*'],
  cache: 'manual',
  onError: 'bypass',
};
