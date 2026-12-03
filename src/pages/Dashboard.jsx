import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuthedApi, errMsg } from "@/lib/api";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { TestimonialsTable } from "@/components/dashboard/TestimonialsTable";
import { Insights } from "@/components/dashboard/Insights";
import { FormBuilder } from "@/components/dashboard/FormBuilder";
import { WidgetStudio } from "@/components/dashboard/WidgetStudio";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";
import { WorkspaceShell } from "@/components/dashboard/WorkspaceShell";
import { CollectionLinks } from "@/components/dashboard/CollectionLinks";
import { BillingPage } from "@/components/billing/BillingPage";
import { UpgradeDialog } from "@/components/billing/UpgradeDialog";
import { ManagePlanDialog } from "@/components/billing/ManagePlanDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Sparkles } from "lucide-react";

const PAGES = {
  "/dashboard": { title: "Overview", key: "overview" },
  "/dashboard/testimonials": { title: "Testimonials", key: "testimonials" },
  "/dashboard/forms": { title: "Forms", key: "forms" },
  "/dashboard/collection-links": { title: "Collection Links", key: "collection-links" },
  "/dashboard/widget": { title: "Widget Studio", key: "widget" },
  "/dashboard/analytics": { title: "Analytics & Reports", key: "analytics" },
  "/dashboard/billing": { title: "Billing & Subscription", key: "billing" },
};

