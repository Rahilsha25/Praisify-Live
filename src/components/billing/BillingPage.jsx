import { useState } from "react";
import { CalendarDays, CreditCard, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagePlanDialog } from "./ManagePlanDialog";
import { UpgradeDialog } from "./UpgradeDialog";
import { PRICING } from "@/lib/plans";

function subscriptionStatus(billing) {
  if (!billing) return "No subscription";
  if (billing.cancel_at_period_end) return "Cancellation scheduled";
  if (billing.status === "paused") return "Paused";
  if (["active", "authenticated"].includes(billing.status)) return "Active";
  if (["cancelled", "completed", "expired"].includes(billing.status)) return "Cancelled";
  return "Pending";
}

export function BillingPage({ profile, onChanged }) {
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const billing = profile?.billing;
  const status = subscriptionStatus(billing);
  const planName = billing ? PRICING[billing.plan]?.label || "Pro" : "Free";
  const billingEnded = billing
    && ["cancelled", "completed", "expired", "halted"].includes(billing.status)
    && (!billing.pro_until || billing.pro_until <= Date.now() / 1000);
  const scheduledCancellationEnded = billing?.cancel_at_period_end
    && billing.pro_until
    && billing.pro_until <= Date.now() / 1000;
  const needsUpgrade = !billing || billingEnded || scheduledCancellationEnded;

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" data-testid="billing-page">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-950">Billing &amp; Subscription</h2>
              <p className="mt-1 text-sm text-slate-500">Manage your Praisify plan and subscription status.</p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`} data-testid="billing-status">
            {status}
          </span>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Current plan</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-950">
              {profile?.tier === "pro" ? `Praisify Pro · ${planName}` : "Praisify Free"}
            </p>
            <p className="mt-1 text-sm text-slate-500">{profile?.email}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <CalendarDays className="h-4 w-4" /> Subscription period
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {billing?.pro_until
                ? `Pro access through ${new Date(billing.pro_until * 1000).toLocaleDateString(undefined, { year: "long", month: "long", day: "numeric" })}`
                : billing?.current_end
                  ? `Current period ends ${new Date(billing.current_end * 1000).toLocaleDateString(undefined, { year: "long", month: "long", day: "numeric" })}`
                  : "No billing period is available"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Subscription details are provided by the configured payment provider.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {needsUpgrade ? (
            <Button onClick={() => setUpgradeOpen(true)} className="rounded-xl bg-indigo-600 hover:bg-indigo-700" data-testid="billing-upgrade">
              <Sparkles className="h-4 w-4" /> {billing ? "Renew Pro" : "Explore Pro"}
            </Button>
          ) : billing ? (
            <Button variant="outline" onClick={() => setManageOpen(true)} className="rounded-xl" data-testid="billing-manage">
              Manage subscription
            </Button>
          ) : null}
        </div>
        {!billing && <p className="mt-4 text-xs text-slate-500">Payment options are shown only when billing is configured for this service.</p>}
      </section>
      <UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} email={profile?.email} onUpgraded={onChanged} />
      <ManagePlanDialog open={manageOpen} onOpenChange={setManageOpen} profile={profile} onChanged={onChanged} />
    </>
  );
}
