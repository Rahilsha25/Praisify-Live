import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, LogOut, Sparkles, UserRound } from "lucide-react";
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

export const DashboardHeader = ({ profile, onUpgrade, onManage, onProfile }) => {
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
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-[#fbfaf7]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-display text-xl font-extrabold text-white shadow-md shadow-indigo-600/20">p</span>
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl" data-testid="dashboard-title">
              Praisify<span className="text-amber-500">.</span>
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Your studio</p>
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
