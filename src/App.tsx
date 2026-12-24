

import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProfileProvider } from "@/contexts/ProfileContext";
import { TrailerProvider } from "@/contexts/TrailerContext";
import { UserStateProvider } from "@/contexts/UserStateContext";
import { GlobalTrailerModal } from "@/components/GlobalTrailerModal";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { ScrollToTop } from "@/components/ScrollToTop";
import Index from "./pages/Index";
import { CookieConsent } from "@/components/CookieConsent";
import { SiteFooter } from "@/components/SiteFooter";

// The homepage ships in the main bundle; every other page is downloaded when first opened.
const Search = lazy(() => import("./pages/Search"));
const Movies = lazy(() => import("./pages/Movies"));
const TVShows = lazy(() => import("./pages/TVShows"));
const TVShowDetail = lazy(() => import("./pages/TVShowDetail"));
const SeasonDetail = lazy(() => import("./pages/SeasonDetail"));
const EpisodeDetail = lazy(() => import("./pages/EpisodeDetail"));
const TVShowReviews = lazy(() => import("./pages/TVShowReviews"));
const SeasonReviews = lazy(() => import("./pages/SeasonReviews"));
const MovieReviews = lazy(() => import("./pages/MovieReviews"));
const ActorDetail = lazy(() => import("./pages/ActorDetail"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const Collection = lazy(() => import("./pages/Collection"));
const Profile = lazy(() => import("./pages/Profile"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Genres = lazy(() => import("./pages/Genres"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Recommendations = lazy(() => import("./pages/Recommendations").then((m) => ({ default: m.Recommendations })));
const Members = lazy(() => import("./pages/Members"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Lists = lazy(() => import("./pages/Lists"));
const ListDetail = lazy(() => import("./pages/ListDetail"));
const Activity = lazy(() => import("./pages/Activity"));
const MyReviews = lazy(() => import("./pages/MyReviews"));
const Stats = lazy(() => import("./pages/Stats"));
const Achievements = lazy(() => import("./pages/Achievements"));
const CastCrew = lazy(() => import("./pages/CastCrew"));
const Wrapped = lazy(() => import("./pages/Wrapped"));
const Admin = lazy(() => import("./pages/Admin"));
const Pro = lazy(() => import("./pages/Pro"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const News = lazy(() => import("./pages/News"));
const NewsArticle = lazy(() => import("./pages/NewsArticle"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const MovieDetail = lazy(() => import("./pages/MovieDetail"));

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-label="Loading page">
    <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (newer React Query uses gcTime instead of cacheTime)
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ErrorBoundary>
            <AuthProvider>
              <ProfileProvider>
                <ErrorBoundary>
                  <UserStateProvider>
                    <TrailerProvider>
                      {/* Main app wrapper - prevents horizontal scroll on mobile */}
                      <div className="w-full max-w-full overflow-x-hidden">
                        <GlobalTrailerModal />
                        <BrowserRouter>
                          <ScrollToTop />
                          <Suspense fallback={<PageLoader />}>
                          <Routes>
                            <Route path="/" element={<Index />} />
                            <Route path="/search" element={<Search />} />
                            <Route path="/movies" element={<Movies />} />
                            <Route path="/tv-shows" element={<TVShows />} />
                            <Route path="/genres" element={<Genres />} />
                            <Route path="/movie/:id/reviews" element={<MovieReviews />} />
                            <Route path="/movie/:id/cast" element={<CastCrew />} />
                            <Route path="/movie/:id" element={<MovieDetail />} />
                            <Route path="/tv/:id/reviews" element={<TVShowReviews />} />
                            <Route path="/tv/:id/season/:seasonNumber/reviews" element={<SeasonReviews />} />
                            <Route path="/tv/:id/cast" element={<CastCrew />} />
                            <Route path="/tv/:id/season/:seasonNumber/episode/:episodeNumber" element={<EpisodeDetail />} />
                            <Route path="/tv/:id/season/:seasonNumber" element={<SeasonDetail />} />
                            <Route path="/tv/:id" element={<TVShowDetail />} />
                            <Route path="/actor/:id" element={<ActorDetail />} />
                            <Route path="/category/:category" element={<CategoryPage />} />
                            <Route path="/collection" element={<Collection />} />
                            <Route path="/notifications" element={<Notifications />} />
                            <Route path="/recommendations" element={<Recommendations />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/members" element={<Members />} />
                            <Route path="/user/:username" element={<UserProfile />} />
                            <Route path="/lists" element={<Lists />} />
                            <Route path="/lists/:id" element={<ListDetail />} />
                            <Route path="/activity" element={<Activity />} />
                            <Route path="/my-reviews" element={<MyReviews />} />
                            <Route path="/stats" element={<Stats />} />
                            <Route path="/achievements" element={<Achievements />} />
                            <Route path="/wrapped" element={<Wrapped />} />
                            <Route path="/admin" element={<Admin />} />
                            <Route path="/pro" element={<Pro />} />
                            <Route path="/blog" element={<Blog />} />
                            <Route path="/blog/:slug" element={<BlogArticle />} />
                            <Route path="/news" element={<News />} />
                            <Route path="/news/:slug" element={<NewsArticle />} />
                            <Route path="/auth" element={<Auth />} />
                            <Route path="/reset-password" element={<ResetPassword />} />
                            <Route path="/terms" element={<Terms />} />
                            <Route path="/privacy" element={<Privacy />} />
                            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                            <Route path="*" element={<NotFound />} />
                          </Routes>
                          </Suspense>
                          <SiteFooter />
                        </BrowserRouter>

                        <CookieConsent />
                        <Toaster />
                        <Sonner theme="dark" position="top-center" />
                      </div>
                    </TrailerProvider>
                  </UserStateProvider>
                </ErrorBoundary>
              </ProfileProvider>
            </AuthProvider>
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;