function PageLoading() {
  return (
    <div role="status" aria-label="Loading workspace" className="space-y-4">
      <Skeleton className="h-36 rounded-3xl bg-slate-200/70" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-2xl bg-slate-200/70" />
        <Skeleton className="h-24 rounded-2xl bg-slate-200/70" />
        <Skeleton className="h-24 rounded-2xl bg-slate-200/70" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const api = useAuthedApi();
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    rating: "all",
    sourceId: "all",
    status: "all",
  });

  const load = useCallback(async () => {
    setLoadError("");
    setLoading(true);
    try {
      const [me, list, sourceList] = await Promise.all([
        api("get", "/me"),
        api("get", "/testimonials"),
        api("get", "/sources"),
      ]);
      setProfile(me);
      setItems(list);
      setSources(sourceList);
    } catch (error) {
      const message = errMsg(error, "Could not load your workspace.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const openUpgrade = () => setUpgradeOpen(true);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("upgrade")) setUpgradeOpen(true);
  }, []);

  const toggleApproval = async (testimonial) => {
    const updated = await api("patch", `/testimonials/${testimonial.id}`, { is_approved: !testimonial.is_approved });
    setItems((previous) => previous.map((item) => (item.id === testimonial.id ? updated : item)));
    toast.success(updated.is_approved
      ? updated.public_display_consent
        ? "Approved and eligible for public display"
        : "Approved, but stays private without reviewer consent"
      : "Hidden from widget");
  };

  const remove = async (testimonial) => {
    await api("delete", `/testimonials/${testimonial.id}`);
    setItems((previous) => previous.filter((item) => item.id !== testimonial.id));
    if (testimonial.source_id) {
      setSources((previous) => previous.map((source) => source.id === testimonial.source_id
        ? { ...source, review_count: Math.max(0, source.review_count - 1) }
        : source));
    }
    toast.success("Testimonial deleted");
  };

  const approvedCount = items.filter((item) => item.is_approved).length;
  const pendingCount = items.length - approvedCount;
  const filteredItems = useMemo(() => {
    const from = filters.from ? new Date(`${filters.from}T00:00:00`).getTime() : null;
    const to = filters.to ? new Date(`${filters.to}T23:59:59.999`).getTime() : null;
    return items.filter((item) => {
      const createdAt = new Date(item.created_at).getTime();
      return (!from || createdAt >= from)
        && (!to || createdAt <= to)
        && (filters.rating === "all" || item.rating === Number(filters.rating))
        && (filters.sourceId === "all"
          || (filters.sourceId === "legacy" ? !item.source_id : item.source_id === filters.sourceId))
        && (filters.status === "all" || item.is_approved === (filters.status === "approved"));
    });
  }, [filters, items]);
  const hasFilters = Boolean(filters.from || filters.to || filters.rating !== "all"
    || filters.sourceId !== "all" || filters.status !== "all");

  const currentPath = pathname.replace(/\/+$/, "") || "/dashboard";
  const page = PAGES[currentPath];
  if (!page) return <Navigate to="/dashboard" replace />;

  const recordShare = (progress) => setProfile((current) => ({ ...current, ...progress }));
  const openPage = (target) => navigate(target);

  return (
    <WorkspaceShell
      profile={profile}
      pageTitle={page.title}
      onUpgrade={openUpgrade}
      onManage={() => setManageOpen(true)}
      onProfile={() => navigate("/profile")}
    >
      {loading ? <PageLoading /> : loadError ? (
        <section className="rounded-2xl border border-red-200 bg-white p-6" role="alert">
          <p className="text-sm text-red-800">{loadError}</p>
          <Button variant="outline" onClick={load} className="mt-4">Try again</Button>
        </section>
      ) : (
        <>
          {page.key === "overview" && (
            <main className="space-y-6 lg:space-y-8" data-testid="dashboard-page">
              <section className="relative overflow-hidden rounded-[1.5rem] border border-indigo-100 bg-gradient-to-br from-white via-white to-indigo-50/80 p-6 shadow-sm sm:p-8" data-testid="dashboard-welcome">
                <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-indigo-100/70 blur-2xl" />
                <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                  <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                      <Sparkles className="h-3 w-3 text-amber-500" /> Your testimonial studio
                    </span>
                    <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Your customer stories, ready to shine.</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Collect kind words, choose what goes live, and put your best feedback where customers can see it.</p>
                  </div>
                  <div className="flex flex-wrap gap-2" aria-label="Testimonial summary">
                    <div className="rounded-xl border border-white bg-white/90 px-4 py-3 shadow-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Collected</p>
                      <p className="mt-1 font-display text-2xl font-bold leading-none text-slate-950">{items.length}</p>
                    </div>
                    <div className="rounded-xl border border-white bg-white/90 px-4 py-3 shadow-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Approved</p>
                      <p className="mt-1 flex items-center gap-1 font-display text-2xl font-bold leading-none text-emerald-700"><Check className="h-4 w-4" />{approvedCount}</p>
                    </div>
                    <div className="rounded-xl border border-white bg-white/90 px-4 py-3 shadow-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">To review</p>
                      <p className="mt-1 font-display text-2xl font-bold leading-none text-amber-700">{pendingCount}</p>
                    </div>
                  </div>
                </div>
              </section>
              <OnboardingChecklist
                profile={profile}
                items={items}
                onOpenTab={(tab) => openPage({
                  testimonials: "/dashboard/testimonials",
                  form: "/dashboard/forms",
                  widget: "/dashboard/widget",
                }[tab] || "/dashboard")}
                onShare={() => document.getElementById("quick-actions")?.scrollIntoView({ behavior: "smooth", block: "center" })}
                onRefresh={load}
              />
              <QuickActions profile={profile} sources={sources} onShareRecorded={recordShare} />
            </main>
          )}
          {page.key === "testimonials" && (
            <TestimonialsTable
              items={filteredItems}
              totalCount={items.length}
              loading={loading}
              onToggle={toggleApproval}
              onDelete={remove}
              tier={profile.tier}
              onUpgrade={openUpgrade}
              hasFilters={hasFilters}
            />
          )}
          {page.key === "forms" && <FormBuilder profile={profile} onSaved={setProfile} onUpgrade={openUpgrade} />}
          {page.key === "widget" && <WidgetStudio profile={profile} items={items} onSaved={setProfile} onUpgrade={openUpgrade} />}
          {page.key === "analytics" && (
            <Insights items={filteredItems} sources={sources} filters={filters} setFilters={setFilters} />
          )}
          {page.key === "collection-links" && (
            <CollectionLinks
              profileId={profile.id}
              sources={sources}
              onSourceCreated={(source) => setSources((previous) => [...previous, source])}
              onShareRecorded={recordShare}
            />
          )}
          {page.key === "billing" && <BillingPage profile={profile} onChanged={load} />}
        </>
      )}
      <UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} email={profile?.email} onUpgraded={load} />
      <ManagePlanDialog open={manageOpen} onOpenChange={setManageOpen} profile={profile} onChanged={load} />
    </WorkspaceShell>
  );
}
