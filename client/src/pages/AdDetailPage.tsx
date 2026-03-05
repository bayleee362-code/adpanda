import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, MapPin, Calendar, Tag, CheckCircle, ChevronLeft, ChevronRight, MessageCircle, Star, Edit } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { AdWithUser } from "@shared/schema";

export default function AdDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [currentImage, setCurrentImage] = useState(0);
  const [messageText, setMessageText] = useState("");
  const [isFav, setIsFav] = useState(false);

  const { data: ad, isLoading } = useQuery<AdWithUser>({
    queryKey: ["/api/ads", id],
    queryFn: async () => {
      const res = await fetch(`/api/ads/${id}`);
      if (!res.ok) throw new Error("Ad not found");
      return res.json();
    },
  });

  const { data: favCheck } = useQuery<{ isFavourited: boolean }>({
    queryKey: ["/api/favourites", id, "check"],
    queryFn: async () => {
      if (!user) return { isFavourited: false };
      const res = await fetch(`/api/favourites/${id}/check`);
      return res.json();
    },
    enabled: !!user,
  });

  const favMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/favourites/${id}`);
      return res.json();
    },
    onSuccess: (data) => {
      setIsFav(data.saved);
      queryClient.invalidateQueries({ queryKey: ["/api/favourites"] });
      toast({ description: data.saved ? "Added to saved ads" : "Removed from saved ads" });
    },
  });

  const messageMutation = useMutation({
    mutationFn: async () => {
      if (!ad) throw new Error("No ad");
      const res = await apiRequest("POST", "/api/messages", {
        adId: ad.id,
        receiverId: ad.userId,
        content: messageText,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ description: "Message sent!" });
      setMessageText("");
      navigate("/messages");
    },
    onError: (err: any) => {
      toast({ description: err.message, variant: "destructive" });
    },
  });

  const isFavourited = favCheck?.isFavourited ?? isFav;

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Skeleton className="h-6 w-32 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="aspect-[4/3] rounded-lg" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-2">Ad not found</h2>
        <Link href="/browse"><Button>Browse ads</Button></Link>
      </div>
    );
  }

  const price = parseFloat(ad.price as string);
  const isOwner = user?.id === ad.userId;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Link href="/browse">
        <Button variant="ghost" size="sm" className="mb-6">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to browse
        </Button>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="relative rounded-lg overflow-hidden bg-muted aspect-[4/3]">
            {ad.images?.length > 0 ? (
              <>
                <img
                  src={ad.images[currentImage]}
                  alt={ad.title}
                  className="w-full h-full object-contain"
                  data-testid="img-ad-main"
                />
                {ad.images.length > 1 && (
                  <>
                    <button
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white"
                      onClick={() => setCurrentImage(i => Math.max(0, i - 1))}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white"
                      onClick={() => setCurrentImage(i => Math.min(ad.images.length - 1, i + 1))}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {ad.images.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentImage(i)}
                          className={`w-2 h-2 rounded-full transition-all ${i === currentImage ? "bg-white scale-125" : "bg-white/50"}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                No images
              </div>
            )}
          </div>

          {ad.images?.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {ad.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImage(i)}
                  className={`shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 transition-all ${
                    i === currentImage ? "border-primary" : "border-transparent"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="flex flex-wrap gap-2 items-center mb-3">
              {ad.isFeatured && (
                <Badge className="bg-primary text-primary-foreground">
                  <Star className="w-3 h-3 mr-1" />Featured
                </Badge>
              )}
              {ad.isSold && <Badge variant="destructive">Sold</Badge>}
              <Badge variant="secondary">{ad.category}</Badge>
              <Badge variant="outline">{ad.condition}</Badge>
            </div>

            <h1 className="text-2xl font-bold mb-3" data-testid="text-ad-title">{ad.title}</h1>

            <div className="text-3xl font-bold text-primary mb-4" data-testid="text-ad-price">
              {price === 0 ? "Free" : `£${price.toLocaleString("en-GB")}`}
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-6">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>{ad.city}, {ad.county}, {ad.country}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>Posted {formatDistanceToNow(new Date(ad.createdAt), { addSuffix: true })}</span>
              </div>
            </div>

            <div className="prose prose-sm max-w-none">
              <h3 className="font-semibold text-base mb-2">Description</h3>
              <p className="text-foreground/80 whitespace-pre-wrap">{ad.description}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-primary mb-1">
                {price === 0 ? "Free" : `£${price.toLocaleString("en-GB")}`}
              </div>

              {isOwner ? (
                <div className="space-y-2 mt-4">
                  <Link href={`/edit-ad/${ad.id}`}>
                    <Button className="w-full" data-testid="button-edit-ad">
                      <Edit className="w-4 h-4 mr-2" />Edit Ad
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2 mt-4">
                  {user ? (
                    <>
                      <Textarea
                        placeholder="Hi, is this still available?"
                        value={messageText}
                        onChange={e => setMessageText(e.target.value)}
                        className="resize-none"
                        rows={3}
                        data-testid="textarea-message"
                      />
                      <Button
                        className="w-full"
                        onClick={() => messageMutation.mutate()}
                        disabled={!messageText.trim() || messageMutation.isPending}
                        data-testid="button-send-message"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        {messageMutation.isPending ? "Sending..." : "Contact Seller"}
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => favMutation.mutate()}
                        disabled={favMutation.isPending}
                        data-testid="button-save-ad"
                      >
                        <Heart className={`w-4 h-4 mr-2 ${isFavourited ? "fill-red-500 text-red-500" : ""}`} />
                        {isFavourited ? "Saved" : "Save Ad"}
                      </Button>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">Sign in to contact the seller</p>
                      <Link href="/login">
                        <Button className="w-full">Sign in to Message</Button>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3">Seller</h3>
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                    {ad.user?.name?.charAt(0)?.toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium" data-testid="text-seller-name">{ad.user?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Member since {ad.user?.createdAt ? format(new Date(ad.user.createdAt), "MMM yyyy") : "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-2">
              <h3 className="font-semibold mb-3">Ad Details</h3>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Category</span>
                <span>{ad.category}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Condition</span>
                <span>{ad.condition}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Location</span>
                <span>{ad.county}</span>
              </div>
              {ad.expiresAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Expires</span>
                  <span>{format(new Date(ad.expiresAt), "dd MMM yyyy")}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
