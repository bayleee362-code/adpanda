import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {
  Edit, Trash2, CheckCircle, Eye, Plus, MessageCircle, User,
  Calendar, MapPin, Star, Package
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Ad } from "@shared/schema";

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: myAds = [], isLoading } = useQuery<Ad[]>({
    queryKey: ["/api/dashboard/ads"],
  });

  const { data: conversations = [] } = useQuery<any[]>({
    queryKey: ["/api/messages"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/ads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/ads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ads"] });
      toast({ description: "Ad deleted" });
    },
  });

  const soldMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/ads/${id}/sold`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/ads"] });
      toast({ description: "Ad marked as sold" });
    },
  });

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold mb-4">Please sign in to access your dashboard</h2>
        <Link href="/login"><Button>Sign in</Button></Link>
      </div>
    );
  }

  const activeAds = myAds.filter(a => !a.isSold);
  const soldAds = myAds.filter(a => a.isSold);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your ads and account</p>
        </div>
        <Link href="/post-ad">
          <Button data-testid="button-new-ad">
            <Plus className="w-4 h-4 mr-2" />New Ad
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-primary">{activeAds.length}</div>
            <div className="text-xs text-muted-foreground mt-1">Active Ads</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-primary">{soldAds.length}</div>
            <div className="text-xs text-muted-foreground mt-1">Sold</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-primary">{conversations.length}</div>
            <div className="text-xs text-muted-foreground mt-1">Conversations</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-primary">{myAds.filter(a => a.isFeatured).length}</div>
            <div className="text-xs text-muted-foreground mt-1">Featured</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="ads">
        <TabsList className="mb-6">
          <TabsTrigger value="ads" data-testid="tab-my-ads">
            <Package className="w-4 h-4 mr-2" />My Ads
          </TabsTrigger>
          <TabsTrigger value="messages" data-testid="tab-messages">
            <MessageCircle className="w-4 h-4 mr-2" />Messages
          </TabsTrigger>
          <TabsTrigger value="account" data-testid="tab-account">
            <User className="w-4 h-4 mr-2" />Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ads">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
            </div>
          ) : myAds.length === 0 ? (
            <div className="text-center py-16">
              <Package className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <h3 className="font-semibold mb-2">No ads yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Post your first ad to start selling</p>
              <Link href="/post-ad"><Button>Post an Ad</Button></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myAds.map(ad => (
                <Card key={ad.id} className="overflow-hidden" data-testid={`card-my-ad-${ad.id}`}>
                  <CardContent className="p-0">
                    <div className="flex gap-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-muted overflow-hidden">
                        {ad.images?.[0] ? (
                          <img src={ad.images[0]} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl text-muted-foreground/30">
                            📷
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-3 flex gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <h3 className="font-medium text-sm truncate">{ad.title}</h3>
                            {ad.isSold && <Badge variant="destructive" className="text-xs">Sold</Badge>}
                            {ad.isFeatured && <Badge className="text-xs"><Star className="w-3 h-3 mr-1" />Featured</Badge>}
                          </div>
                          <div className="text-sm font-bold text-primary mb-1">
                            £{parseFloat(ad.price as string).toLocaleString()}
                          </div>
                          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{ad.city}</span>
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDistanceToNow(new Date(ad.createdAt), { addSuffix: true })}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <Link href={`/ads/${ad.id}`}>
                            <Button variant="ghost" size="icon" title="View" data-testid={`button-view-${ad.id}`}>
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          {!ad.isSold && (
                            <Link href={`/edit-ad/${ad.id}`}>
                              <Button variant="ghost" size="icon" title="Edit" data-testid={`button-edit-${ad.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            </Link>
                          )}
                          {!ad.isSold && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Mark as sold"
                              onClick={() => soldMutation.mutate(ad.id)}
                              data-testid={`button-sold-${ad.id}`}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                          )}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" title="Delete" data-testid={`button-delete-${ad.id}`}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete ad?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete "{ad.title}". This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteMutation.mutate(ad.id)}
                                  className="bg-destructive text-destructive-foreground"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="messages">
          {conversations.length === 0 ? (
            <div className="text-center py-16">
              <MessageCircle className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <h3 className="font-semibold mb-2">No messages yet</h3>
              <p className="text-sm text-muted-foreground">Messages from buyers will appear here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.map((conv, i) => (
                <Link
                  key={i}
                  href={`/messages/${conv.adId}/${conv.senderId === user.id ? conv.receiverId : conv.senderId}`}
                >
                  <Card className="hover-elevate cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-sm">
                            {conv.senderName?.charAt(0)?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-sm">{conv.senderName}</p>
                            <p className="text-xs text-muted-foreground shrink-0">
                              {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: true })}
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{conv.adTitle}</p>
                          <p className="text-sm truncate mt-0.5 text-muted-foreground">{conv.lastMessage}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="account">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-primary text-primary-foreground text-xl font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">{user.name}</h3>
                  <p className="text-muted-foreground text-sm">{user.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Member since {format(new Date(user.createdAt), "MMMM yyyy")}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 rounded-lg bg-muted">
                  <div className="text-2xl font-bold">{myAds.length}</div>
                  <div className="text-xs text-muted-foreground">Total Ads</div>
                </div>
                <div className="p-4 rounded-lg bg-muted">
                  <div className="text-2xl font-bold">{soldAds.length}</div>
                  <div className="text-xs text-muted-foreground">Items Sold</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
