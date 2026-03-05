import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, MapPin, Clock, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { AdWithUser } from "@shared/schema";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

interface AdCardProps {
  ad: AdWithUser;
  isFavourited?: boolean;
  onFavouriteToggle?: () => void;
}

export function AdCard({ ad, isFavourited = false, onFavouriteToggle }: AdCardProps) {
  const { user } = useAuth();
  const [localFav, setLocalFav] = useState(isFavourited);
  const [saving, setSaving] = useState(false);

  const handleFavourite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || saving) return;
    setSaving(true);
    try {
      const res = await apiRequest("POST", `/api/favourites/${ad.id}`);
      const data = await res.json();
      setLocalFav(data.saved);
      queryClient.invalidateQueries({ queryKey: ["/api/favourites"] });
      onFavouriteToggle?.();
    } catch {}
    setSaving(false);
  };

  const imageUrl = ad.images?.[0] || null;
  const price = parseFloat(ad.price as string);

  return (
    <Link href={`/ads/${ad.id}`}>
      <Card
        className="cursor-pointer hover-elevate transition-all duration-200 overflow-hidden group h-full flex flex-col"
        data-testid={`card-ad-${ad.id}`}
      >
        <div className="relative aspect-[4/3] bg-muted overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={ad.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <span className="text-4xl text-muted-foreground/30">📷</span>
            </div>
          )}
          <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
            {ad.isFeatured && (
              <Badge className="bg-primary text-primary-foreground text-xs">
                <Star className="w-3 h-3 mr-1" />
                Featured
              </Badge>
            )}
            {ad.isSold && (
              <Badge variant="destructive" className="text-xs">Sold</Badge>
            )}
          </div>
          {user && (
            <button
              onClick={handleFavourite}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 backdrop-blur-sm transition-all"
              data-testid={`button-favourite-${ad.id}`}
              disabled={saving}
            >
              <Heart
                className={`w-4 h-4 transition-colors ${localFav ? "fill-red-500 text-red-500" : "text-gray-600"}`}
              />
            </button>
          )}
        </div>

        <div className="p-3 flex flex-col gap-1.5 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="font-semibold text-sm leading-tight line-clamp-2 flex-1"
              data-testid={`text-ad-title-${ad.id}`}
            >
              {ad.title}
            </h3>
            <span
              className="text-sm font-bold text-primary whitespace-nowrap shrink-0"
              data-testid={`text-ad-price-${ad.id}`}
            >
              {price === 0 ? "Free" : `£${price.toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`}
            </span>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{ad.city}, {ad.county}</span>
          </div>

          <div className="flex items-center justify-between mt-auto pt-1">
            <Badge variant="secondary" className="text-xs">{ad.category}</Badge>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span>{formatDistanceToNow(new Date(ad.createdAt), { addSuffix: true })}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
