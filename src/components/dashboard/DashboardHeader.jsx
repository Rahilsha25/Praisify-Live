import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, LogOut, Menu, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TierBadge = ({ tier }) => (
  <span
    data-testid="tier-badge"
    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${tier === "pro" ? "bg-amber-100 text-amber-800" : "bg-indigo-50 text-indigo-700"}`}
  >
    {tier === "pro" ? "Pro" : "Free"}
  </span>
);

export const DashboardHeader = ({ profile, pageTitle = "Overview", onUpgrade, onManage, onProfile, onOpenNavigation }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate("/", { replace: true });
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenNavigation}
            className="h-9 w-9 shrink-0 text-slate-600 md:hidden"
            aria-label="Open workspace navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-bold tracking-tight text-slate-950 sm:text-lg" data-testid="dashboard-title">
              {pageTitle}
            </h1>
            <p className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 sm:block">Praisify workspace</p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              aria-label="Open account menu"
              data-testid="account-menu-trigger"
            >
              <UserRound className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64" data-testid="account-menu">
            <DropdownMenuLabel className="font-normal">
              <div className="flex min-w-0 items-center justify-between gap-3">
                <span className="truncate text-sm font-medium text-slate-700" data-testid="user-email">{profile?.email || "Your account"}</span>
                {profile && <TierBadge tier={profile.tier} />}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onProfile} disabled={!profile} data-testid="profile-menu-item">
              <UserRound /> Profile
            </DropdownMenuItem>
            {profile?.billing ? (
              <DropdownMenuItem onSelect={onManage} data-testid="manage-plan-menu-item">
                <Crown className="text-amber-500" /> Manage subscription
              </DropdownMenuItem>
            ) : profile?.tier === "free" && (
              <DropdownMenuItem onSelect={onUpgrade} data-testid="upgrade-menu-item">
                <Sparkles className="text-indigo-600" /> Upgrade to Pro
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={signOut} disabled={signingOut} className="text-red-700 focus:text-red-700" data-testid="sign-out-btn">
              <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
