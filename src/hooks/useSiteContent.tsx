import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

const MIN_MEMBERS = 10;

/** Blog and member areas stay out of the menus until there is something in them, then appear by themselves (members: signed-in only). */
export const useSiteContent = () => {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['site-content', !!user],
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const [posts, members] = await Promise.all([
        supabase.from('blog_posts').select('id', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
      ]);
      return { hasBlog: (posts.count ?? 0) > 0, hasCommunity: (members.count ?? 0) >= MIN_MEMBERS };
    },
  });
  const hasBlog = data?.hasBlog ?? false;
  const hasCommunity = data?.hasCommunity ?? false;
  const isVisible = (path: string) =>
    path === '/blog' ? hasBlog : path === '/members' ? hasCommunity : true;
  return { hasBlog, hasCommunity, isVisible };
};
