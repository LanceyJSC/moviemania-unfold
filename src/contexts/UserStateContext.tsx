import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

export type MediaType = 'movie' | 'tv';

// A film and a show can share the same TMDB number, so everything is stored as "movie:123" or "tv:123"
const keyOf = (id: number, mediaType: string | null = 'movie') => `${mediaType === 'tv' ? 'tv' : 'movie'}:${id}`;

// Supabase returns errors instead of throwing them; this makes a failed save reach the catch block
const must = async (query: PromiseLike<{ error: unknown }>) => {
  const { error } = await query;
  if (error) throw error;
};

export interface UserState {
  likedMovies: string[];
  watchlist: string[];
  ratings: Record<string, number>;
  watchedItems: string[];
}

const defaultUserState: UserState = {
  likedMovies: [],
  watchlist: [],
  ratings: {},
  watchedItems: []
};

interface UserStateContextType {
  userState: UserState;
  isLoading: boolean;
  toggleLike: (movieId: number, movieTitle: string, moviePoster?: string, mediaType?: MediaType) => Promise<void>;
  toggleWatchlist: (movieId: number, movieTitle: string, moviePoster?: string, mediaType?: MediaType) => Promise<void>;
  setRating: (movieId: number, rating: number, movieTitle: string, moviePoster?: string, mediaType?: MediaType) => Promise<void>;
  markAsWatched: (movieId: number, movieTitle: string, moviePoster?: string, mediaType?: MediaType) => Promise<void>;
  isLiked: (movieId: number, mediaType?: MediaType) => boolean;
  isInWatchlist: (movieId: number, mediaType?: MediaType) => boolean;
  isWatched: (movieId: number, mediaType?: MediaType) => boolean;
  getRating: (movieId: number, mediaType?: MediaType) => number;
  updateRatingLocally: (movieId: number, rating: number, mediaType?: MediaType) => void;
  refetch: () => Promise<void>;
}

const UserStateContext = createContext<UserStateContextType | undefined>(undefined);

export const useUserStateContext = () => {
  const context = useContext(UserStateContext);
  if (context === undefined) {
    throw new Error('useUserStateContext must be used within a UserStateProvider');
  }
  return context;
};

