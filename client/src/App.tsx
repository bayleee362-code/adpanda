import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { Header } from "@/components/Header";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/HomePage";
import BrowsePage from "@/pages/BrowsePage";
import AdDetailPage from "@/pages/AdDetailPage";
import PostAdPage from "@/pages/PostAdPage";
import EditAdPage from "@/pages/EditAdPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import DashboardPage from "@/pages/DashboardPage";
import { InboxPage, ConversationPage } from "@/pages/MessagesPage";
import SavedPage from "@/pages/SavedPage";

function Router() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/browse" component={BrowsePage} />
          <Route path="/ads/:id" component={AdDetailPage} />
          <Route path="/post-ad" component={PostAdPage} />
          <Route path="/edit-ad/:id" component={EditAdPage} />
          <Route path="/login" component={LoginPage} />
          <Route path="/register" component={RegisterPage} />
          <Route path="/dashboard" component={DashboardPage} />
          <Route path="/messages" component={InboxPage} />
          <Route path="/messages/:adId/:otherUserId" component={ConversationPage} />
          <Route path="/saved" component={SavedPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <footer className="border-t py-8 px-4 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">AdPanda</span>
            <span>— The UK & Ireland's local marketplace</span>
          </div>
          <div className="flex gap-4">
            <a href="/browse" className="hover:text-foreground transition-colors">Browse</a>
            <a href="/post-ad" className="hover:text-foreground transition-colors">Post Ad</a>
            <span>© {new Date().getFullYear()} AdPanda</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
