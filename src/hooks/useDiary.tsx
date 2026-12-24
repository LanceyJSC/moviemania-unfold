import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAll } from '@/lib/fetchAll';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface MovieDiaryEntry {
  id: string;
  user_id: string;
  movie_id: number;
  movie_title: string;
  movie_poster: string | null;
  watched_date: string;
  notes: string | null;
  rating: number | null;
  runtime?: number | null;
  created_at: string;
}

export interface TVDiaryEntry {
  id: string;
  user_id: string;
  tv_id: number;
  tv_title: string;
  tv_poster: string | null;
  season_number: number | null;
  episode_number: number | null;
  watched_date: string;
  notes: string | null;
  rating: number | null;
  runtime?: number | null;
  created_at: string;
}

export const useDiary = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const movieDiaryQuery = useQuery({
    queryKey: ['movie-diary', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return fetchAll<MovieDiaryEntry>((from, to) => supabase
        .from('movie_diary')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to));
    },
    enabled: !!user?.id,
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const tvDiaryQuery = useQuery({
    queryKey: ['tv-diary', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return fetchAll<TVDiaryEntry>((from, to) => supabase
        .from('tv_diary')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to));
    },
    enabled: !!user?.id,
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const addMovieDiaryEntry = useMutation({
    mutationFn: async (entry: Omit<MovieDiaryEntry, 'id' | 'user_id' | 'created_at'>) => {
      if (!user?.id) throw new Error('Not authenticated');
      
      // Check if entry already exists for this movie
      const { data: existing } = await supabase
        .from('movie_diary')
        .select('id')
        .eq('user_id', user.id)
        .eq('movie_id', entry.movie_id)
        .maybeSingle();

      if (existing) {
        // Update existing entry
        const { data, error } = await supabase
          .from('movie_diary')
          .update({
            watched_date: entry.watched_date,
            rating: entry.rating,
            notes: entry.notes,
            runtime: entry.runtime,
            movie_poster: entry.movie_poster,
            movie_title: entry.movie_title
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        // Create new entry
        const { data, error } = await supabase
          .from('movie_diary')
          .insert({ ...entry, user_id: user.id })
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
    },
    onError: (error) => {
      toast.error('Failed to save diary entry');
      console.error(error);
    },
  });

  const addTVDiaryEntry = useMutation({
    mutationFn: async (entry: Omit<TVDiaryEntry, 'id' | 'user_id' | 'created_at'>) => {
      if (!user?.id) throw new Error('Not authenticated');
      
      // Build query to check for existing entry
      let query = supabase
        .from('tv_diary')
        .select('id')
        .eq('user_id', user.id)
        .eq('tv_id', entry.tv_id);
      
      // Handle null season/episode numbers
      if (entry.season_number === null) {
        query = query.is('season_number', null);
      } else {
        query = query.eq('season_number', entry.season_number);
      }
      
      if (entry.episode_number === null) {
        query = query.is('episode_number', null);
      } else {
        query = query.eq('episode_number', entry.episode_number);
      }

      const { data: existing } = await query.maybeSingle();

      if (existing) {
        // Update existing entry
        const { data, error } = await supabase
          .from('tv_diary')
          .update({
            watched_date: entry.watched_date,
            rating: entry.rating,
            notes: entry.notes,
            runtime: entry.runtime,
            tv_poster: entry.tv_poster,
            tv_title: entry.tv_title
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        // Create new entry
        const { data, error } = await supabase
          .from('tv_diary')
          .insert({ ...entry, user_id: user.id })
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
    },
    onError: (error) => {
      toast.error('Failed to save diary entry');
      console.error(error);
    },
  });

  const updateMovieDiaryEntry = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MovieDiaryEntry> & { id: string }) => {
      const { data, error } = await supabase
        .from('movie_diary')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
    },
  });

  const updateTVDiaryEntry = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<TVDiaryEntry> & { id: string }) => {
      const { data, error } = await supabase
        .from('tv_diary')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
    },
  });

  const deleteMovieDiaryEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('movie_diary')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
    },
  });

  const deleteTVDiaryEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('tv_diary')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
    },
  });

  const refetchTVDiary = () => {
    queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
  };

  const refetchMovieDiary = () => {
    queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
  };

  const refetchAll = () => {
    queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
    queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
  };

  return {
    movieDiary: movieDiaryQuery.data || [],
    tvDiary: tvDiaryQuery.data || [],
    isLoading: movieDiaryQuery.isLoading || tvDiaryQuery.isLoading,
    addMovieDiaryEntry,
    addTVDiaryEntry,
    updateMovieDiaryEntry,
    updateTVDiaryEntry,
    deleteMovieDiaryEntry,
    deleteTVDiaryEntry,
    refetchTVDiary,
    refetchMovieDiary,
    refetchAll,
  };
};
