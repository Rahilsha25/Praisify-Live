import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Mail, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/components/auth/AuthProvider";
import { useAuthedApi, errMsg } from "@/lib/api";
import { PRICING } from "@/lib/plans";
import { useConfirmationCountdown } from "@/hooks/useConfirmationCountdown";

const CONTACT_EMAIL = "rahilsha2000@gmail.com";

function billingStatus(billing) {
  if (!billing) return "No active subscription";
  if (billing.cancel_at_period_end) return "Cancellation scheduled";
  if (billing.status === "paused") return "Paused";
  if (["active", "authenticated"].includes(billing.status)) return "Active";
  if (["cancelled", "completed", "expired"].includes(billing.status)) return "Cancelled";
  return "Pending";
}

export function ProfileSection({ profile, onManage, onUpgrade }) {
  const api = useAuthedApi();
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const remaining = useConfirmationCountdown(Boolean(action), 10);
  const billing = profile.billing;
  const status = billingStatus(billing);
  const createdDate = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : null;

  const completeAccountAction = async () => {
    setBusy(true);
    try {
      if (action === "deactivate") {
        await api("post", "/me/deactivate");
        toast.success("Your account is deactivated. Your profile and testimonials have been retained.");
      } else {
        await api("delete", "/me");
        toast.success("Your Praisify account and related data have been deleted.");
      }
      clearSession();
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(errMsg(error, `Could not ${action} your account.`));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="profile-section-title" data-testid="profile-section">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Your account</p>
        <h2 id="profile-section-title" className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950">Profile &amp; subscription</h2>
        <p className="mt-1 text-sm text-slate-600">Review your account details, plan, and account options.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><UserRound className="h-5 w-5" /></span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-950">Profile</h3>
              <p className="text-sm text-slate-500">Your Praisify account details</p>
            </div>
          </div>
          <dl className="mt-5 space-y-4">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-slate-400" />
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</dt><dd className="mt-1 break-all text-sm font-medium text-slate-800">{profile.email}</dd></div>
            </div>
            {createdDate && (
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 text-slate-400" />
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Member since</dt><dd className="mt-1 text-sm font-medium text-slate-800">{createdDate}</dd></div>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-950">Subscription</h3>
              <p className="mt-1 text-sm text-slate-500">
                {billing ? `${PRICING[billing.plan]?.label || "Pro"} plan` : "Praisify Free"}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`} data-testid="profile-subscription-status">
              {status}
            </span>
          </div>
          {billing?.pro_until && (
            <p className="mt-4 text-sm text-slate-600">
              Pro access through {new Date(billing.pro_until * 1000).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {billing ? (
              <Button variant="outline" onClick={onManage} data-testid="profile-manage-subscription">Manage subscription</Button>
            ) : (
              <Button onClick={onUpgrade} className="bg-indigo-600 hover:bg-indigo-700">Explore Pro</Button>
            )}
          </div>
          {billing && <p className="mt-3 text-xs leading-5 text-slate-500">Pause or resume your subscription, or schedule cancellation, from Manage subscription.</p>}
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold text-slate-950">Account options</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">Deactivation disables sign-in and new feedback collection while keeping your account and testimonials. Your subscription is not changed automatically.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setAction("deactivate")} data-testid="deactivate-account-btn">
                Deactivate account
              </Button>
              <Button variant="outline" onClick={() => setAction("delete")} className="border-red-200 text-red-700 hover:bg-red-50" data-testid="delete-account-btn">
                <Trash2 className="h-4 w-4" /> Delete account
              </Button>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              To reactivate a deactivated account, <a className="font-medium text-indigo-700 underline" href={`mailto:${CONTACT_EMAIL}`}>contact support</a>.
            </p>
          </div>
        </div>
      </div>

      <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open && !busy) setAction(null); }}>
        <DialogContent data-testid="account-action-dialog">
          <DialogHeader>
            <DialogTitle>{action === "delete" ? "Delete your account?" : "Deactivate your account?"}</DialogTitle>
            <DialogDescription>
              {action === "delete"
                ? "This permanently deletes your Praisify account, profile settings, and all collected testimonials. Any active subscription will be cancelled immediately. This cannot be undone."
                : "This disables your sign-in and feedback collection. Your account settings and testimonials will be retained. Your subscription will continue unchanged unless you cancel it separately."}
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800" role="alert">
            {action === "delete"
              ? "Warning: all Praisify data associated with your account will be permanently deleted if you continue."
              : "Warning: you will be signed out and unable to sign in until support reactivates your account."}
            {" "}Please wait {remaining} seconds before confirming.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)} disabled={busy}>Go back</Button>
            <Button
              onClick={completeAccountAction}
              disabled={remaining > 0 || busy}
              className="bg-red-600 hover:bg-red-700"
              data-testid="account-action-confirm-btn"
            >
              {busy ? "Please wait…" : action === "delete" ? "Delete permanently" : "Deactivate account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