export const UserStateProvider = ({ children }: { children: ReactNode }) => {
  const { user, session } = useAuth();
  const queryClient = useQueryClient();
  const [userState, setUserState] = useState<UserState>(defaultUserState);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (session?.user) {
      loadUserData();
    } else {
      setUserState(defaultUserState);
    }
  }, [session?.user?.id]);

  const loadUserData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const { data: enhancedData } = await supabase
        .from('enhanced_watchlist_items')
        .select('movie_id, media_type')
        .eq('user_id', user.id);

      const { data: watchlistData } = await supabase
        .from('watchlist')
        .select('movie_id, media_type, list_type')
        .eq('user_id', user.id);

      const { data: ratingsData } = await supabase
        .from('ratings')
        .select('movie_id, media_type, rating')
        .eq('user_id', user.id);

      const { data: userRatingsData } = await supabase
        .from('user_ratings')
        .select('movie_id, media_type')
        .eq('user_id', user.id);

      const likedMovies = watchlistData
        ?.filter(item => item.list_type === 'liked')
        .map(item => keyOf(item.movie_id, item.media_type)) || [];
      
      const ratings = ratingsData?.reduce((acc, item) => {
        acc[keyOf(item.movie_id, item.media_type)] = item.rating;
        return acc;
      }, {} as Record<string, number>) || {};

      const watchedItems = userRatingsData?.map(item => keyOf(item.movie_id, item.media_type)) || [];

      // Filter watchlist to exclude items already marked as watched (prevents desync)
      const watchedSet = new Set(watchedItems);
      const watchlist = enhancedData
        ?.map(item => keyOf(item.movie_id, item.media_type))
        .filter(id => !watchedSet.has(id)) || [];


      setUserState({
        likedMovies,
        watchlist,
        ratings,
        watchedItems
      });
    } catch (error) {
      console.error('Error loading user data:', error);
      toast.error('Failed to load your data');
    } finally {
      setIsLoading(false);
    }
  };

  const logActivity = async (
    activityType: string,
    movie: { id: number; title: string; poster?: string },
    metadata?: any
  ) => {
    if (!user) return;
    
    try {
      await supabase.from('activity_feed').insert({
        user_id: user.id,
        activity_type: activityType,
        movie_id: movie.id,
        movie_title: movie.title,
        movie_poster: movie.poster,
        metadata
      });
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const toggleLike = async (movieId: number, movieTitle: string, moviePoster?: string, mediaType: MediaType = 'movie') => {
    const key = keyOf(movieId, mediaType);
    if (!user) {
      toast.error('Please sign in to like');
      return;
    }

    const isLiked = userState.likedMovies.includes(key);
    
    try {
      if (isLiked) {
        await must(supabase
          .from('watchlist')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType)
          .eq('list_type', 'liked'));
        
        setUserState(prev => ({
          ...prev,
          likedMovies: prev.likedMovies.filter(id => id !== key)
        }));
      } else {
        await must(supabase
          .from('watchlist')
          .insert({
            user_id: user.id,
            movie_id: movieId,
            movie_title: movieTitle,
            movie_poster: moviePoster,
            list_type: 'liked',
            media_type: mediaType
          }));
        
        setUserState(prev => ({
          ...prev,
          likedMovies: [...prev.likedMovies, key]
        }));
        
        await logActivity('liked', { id: movieId, title: movieTitle, poster: moviePoster }, { media_type: mediaType });
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update favorites');
    }
  };

  const toggleWatchlist = async (movieId: number, movieTitle: string, moviePoster?: string, mediaType: MediaType = 'movie') => {
    const key = keyOf(movieId, mediaType);
    if (!user) {
      toast.error('Please sign in to add to watchlist');
      return;
    }

    const isInWatchlist = userState.watchlist.includes(key);
    
    try {
      if (isInWatchlist) {
        await must(supabase
          .from('enhanced_watchlist_items')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));
        
        setUserState(prev => ({
          ...prev,
          watchlist: prev.watchlist.filter(id => id !== key)
        }));
      } else {
        await must(supabase
          .from('enhanced_watchlist_items')
          .insert({
            user_id: user.id,
            movie_id: movieId,
            movie_title: movieTitle,
            movie_poster: moviePoster,
            priority: 'medium',
            mood_tags: [],
            media_type: mediaType
          }));
        
        setUserState(prev => ({
          ...prev,
          watchlist: [...prev.watchlist, key]
        }));
        
        await logActivity('listed', { id: movieId, title: movieTitle, poster: moviePoster }, { media_type: mediaType });
      }
    } catch (error) {
      console.error('Error toggling watchlist:', error);
      toast.error('Failed to update watchlist');
    }
  };

  const setRating = async (movieId: number, rating: number, movieTitle: string, moviePoster?: string, mediaType: MediaType = 'movie') => {
    const key = keyOf(movieId, mediaType);
    if (!user) {
      toast.error('Please sign in to rate');
      return;
    }

    try {
      // If rating is 0, remove the rating
      if (rating === 0) {
        await must(supabase
          .from('ratings')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));

        await must(supabase
          .from('user_ratings')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));

        setUserState(prev => {
          const newRatings = { ...prev.ratings };
          delete newRatings[key];
          return { 
            ...prev, 
            ratings: newRatings,
            watchedItems: prev.watchedItems.filter(id => id !== key)
          };
        });
        
        // Invalidate the average rating query so it updates immediately when cleared
        queryClient.invalidateQueries({ queryKey: ['average-user-rating', movieId, mediaType] });
      } else {
        await must(supabase
          .from('ratings')
          .upsert({
            user_id: user.id,
            movie_id: movieId,
            movie_title: movieTitle,
            rating: rating,
            media_type: mediaType
          }, { onConflict: 'user_id,movie_id,media_type' }));

        await must(supabase
          .from('user_ratings')
          .upsert({
            user_id: user.id,
            movie_id: movieId,
            movie_title: movieTitle,
            movie_poster: moviePoster,
            rating: rating,
            media_type: mediaType,
            is_public: true
          }, { onConflict: 'user_id,movie_id,media_type' }));

        // SYNC: Also update diary entry with the rating if one exists
        if (mediaType === 'movie') {
          // Check if movie diary entry exists
          const { data: existingDiary } = await supabase
            .from('movie_diary')
            .select('id')
            .eq('user_id', user.id)
            .eq('movie_id', movieId)
            .order('watched_date', { ascending: false })
            .limit(1)
            .maybeSingle();
          
          if (existingDiary) {
            // Update the rating in the diary
            await must(supabase
              .from('movie_diary')
              .update({ rating })
              .eq('id', existingDiary.id));
          } else {
            // Create a diary entry for the rated movie (watched today)
            await must(supabase
              .from('movie_diary')
              .insert({
                user_id: user.id,
                movie_id: movieId,
                movie_title: movieTitle,
                movie_poster: moviePoster,
                rating: rating,
                watched_date: new Date().toISOString().split('T')[0],
                is_public: true
              }));
          }
        } else {
          // TV show - update tv_diary if entry exists
          const { data: existingTVDiary } = await supabase
            .from('tv_diary')
            .select('id')
            .eq('user_id', user.id)
            .eq('tv_id', movieId)
            .is('season_number', null)
            .is('episode_number', null)
            .limit(1)
            .maybeSingle();
          
          if (existingTVDiary) {
            await must(supabase
              .from('tv_diary')
              .update({ rating })
              .eq('id', existingTVDiary.id));
          }
          // Note: We don't auto-create TV diary entries since they need season/episode info
        }

        // Remove from watchlist since it's now watched/rated
        await must(supabase
          .from('enhanced_watchlist_items')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));

        setUserState(prev => ({
          ...prev,
          ratings: { ...prev.ratings, [key]: rating },
          watchedItems: prev.watchedItems.includes(key) ? prev.watchedItems : [...prev.watchedItems, key],
          watchlist: prev.watchlist.filter(id => id !== key)
        }));
        
        // Invalidate the average rating query so it updates immediately
        queryClient.invalidateQueries({ queryKey: ['average-user-rating', movieId, mediaType] });
        // Also invalidate diary queries
        queryClient.invalidateQueries({ queryKey: ['movie-diary'] });
        queryClient.invalidateQueries({ queryKey: ['tv-diary'] });
        
        await logActivity('rated', { id: movieId, title: movieTitle, poster: moviePoster }, { rating, media_type: mediaType });
      }
    } catch (error) {
      console.error('Error setting rating:', error);
      toast.error('Failed to save rating');
    }
  };

  const markAsWatched = async (movieId: number, movieTitle: string, moviePoster?: string, mediaType: MediaType = 'movie') => {
    const key = keyOf(movieId, mediaType);
    if (!user) {
      toast.error('Please sign in to mark as watched');
      return;
    }

    const isCurrentlyWatched = userState.watchedItems.includes(key);
    
    try {
      if (isCurrentlyWatched) {
        // Remove from watched
        await must(supabase
          .from('user_ratings')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));
        
        setUserState(prev => ({
          ...prev,
          watchedItems: prev.watchedItems.filter(id => id !== key)
        }));
      } else {
        // Add to watched (with null rating to indicate watched but not rated)
        await must(supabase
          .from('user_ratings')
          .upsert({
            user_id: user.id,
            movie_id: movieId,
            movie_title: movieTitle,
            movie_poster: moviePoster,
            rating: null,
            media_type: mediaType,
            is_public: true
          }, { onConflict: 'user_id,movie_id,media_type' }));
        
        // Also remove from watchlist if it's there
        await must(supabase
          .from('enhanced_watchlist_items')
          .delete()
          .eq('user_id', user.id)
          .eq('movie_id', movieId)
          .eq('media_type', mediaType));
        
        setUserState(prev => ({
          ...prev,
          watchedItems: [...prev.watchedItems, key],
          watchlist: prev.watchlist.filter(id => id !== key)
        }));
        
        await logActivity('watched', { id: movieId, title: movieTitle, poster: moviePoster }, { media_type: mediaType });
      }
    } catch (error) {
      console.error('Error marking as watched:', error);
      toast.error('Failed to update watched status');
    }
  };

  // Immediate local update for ratings (called by LogMediaModal for instant UI feedback)
  const updateRatingLocally = (movieId: number, rating: number, mediaType: MediaType = 'movie') => {
    const key = keyOf(movieId, mediaType);
    setUserState(prev => {
      if (rating === 0) {
        const newRatings = { ...prev.ratings };
        delete newRatings[key];
        return { ...prev, ratings: newRatings };
      }
      return {
        ...prev,
        ratings: { ...prev.ratings, [key]: rating },
        watchedItems: prev.watchedItems.includes(key) ? prev.watchedItems : [...prev.watchedItems, key],
        watchlist: prev.watchlist.filter(id => id !== key)
      };
    });
  };

  const value: UserStateContextType = {
    userState,
    isLoading,
    toggleLike,
    toggleWatchlist,
    setRating,
    markAsWatched,
    isLiked: (movieId, mediaType) => userState.likedMovies.includes(keyOf(movieId, mediaType)),
    isInWatchlist: (movieId, mediaType) => userState.watchlist.includes(keyOf(movieId, mediaType)),
    isWatched: (movieId, mediaType) => userState.watchedItems.includes(keyOf(movieId, mediaType)),
    getRating: (movieId, mediaType) => userState.ratings[keyOf(movieId, mediaType)] || 0,
    updateRatingLocally,
    refetch: loadUserData
  };

  return (
    <UserStateContext.Provider value={value}>
      {children}
    </UserStateContext.Provider>
  );
};
