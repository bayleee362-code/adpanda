import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, MessageCircle, Send } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export function InboxPage() {
  const { user } = useAuth();

  const { data: conversations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/messages"],
  });

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold mb-4">Sign in to view messages</h2>
        <Link href="/login"><Button>Sign in</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Messages</h1>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-16">
          <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold mb-2">No messages yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Browse ads and contact sellers to start a conversation
          </p>
          <Link href="/browse"><Button>Browse Ads</Button></Link>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv, i) => {
            const otherUserId = conv.senderId === user.id ? conv.receiverId : conv.senderId;
            return (
              <Link key={i} href={`/messages/${conv.adId}/${otherUserId}`}>
                <Card className="hover-elevate cursor-pointer" data-testid={`card-conversation-${i}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {conv.senderName?.charAt(0)?.toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <p className="font-medium text-sm">{conv.senderName}</p>
                          <p className="text-xs text-muted-foreground shrink-0">
                            {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: true })}
                          </p>
                        </div>
                        <p className="text-xs text-primary font-medium truncate">{conv.adTitle}</p>
                        <p className="text-sm text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ConversationPage() {
  const { adId, otherUserId } = useParams<{ adId: string; otherUserId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");

  const { data: messages = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/messages", adId, otherUserId],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${adId}/${otherUserId}`);
      return res.json();
    },
    refetchInterval: 5000,
  });

  const { data: ad } = useQuery<any>({
    queryKey: ["/api/ads", adId],
    queryFn: async () => {
      const res = await fetch(`/api/ads/${adId}`);
      return res.json();
    },
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/messages", {
        adId,
        receiverId: otherUserId,
        content: newMessage,
      });
      return res.json();
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages", adId, otherUserId] });
    },
    onError: (err: any) => {
      toast({ description: err.message, variant: "destructive" });
    },
  });

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/messages">
          <Button variant="ghost" size="icon">
            <ChevronLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h2 className="font-semibold">{ad?.title || "Conversation"}</h2>
          <p className="text-xs text-muted-foreground">
            {ad && <Link href={`/ads/${adId}`} className="text-primary">View ad</Link>}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No messages yet — start the conversation!
          </div>
        ) : (
          messages.map((msg: any) => {
            const isMe = msg.senderId === user.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm ${
                      isMe
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-muted rounded-bl-md"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <p className="text-xs text-muted-foreground px-1">
                    {format(new Date(msg.createdAt), "HH:mm")}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex gap-2 items-end">
        <Textarea
          placeholder="Type a message..."
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          className="resize-none"
          rows={2}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (newMessage.trim()) sendMutation.mutate();
            }
          }}
          data-testid="textarea-message"
        />
        <Button
          onClick={() => sendMutation.mutate()}
          disabled={!newMessage.trim() || sendMutation.isPending}
          size="icon"
          data-testid="button-send"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
