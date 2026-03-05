import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { AdCard } from "@/components/AdCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AdWithUser } from "@shared/schema";

export default function SavedPage() {
  const { user } = useAuth();

  const { data: savedAds = [], isLoading, refetch } = useQuery<AdWithUser[]>({
    queryKey: ["/api/favourites"],
    enabled: !!user,
  });

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold mb-4">Sign in to view saved ads</h2>
        <Link href="/login"><Button>Sign in</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Saved Ads</h1>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-64 rounded-lg" />)}
        </div>
      ) : savedAds.length === 0 ? (
        <div className="text-center py-20">
          <Heart className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold mb-2">No saved ads</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Tap the heart icon on any ad to save it for later
          </p>
          <Link href="/browse"><Button>Browse Ads</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {savedAds.map(ad => (
            <AdCard key={ad.id} ad={ad} isFavourited onFavouriteToggle={refetch} />
          ))}
        </div>
      )}
    </div>
  );
}
