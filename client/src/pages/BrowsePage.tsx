import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdCard } from "@/components/AdCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useState, useEffect } from "react";
import type { AdWithUser } from "@shared/schema";
import { CATEGORIES, CONDITIONS, UK_COUNTIES } from "@shared/schema";

export default function BrowsePage() {
  const [location] = useLocation();
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");

  const [keyword, setKeyword] = useState(params.get("keyword") || "");
  const [category, setCategory] = useState(params.get("category") || "");
  const [county, setCounty] = useState(params.get("county") || "");
  const [condition, setCondition] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const buildQueryString = () => {
    const p = new URLSearchParams();
    if (keyword) p.set("keyword", keyword);
    if (category) p.set("category", category);
    if (county) p.set("county", county);
    if (condition) p.set("condition", condition);
    if (minPrice) p.set("minPrice", minPrice);
    if (maxPrice) p.set("maxPrice", maxPrice);
    return p.toString();
  };

  const { data: ads = [], isLoading, refetch } = useQuery<AdWithUser[]>({
    queryKey: ["/api/ads", keyword, category, county, condition, minPrice, maxPrice],
    queryFn: async () => {
      const qs = buildQueryString();
      const res = await fetch(`/api/ads${qs ? `?${qs}` : ""}`);
      return res.json();
    },
  });

  const hasFilters = keyword || category || county || condition || minPrice || maxPrice;

  const clearFilters = () => {
    setKeyword("");
    setCategory("");
    setCounty("");
    setCondition("");
    setMinPrice("");
    setMaxPrice("");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-4">Browse Ads</h1>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search ads..."
              className="pl-9"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && refetch()}
              data-testid="input-search-browse"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => setFiltersOpen(!filtersOpen)}
            data-testid="button-toggle-filters"
            className="flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {hasFilters && (
              <span className="w-2 h-2 rounded-full bg-primary" />
            )}
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="icon" onClick={clearFilters} data-testid="button-clear-filters">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        {filtersOpen && (
          <div className="mt-4 p-4 border rounded-lg bg-card grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category || "all"} onValueChange={v => setCategory(v === "all" ? "" : v)}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>County</Label>
              <Select value={county || "all"} onValueChange={v => setCounty(v === "all" ? "" : v)}>
                <SelectTrigger data-testid="select-county">
                  <SelectValue placeholder="All counties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All counties</SelectItem>
                  {UK_COUNTIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Condition</Label>
              <Select value={condition || "all"} onValueChange={v => setCondition(v === "all" ? "" : v)}>
                <SelectTrigger data-testid="select-condition">
                  <SelectValue placeholder="Any condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any condition</SelectItem>
                  {CONDITIONS.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Min Price (£)</Label>
              <Input
                type="number"
                placeholder="0"
                value={minPrice}
                onChange={e => setMinPrice(e.target.value)}
                data-testid="input-min-price"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Max Price (£)</Label>
              <Input
                type="number"
                placeholder="Any"
                value={maxPrice}
                onChange={e => setMaxPrice(e.target.value)}
                data-testid="input-max-price"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Searching..." : `${ads.length} ad${ads.length !== 1 ? "s" : ""} found`}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : ads.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-lg font-semibold mb-2">No ads found</h3>
          <p className="text-muted-foreground mb-4">
            {hasFilters ? "Try adjusting your filters" : "No ads yet — be the first!"}
          </p>
          {hasFilters && (
            <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {ads.map(ad => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}
    </div>
  );
}
