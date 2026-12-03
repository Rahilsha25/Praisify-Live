import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ProfileSection } from "@/components/dashboard/ProfileSection";
import { WorkspaceShell } from "@/components/dashboard/WorkspaceShell";
import { ManagePlanDialog } from "@/components/billing/ManagePlanDialog";
import { UpgradeDialog } from "@/components/billing/UpgradeDialog";
import { Button } from "@/components/ui/button";
import { useAuthedApi, errMsg } from "@/lib/api";

export default function Profile() {
  const api = useAuthedApi();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setProfile(await api("get", "/me"));
    } catch (error) {
      const message = errMsg(error, "Could not load your profile.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  return (
    <WorkspaceShell
      profile={profile}
      pageTitle="Settings"
      onUpgrade={() => setUpgradeOpen(true)}
      onManage={() => setManageOpen(true)}
      onProfile={() => navigate("/profile")}
    >
      <main className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Account settings</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-950">Settings</h1>
            <p className="mt-2 text-sm text-slate-600">Manage your account, subscription, and data preferences.</p>
          </div>
          <Button asChild variant="outline" className="w-fit rounded-full border-slate-200 bg-white">
            <Link to="/dashboard"><ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard</Link>
          </Button>
        </div>

        {profile ? (
          <ProfileSection
            profile={profile}
            onManage={() => setManageOpen(true)}
            onUpgrade={() => setUpgradeOpen(true)}
          />
        ) : loading ? (
          <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading your profile…</p>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p role="alert" className="text-sm text-red-800">{loadError || "Your profile could not be loaded."}</p>
            <Button variant="outline" onClick={load} className="mt-4">Try again</Button>
          </div>
        )}
      </main>
      <UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} email={profile?.email} onUpgraded={load} />
      <ManagePlanDialog open={manageOpen} onOpenChange={setManageOpen} profile={profile} onChanged={load} />
    </WorkspaceShell>
  );
}
