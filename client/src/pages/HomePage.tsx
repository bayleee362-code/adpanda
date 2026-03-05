import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdCard } from "@/components/AdCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronRight, Zap } from "lucide-react";
import { useState } from "react";
import type { AdWithUser } from "@shared/schema";
import { CATEGORIES } from "@shared/schema";

const CATEGORY_ICONS: Record<string, string> = {
  Motors: "🚗",
  Property: "🏠",
  Electronics: "📱",
  Fashion: "👗",
  "Home & Garden": "🌿",
  "Sports & Leisure": "⚽",
  Services: "🔧",
  Jobs: "💼",
  Pets: "🐾",
  "Baby & Kids": "🍼",
  "Books & Music": "📚",
  Other: "📦",
};

function CategoryCard({ name }: { name: string }) {
  const [, navigate] = useLocation();
  return (
    <button
      onClick={() => navigate(`/browse?category=${encodeURIComponent(name)}`)}
      className="flex flex-col items-center gap-2 p-4 rounded-lg bg-card border border-card-border hover-elevate transition-all cursor-pointer"
      data-testid={`button-category-${name}`}
    >
      <span className="text-2xl">{CATEGORY_ICONS[name] || "📦"}</span>
      <span className="text-xs font-medium text-center leading-tight">{name}</span>
    </button>
  );
}

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, navigate] = useLocation();

  const { data: ads = [], isLoading } = useQuery<AdWithUser[]>({
    queryKey: ["/api/ads"],
  });

  const featuredAds = ads.filter(a => a.isFeatured).slice(0, 4);
  const latestAds = ads.filter(a => !a.isFeatured).slice(0, 8);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?keyword=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/browse");
    }
  };

  return (
    <div className="min-h-screen">
      <section className="relative bg-[#111111] text-white py-16 md:py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,_#22c55e_0%,_transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,_#22c55e_0%,_transparent_50%)]" />
        </div>
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-6">
            <Zap className="w-3.5 h-3.5 text-green-400" />
            <span>The UK & Ireland's local marketplace</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
            Buy & sell locally
            <span className="text-green-400"> with ease</span>
          </h1>
          <p className="text-white/70 text-lg mb-8 max-w-xl mx-auto">
            Thousands of ads across the UK and Ireland. Find great deals or sell your items in minutes.
          </p>

          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="What are you looking for?"
                className="pl-9 h-11 bg-white text-foreground border-0 text-base"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                data-testid="input-search-hero"
              />
            </div>
            <Button type="submit" size="lg" className="h-11" data-testid="button-search-hero">
              Search
            </Button>
          </form>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-10">
        <h2 className="text-xl font-bold mb-5">Browse Categories</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2 md:gap-3">
          {CATEGORIES.map(cat => (
            <CategoryCard key={cat} name={cat} />
          ))}
        </div>
      </section>

      {(isLoading || featuredAds.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 pb-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold">Featured Ads</h2>
            <Link href="/browse">
              <Button variant="ghost" size="sm">
                View all <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {featuredAds.map(ad => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold">Latest Ads</h2>
          <Link href="/browse">
            <Button variant="ghost" size="sm">
              View all <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-lg" />
            ))}
          </div>
        ) : latestAds.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg font-medium mb-2">No ads yet</p>
            <p className="text-sm mb-4">Be the first to post an ad!</p>
            <Link href="/post-ad">
              <Button>Post your first ad</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {latestAds.map(ad => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-muted py-12 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold text-primary mb-1">Free</div>
            <div className="font-medium mb-1">Basic Listings</div>
            <div className="text-sm text-muted-foreground">Post ads for free, reach local buyers instantly</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary mb-1">7</div>
            <div className="font-medium mb-1">Photos per Ad</div>
            <div className="text-sm text-muted-foreground">Show your item from every angle</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-primary mb-1">30</div>
            <div className="font-medium mb-1">Days Active</div>
            <div className="text-sm text-muted-foreground">Each ad stays live for 30 days</div>
          </div>
        </div>
      </section>
    </div>
  );
}
