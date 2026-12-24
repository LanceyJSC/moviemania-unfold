import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { loadWatchStats } from '@/lib/loadWatchStats';

interface UserStats {
  id: string;
  user_id: string;
  total_movies_watched: number;
  total_tv_shows_watched: number;
  total_hours_watched: number;
  total_tv_hours_watched: number;
  total_ratings: number;
  average_rating: number;
  favorite_genres: string[];
  watching_streak: number;
  last_activity_date: string;
  level: number;
  experience_points: number;
  created_at: string;
  updated_at: string;
}

export const useUserStats = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const recalculated = useRef<{ userId: string; totals: Partial<UserStats> } | null>(null);

  const fetchUserStats = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      let { data: existingStats, error } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!existingStats) {
        const { data: newStats, error: createError } = await supabase
          .from('user_stats')
          .upsert({
            user_id: user.id,
            total_movies_watched: 0,
            total_tv_shows_watched: 0,
            total_hours_watched: 0,
            total_tv_hours_watched: 0,
            experience_points: 0,
            level: 1
          })
          .select()
          .single();

        if (createError) throw createError;
        existingStats = newStats;
      }

      // Fresh totals may already have been worked out while this was loading
      const latest = recalculated.current;
      setStats(latest?.userId === user.id ? { ...existingStats, ...latest.totals } : existingStats);
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchUserStats();
    } else {
      setStats(null);
      setLoading(false);
    }
  }, [user, fetchUserStats]);

  const recalculateStats = useCallback(async () => {
    if (!user) return;

    try {
      const { totals } = await loadWatchStats(user.id);
      const updates = {
        total_movies_watched: totals.movies,
        total_tv_shows_watched: totals.shows,
        total_hours_watched: totals.movieHours,
        total_tv_hours_watched: totals.tvHours,
        total_ratings: totals.ratingCount,
        average_rating: totals.averageRating,
        watching_streak: totals.streak,
        experience_points: totals.points,
        level: totals.level,
        last_activity_date: new Date().toISOString()
      };
      recalculated.current = { userId: user.id, totals: updates };
      setStats(prev => prev ? { ...prev, ...updates } : prev);

      const { error } = await supabase
        .from('user_stats')
        .update(updates)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error recalculating stats:', error);
    }
  }, [user]);

  const updateStats = async (updates: Partial<UserStats>) => {
    if (!user || !stats) return;

    try {
      const { error } = await supabase
        .from('user_stats')
        .update(updates)
        .eq('user_id', user.id);

      if (error) throw error;

      setStats(prev => prev ? { ...prev, ...updates } : null);
    } catch (error) {
      console.error('Error updating user stats:', error);
      toast.error('Failed to update statistics');
    }
  };

  return {
    stats,
    loading,
    updateStats,
    recalculateStats,
    refetch: fetchUserStats
  };
};
