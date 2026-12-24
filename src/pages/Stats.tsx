import { tmdbService } from "@/lib/tmdb";
import { useState, useEffect } from "react";
import { ArrowLeft, Film, Tv, Clock, Star, TrendingUp, Calendar, Award, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Navigation } from "@/components/Navigation";
import { DesktopHeader } from "@/components/DesktopHeader";
import { MobileHeader } from "@/components/MobileHeader";
import { TasteProfileCard } from "@/components/TasteProfileCard";
import { TasteInsightsSection } from "@/components/TasteInsightsSection";
import { ProUpgradeModal } from "@/components/ProUpgradeModal";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { useTasteProfile } from "@/hooks/useTasteProfile";
import { loadWatchStats } from "@/lib/loadWatchStats";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Area, AreaChart
} from "recharts";
import { format, subMonths, startOfMonth } from "date-fns";

interface MonthlyData {
  month: string;
  movies: number;
  tvShows: number;
  hours: number;
}

interface GenreData {
  name: string;
  value: number;
  color: string;
}

interface RatingData {
  rating: number;
  count: number;
}

const GENRE_COLORS = [
  '#E50914', '#FFD700', '#00D4FF', '#FF6B6B', '#4ECDC4',
  '#9B59B6', '#3498DB', '#E74C3C', '#2ECC71', '#F39C12'
];

