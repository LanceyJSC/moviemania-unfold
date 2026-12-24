import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useUnreadNotifications = () => {
  const { user } = useAuth();
  const { data = 0 } = useQuery({
    queryKey: ['unread-notifications', user?.id],
    enabled: !!user,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user!.id)
        .is('read_at', null);
      return count ?? 0;
    },
  });
  return user ? data : 0;
};
