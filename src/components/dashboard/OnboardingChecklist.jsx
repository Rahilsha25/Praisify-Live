import { Check, Circle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export const OnboardingChecklist = ({ profile, items, onOpenTab, onShare, onRefresh }) => {
  const firstReviewApproved = profile.first_review_approved || items.some((item) => item.is_approved);
  const steps = [
    {
      id: "form",
      title: "Set up your review form",
      description: "Review the questions and save your feedback form.",
      complete: Boolean(profile.onboarding_form_completed_at),
      action: "Open form builder",
      onClick: () => onOpenTab("form"),
    },
    {
      id: "share",
      title: "Share your review link",
      description: "Copy your link and send it to a customer.",
      complete: Boolean(profile.onboarding_link_shared_at),
      action: "Copy collection link",
      onClick: onShare,
    },
    {
      id: "review",
      title: "Approve your first review",
      description: "Review a submission and approve it.",
      complete: firstReviewApproved,
      action: "View reviews",
      onClick: () => onOpenTab("testimonials"),
    },
    {
      id: "widget",
      title: "Put your widget live",
      description: "Embed it on your site; copying the code alone does not count.",
      complete: Boolean(profile.widget_live_at),
      action: "Open widget studio",
      onClick: () => onOpenTab("widget"),
    },
  ];
  const completedCount = steps.filter((step) => step.complete).length;
  const activated = Boolean(profile.activated_at || (firstReviewApproved && profile.widget_live_at));

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="onboarding-title" data-testid="onboarding-checklist">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="onboarding-title" className="font-display text-xl font-bold text-slate-950">Your getting-started checklist</h2>
          <p className="mt-1 text-sm text-slate-500">{completedCount} of {steps.length} steps complete</p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onRefresh} className="rounded-xl" data-testid="refresh-onboarding">
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh progress
        </Button>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Onboarding progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completedCount}>
        <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${(completedCount / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-5 grid gap-3 lg:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.id} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step.complete ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-400"}`}>
              {step.complete ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{index + 1}. {step.title}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">{step.description}</p>
              {!step.complete && (
                <Button type="button" variant="link" size="sm" onClick={step.onClick} className="mt-1 h-auto p-0 text-indigo-700">
                  {step.action}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className={`mt-5 rounded-2xl border px-4 py-3 ${activated ? "border-emerald-200 bg-emerald-50" : "border-indigo-100 bg-indigo-50/60"}`} data-testid="activation-status">
        <p className={`text-sm font-bold ${activated ? "text-emerald-800" : "text-indigo-900"}`}>
          {activated ? "Activated" : "Activation not reached yet"}
        </p>
        <p className={`mt-1 text-xs leading-5 ${activated ? "text-emerald-700" : "text-indigo-700"}`}>
          Activation means your first approved review and an embedded widget load. Signing up alone does not count.
        </p>
      </div>
    </section>
  );
};
