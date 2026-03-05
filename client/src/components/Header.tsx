import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Heart, MessageCircle, LayoutDashboard, LogOut, User, Menu, X } from "lucide-react";
import { useState } from "react";

export function PandaLogo() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" fill="white" stroke="#111111" strokeWidth="1.5"/>
      <circle cx="10" cy="11" r="4.5" fill="#111111"/>
      <circle cx="22" cy="11" r="4.5" fill="#111111"/>
      <circle cx="11.5" cy="10" r="1.5" fill="white"/>
      <circle cx="23.5" cy="10" r="1.5" fill="white"/>
      <circle cx="16" cy="18" r="5" fill="#111111"/>
      <circle cx="16" cy="18" r="3" fill="white"/>
      <circle cx="16" cy="18" r="1.5" fill="#111111"/>
      <ellipse cx="11" cy="21" rx="2.5" ry="1.5" fill="#d1d5db"/>
      <ellipse cx="21" cy="21" rx="2.5" ry="1.5" fill="#d1d5db"/>
    </svg>
  );
}

export function Header() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <PandaLogo />
          <span className="font-bold text-xl tracking-tight">AdPanda</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link href="/browse">
            <Button variant="ghost" size="sm" data-testid="link-browse">Browse</Button>
          </Link>
          {user && (
            <>
              <Link href="/saved">
                <Button variant="ghost" size="sm" data-testid="link-saved">
                  <Heart className="w-4 h-4 mr-1.5" />
                  Saved
                </Button>
              </Link>
              <Link href="/messages">
                <Button variant="ghost" size="sm" data-testid="link-messages">
                  <MessageCircle className="w-4 h-4 mr-1.5" />
                  Messages
                </Button>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/post-ad">
            <Button size="sm" className="hidden sm:flex" data-testid="button-post-ad">
              <Plus className="w-4 h-4 mr-1.5" />
              Post Ad
            </Button>
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full" data-testid="button-user-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" data-testid="link-dashboard">
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/messages">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Messages
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/saved">
                    <Heart className="w-4 h-4 mr-2" />
                    Saved Ads
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" data-testid="link-login">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm" data-testid="link-register">Register</Button>
              </Link>
            </div>
          )}

          <button
            className="md:hidden p-2"
            onClick={() => setMobileOpen(!mobileOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t bg-background px-4 py-3 flex flex-col gap-1">
          <Link href="/browse" onClick={() => setMobileOpen(false)}>
            <Button variant="ghost" className="w-full justify-start">Browse</Button>
          </Link>
          <Link href="/post-ad" onClick={() => setMobileOpen(false)}>
            <Button variant="ghost" className="w-full justify-start">
              <Plus className="w-4 h-4 mr-2" />Post Ad
            </Button>
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">
                  <LayoutDashboard className="w-4 h-4 mr-2" />Dashboard
                </Button>
              </Link>
              <Link href="/messages" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">
                  <MessageCircle className="w-4 h-4 mr-2" />Messages
                </Button>
              </Link>
              <Link href="/saved" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">
                  <Heart className="w-4 h-4 mr-2" />Saved
                </Button>
              </Link>
              <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />Sign out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">Sign in</Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">Register</Button>
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