export const Stats = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isProUser } = useSubscription();
  const { profile: tasteProfile, loading: tasteLoading, error: tasteError } = useTasteProfile();
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [genreData, setGenreData] = useState<GenreData[]>([]);
  const [ratingDistribution, setRatingDistribution] = useState<RatingData[]>([]);
  const [totalStats, setTotalStats] = useState({
    movies: 0,
    tvShows: 0,
    totalHours: 0,
    avgRating: 0,
    streak: 0,
    reviewsWritten: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showProModal, setShowProModal] = useState(false);

  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user]);

  const loadStats = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      const { movieDiary, tvDiary, ratings: allRatings, reviewCount, totals } = await loadWatchStats(user.id);
      const ratings = allRatings.filter((r) => r.rating);

      // Last 6 months, keyed by year as well so last December isn't added to this one
      const monthly = new Map<string, MonthlyData>();
      for (let i = 5; i >= 0; i--) {
        const date = subMonths(startOfMonth(new Date()), i);
        monthly.set(format(date, 'yyyy-MM'), { month: format(date, 'MMM'), movies: 0, tvShows: 0, hours: 0 });
      }
      const addTo = (date: string | null, kind: 'movies' | 'tvShows', minutes: number) => {
        const month = date && monthly.get(date.slice(0, 7));
        if (!month) return;
        month[kind] += 1;
        month.hours += minutes / 60;
      };
      movieDiary.forEach((m) => addTo(m.watched_date, 'movies', m.runtime || 120));
      tvDiary.forEach((e) => addTo(e.watched_date, 'tvShows', e.runtime || 45));
      const inDiary = new Set(movieDiary.map((m) => m.movie_id));
      allRatings
        .filter((r) => r.media_type !== 'tv' && !inDiary.has(r.movie_id))
        .forEach((r) => addTo(r.created_at, 'movies', 120));
      const monthlyArray = [...monthly.values()].map((m) => ({ ...m, hours: Math.round(m.hours) }));

      setMonthlyData(monthlyArray);

      // Count the real genres of the most recent titles
      const recent = ratings.slice(0, 60);
      const details = await Promise.allSettled(
        recent.map((r) => r.media_type === 'tv' ? tmdbService.getTVShowDetails(r.movie_id) : tmdbService.getMovieDetails(r.movie_id))
      );
      const genreCounts = new Map<string, number>();
      details.forEach((result) => {
        if (result.status !== 'fulfilled') return;
        result.value.genres?.forEach((g) => genreCounts.set(g.name, (genreCounts.get(g.name) || 0) + 1));
      });
      setGenreData(
        [...genreCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([name, value], index) => ({ name, value, color: GENRE_COLORS[index % GENRE_COLORS.length] }))
      );

      setRatingDistribution(
        [1, 2, 3, 4, 5].map((rating) => ({ rating, count: ratings.filter((r) => Math.round(r.rating!) === rating).length }))
      );

      setTotalStats({
        movies: totals.movies,
        tvShows: totals.episodes,
        totalHours: totals.movieHours + totals.tvHours,
        avgRating: totals.averageRating,
        streak: totals.streak,
        reviewsWritten: reviewCount
      });

    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-32 md:pb-12">
        <DesktopHeader />
        <MobileHeader title="Stats" />
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
          <Card className="bg-card border-border">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">
                <Link to="/auth" className="text-cinema-gold hover:underline">Sign in</Link> to view your stats.
              </p>
            </CardContent>
          </Card>
        </div>
        <Navigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32 md:pb-12">
      <DesktopHeader />
      <MobileHeader title="Your Stats" />
      
      <div className="container mx-auto px-4 py-6 space-y-6">
        <h2 className="text-sm font-semibold text-muted-foreground">All time</h2>
        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-gradient-to-br from-cinema-red/20 to-cinema-red/5 border-cinema-red/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Film className="h-4 w-4 text-cinema-red" />
                <span className="text-xs text-muted-foreground">Movies</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{totalStats.movies}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 border-blue-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Tv className="h-4 w-4 text-blue-500" />
                <span className="text-xs text-muted-foreground">Episodes</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{totalStats.tvShows}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-cinema-gold/20 to-cinema-gold/5 border-cinema-gold/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-cinema-gold" />
                <span className="text-xs text-muted-foreground">Hours</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{totalStats.totalHours}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-500/20 to-green-500/5 border-green-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Star className="h-4 w-4 text-green-500" />
                <span className="text-xs text-muted-foreground">Avg Rating</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{totalStats.avgRating || '-'}</p>
            </CardContent>
          </Card>
        </div>

        {/* Streak and Reviews */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-card border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Current Streak</p>
                <p className="text-xl font-bold text-foreground">{totalStats.streak} {totalStats.streak === 1 ? 'day' : 'days'}</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-card border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Award className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Reviews</p>
                <p className="text-xl font-bold text-foreground">{totalStats.reviewsWritten}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="taste" className="w-full">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="taste" className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Taste</span>
            </TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="genres">Genres</TabsTrigger>
            <TabsTrigger value="ratings">Ratings</TabsTrigger>
          </TabsList>

          <TabsContent value="taste" className="mt-4 space-y-4">
            <TasteProfileCard 
              profile={tasteProfile}
              loading={tasteLoading}
              error={tasteError}
              isProUser={isProUser}
              onUpgradeClick={() => setShowProModal(true)}
            />
            <TasteInsightsSection
              profile={tasteProfile}
              loading={tasteLoading}
              isProUser={isProUser}
              onUpgradeClick={() => setShowProModal(true)}
            />
          </TabsContent>

          <TabsContent value="activity" className="mt-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Last 6 months</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyData}>
                      <defs>
                        <linearGradient id="movieGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#E50914" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#E50914" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="tvGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis 
                        dataKey="month" 
                        axisLine={false} 
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="movies" 
                        stroke="#E50914" 
                        fill="url(#movieGradient)"
                        strokeWidth={2}
                        name="Movies"
                      />
                      <Area 
                        type="monotone" 
                        dataKey="tvShows" 
                        stroke="#3B82F6" 
                        fill="url(#tvGradient)"
                        strokeWidth={2}
                        name="TV Episodes"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-cinema-red" />
                    <span className="text-xs text-muted-foreground">Movies</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                    <span className="text-xs text-muted-foreground">TV Episodes</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="genres" className="mt-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Genre Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {genreData.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">Rate a few titles to see your top genres.</p>
                ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genreData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {genreData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                )}
                <div className="flex flex-wrap justify-center gap-3 mt-4">
                  {genreData.map((genre, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: genre.color }}
                      />
                      <span className="text-xs text-muted-foreground">{genre.name} ({genre.value})</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ratings" className="mt-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Rating Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratingDistribution}>
                      <XAxis 
                        dataKey="rating" 
                        axisLine={false} 
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`${value} ratings`, 'Count']}
                      />
                      <Bar 
                        dataKey="count" 
                        fill="#FFD700"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Link to Achievements */}
        <Link to="/achievements">
          <Card className="bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-cinema-gold/20 border-purple-500/30 hover:border-purple-500/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <Award className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Achievements</p>
                  <p className="text-xs text-muted-foreground">View your badges and milestones</p>
                </div>
              </div>
              <ArrowLeft className="h-5 w-5 rotate-180 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
      </div>

      <ProUpgradeModal
        isOpen={showProModal}
        onClose={() => setShowProModal(false)}
        feature="Taste Profile"
        description="Get personalized insights from your ratings including your genre DNA, rating style, favorite actors/directors, and more."
      />

      <Navigation />
    </div>
  );
};

export default Stats;
