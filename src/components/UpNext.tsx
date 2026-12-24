import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { Check, EyeOff, Loader2, Tv } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useUpNext, UpNextItem } from '@/hooks/useUpNext';
import { tmdbService } from '@/lib/tmdb';

const episodeLink = (item: UpNextItem) => `/tv/${item.tvId}/season/${item.season}/episode/${item.episode}`;

const whenLabel = (airDate: string | null) => {
  if (!airDate) return 'Date to be announced';
  const date = parseISO(airDate);
  const days = differenceInCalendarDays(date, new Date());
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return format(date, 'EEEE');
  return format(date, days < 300 ? 'EEE d MMM' : 'd MMM yyyy');
};

export const UpNext = () => {
  const { user } = useAuth();
  const { ready, upcoming, hasShows, isLoading, isError, markWatched, hideShow } = useUpNext();

  if (!user || isError) return null;

  return (
    <section aria-labelledby="up-next" className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4 md:px-6 md:pt-6">
      <h2 id="up-next" className="mb-3 font-cinematic text-xl tracking-wide text-foreground sm:text-2xl">UP NEXT</h2>

      {isLoading ? (
        <div className="flex gap-3 overflow-hidden">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-60 w-64 shrink-0 rounded-xl" />)}
        </div>
      ) : !hasShows ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Log an episode or add a show to your watchlist, and your next episode will be waiting here.
          </p>
          <Button asChild className="h-11 shrink-0"><Link to="/tv-shows"><Tv className="mr-2 h-4 w-4" />Find a show</Link></Button>
        </div>
      ) : ready.length === 0 && upcoming.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          You're up to date with everything. New episodes will appear here when they're announced.
        </p>
      ) : (
        <>
          {ready.length > 0 && (
            <ul className="-mx-3 flex snap-x gap-3 overflow-x-auto scroll-px-3 px-3 pb-2 scrollbar-hide sm:mx-0 sm:scroll-px-0 sm:px-0">
              {ready.map((item) => {
                const saving = markWatched.isPending && markWatched.variables?.tvId === item.tvId;
                return (
                  <li key={item.tvId} className="flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-card">
                    <Link to={episodeLink(item)} className="block">
                      <div className="aspect-video bg-muted">
                        <img
                          src={item.still || item.backdrop
                            ? tmdbService.getBackdropUrl(item.still || item.backdrop, 'w780')
                            : tmdbService.getPosterUrl(item.poster, 'w500')}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="px-3 pt-3">
                        <p className="truncate font-semibold text-foreground">{item.title}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          S{item.season} E{item.episode}{item.episodeName ? ` · ${item.episodeName}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {!item.started ? 'Not started' : item.remaining === 1 ? '1 episode left' : `${item.remaining} episodes left`}
                        </p>
                      </div>
                    </Link>
                    <div className="mt-auto flex gap-2 p-3">
                      <Button onClick={() => markWatched.mutate(item)} disabled={markWatched.isPending} className="h-11 flex-1">
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                        Watched
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => hideShow(item)}
                        aria-label={`Hide ${item.title} from Up Next`}
                        title="Hide from Up Next"
                        className="h-11 w-11 shrink-0 p-0"
                      >
                        <EyeOff className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {upcoming.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-foreground">Coming soon</h3>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.slice(0, 6).map((item) => (
                  <li key={item.tvId}>
                    <Link to={`/tv/${item.tvId}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-2 hover:bg-muted">
                      <img src={tmdbService.getPosterUrl(item.poster, 'w300')} alt="" loading="lazy" className="h-14 w-10 rounded object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{item.title}</span>
                        <span className="block text-xs text-muted-foreground">S{item.season} E{item.episode}</span>
                      </span>
                      <span className="shrink-0 pr-1 text-sm text-cinema-gold">{whenLabel(item.airDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
};
