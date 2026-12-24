import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MobileHeader } from "@/components/MobileHeader";
import { DesktopHeader } from "@/components/DesktopHeader";
import { Navigation } from "@/components/Navigation";
import { SEOHead } from "@/components/SEOHead";
import { Card } from "@/components/ui/card";
import { Activity as ActivityIcon, Users } from "lucide-react";
import { ActivityFeed } from "@/components/ActivityFeed";
import { SuggestedMembers } from "@/components/SuggestedMembers";
import { useAuth } from "@/hooks/useAuth";
import { useSiteContent } from "@/hooks/useSiteContent";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PullToRefresh } from "@/components/PullToRefresh";

const Activity = () => {
  const { user } = useAuth();
  const { hasCommunity } = useSiteContent();
  const queryClient = useQueryClient();

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
  }, [queryClient]);

  return (
    <>
      <SEOHead 
        title="Activity Feed - Latest Reviews & Ratings | SceneBurn"
        description="See the latest movie ratings, reviews, and activity from the SceneBurn community."
        url="/activity"
      />
      <DesktopHeader />
      <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background pb-24 2xl:pb-12">
        <MobileHeader title="Activity" />
        
        <div className="max-w-7xl mx-auto px-4 md:px-6 pt-3 pb-8">
          <div className="flex items-center gap-2 mb-4 2xl:mb-6">
            <ActivityIcon className="h-6 w-6 2xl:h-8 2xl:w-8 text-cinema-red" />
            <h1 className="font-cinematic text-xl 2xl:text-2xl text-foreground">Activity</h1>
          </div>

          {!user ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground mb-4">
                Sign in to see activity from people you follow
              </p>
              <Link to="/auth">
                <Button>Sign In</Button>
              </Link>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">
                  {hasCommunity ? 'Recent activity from you and people you follow' : 'Your recent activity'}
                </p>
                {hasCommunity && (
                  <Link to="/members">
                    <Button variant="outline" size="sm">
                      <Users className="h-4 w-4 mr-2" />
                      Find Members
                    </Button>
                  </Link>
                )}
              </div>

              <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="min-w-0 space-y-4">
                  {hasCommunity && (
                    <div className="lg:hidden">
                      <SuggestedMembers title="Suggested members" limit={6} />
                    </div>
                  )}
                  <ActivityFeed />
                </div>
                {hasCommunity && (
                  <aside className="hidden lg:block space-y-4">
                    <SuggestedMembers title="Suggested members" limit={6} variant="list" />
                  </aside>
                )}
              </div>
            </>
          )}
        </div>
      </PullToRefresh>

      <Navigation />
    </>
  );
};

export default Activity;
