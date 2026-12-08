import { useState } from "react";
import { toast } from "sonner";
import { Crown, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuthedApi, errMsg } from "@/lib/api";
import { formatPrice, PRICING } from "@/lib/plans";
import { useConfirmationCountdown } from "@/hooks/useConfirmationCountdown";

const fmtDate = (ts) => new Date(ts * 1000).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

const statusLine = (b) => {
  const now = Date.now() / 1000;
  if (b.status === "paused") return "Paused. Resume your subscription to restart billing.";
  if (b.cancel_at_period_end) return b.pro_until ? `Cancellation scheduled. Pro stays active until ${fmtDate(b.pro_until)}.` : "Cancellation scheduled.";
  if (b.status === "cancelled") return b.pro_until && b.pro_until > now ? `Cancelled. Pro stays active until ${fmtDate(b.pro_until)}.` : "Cancelled.";
  if (b.plan === "monthly" && b.start_at && b.start_at > now) return `Intro month active. ${formatPrice(PRICING.monthly.price)}/month billing starts ${fmtDate(b.start_at)}.`;
  if (b.current_end) return `Renews on ${fmtDate(b.current_end)}.`;
  return "Active.";
};

export const ManagePlanDialog = ({ open, onOpenChange, profile, onChanged }) => {
  const api = useAuthedApi();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const remaining = useConfirmationCountdown(confirm, 10);
  const b = profile?.billing;
  const cancelled = b && (b.cancel_at_period_end || b.status === "cancelled" || b.status === "completed" || b.status === "expired");
  const canPause = b && ["authenticated", "active"].includes(b.status);

  const cancel = async () => {
    setBusy(true);
    try {
      await api("post", "/billing/cancel");
      toast.success("Subscription cancelled, no further charges");
      setConfirm(false);
      onChanged();
    } catch (e) {
      toast.error(errMsg(e, "Could not cancel"));
    } finally {
      setBusy(false);
    }
  };

  const pause = async () => {
    setBusy(true);
    try {
      await api("post", "/billing/pause");
      toast.success("Subscription paused");
      onChanged();
    } catch (e) {
      toast.error(errMsg(e, "Could not pause subscription"));
    } finally {
      setBusy(false);
    }
  };

  const resume = async () => {
    setBusy(true);
    try {
      await api("post", "/billing/resume");
      toast.success("Subscription resumed");
      onChanged();
    } catch (e) {
      toast.error(errMsg(e, "Could not resume subscription"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setConfirm(false); onOpenChange(o); }}>
      <DialogContent className="max-w-md" data-testid="manage-plan-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl"><Crown className="h-5 w-5 text-amber-500" />Praisify Pro</DialogTitle>
          <DialogDescription>{b ? `${PRICING[b.plan]?.label || "Pro"} plan` : "Pro plan"}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-slate-700" data-testid="plan-status">{b ? statusLine(b) : "Active."}</p>
        {b && !cancelled && (
          confirm ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-800">Warning: if you continue, your subscription will be cancelled and will not renew. You keep Pro until the end of the period you paid for. Please wait {remaining} seconds before confirming.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirm(false)} data-testid="cancel-keep-btn">Keep Pro</Button>
                <Button size="sm" disabled={busy || remaining > 0} onClick={cancel} className="bg-red-600 hover:bg-red-700" data-testid="cancel-confirm-btn">
                  {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}Yes, cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {b.status === "paused" ? (
                <Button variant="outline" onClick={resume} disabled={busy} className="w-fit" data-testid="resume-subscription-btn">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}Resume subscription
                </Button>
              ) : canPause && (
                <Button variant="outline" onClick={pause} disabled={busy} className="w-fit" data-testid="pause-subscription-btn">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}Pause subscription
                </Button>
              )}
              <Button variant="outline" onClick={() => setConfirm(true)} className="w-fit text-slate-600" data-testid="cancel-subscription-btn">Cancel subscription</Button>
            </div>
          )
        )}
      </DialogContent>
    </Dialog>
  );
};
