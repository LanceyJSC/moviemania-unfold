import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Tv } from 'lucide-react';
import { tmdbService } from '@/lib/tmdb';

interface WatchProvidersProps {
  mediaId: number;
  mediaType: 'movie' | 'tv';
}

const REGION = 'GB';

export const WatchProviders = ({ mediaId, mediaType }: WatchProvidersProps) => {
  const { data } = useQuery({
    queryKey: ['watch-providers', mediaType, mediaId],
    queryFn: () => mediaType === 'movie' ? tmdbService.getMovieWatchProviders(mediaId) : tmdbService.getTVWatchProviders(mediaId),
  });

  if (!data) return null;
  const uk = data.results?.[REGION];
  const groups = [
    { label: 'Stream', items: [...(uk?.flatrate || []), ...(uk?.free || [])] },
    { label: 'Rent', items: uk?.rent || [] },
    { label: 'Buy', items: uk?.buy || [] },
  ]
    .map((group) => ({ ...group, items: [...new Map(group.items.map((p) => [p.provider_id, p])).values()].slice(0, 6) }))
    .filter((group) => group.items.length > 0);

  return (
    <section className="mb-6 rounded-lg border border-border bg-card p-4" aria-labelledby="where-to-watch">
      <div className="flex items-center justify-between gap-3">
        <h2 id="where-to-watch" className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Tv className="h-4 w-4 text-cinema-gold" aria-hidden />
          Where to watch in the UK
        </h2>
        {uk?.link && (
          <a href={uk.link} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm text-cinema-gold hover:underline">
            See options <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Not on any UK service we know of yet.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">
          {groups.map((group) => (
            <div key={group.label}>
              <h3 className="mb-2 text-xs text-muted-foreground">{group.label}</h3>
              <ul className="flex flex-wrap gap-2">
                {group.items.map((provider) => (
                  <li key={provider.provider_id}>
                    <img
                      src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                      alt={provider.provider_name}
                      title={provider.provider_name}
                      loading="lazy"
                      className="h-11 w-11 rounded-lg border border-border object-cover"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Streaming information from JustWatch.</p>
    </section>
  );
};
