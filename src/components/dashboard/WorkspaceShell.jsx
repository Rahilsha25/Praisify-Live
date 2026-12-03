import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  BarChart3,
  CreditCard,
  FileText,
  House,
  LayoutTemplate,
  Link2,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UsersRound,
  WandSparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { DashboardHeader } from "./DashboardHeader";

const GROUPS = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", to: "/dashboard", icon: House, end: true },
      { label: "Testimonials", to: "/dashboard/testimonials", icon: MessageSquareQuote },
      { label: "Forms", to: "/dashboard/forms", icon: FileText },
      { label: "Collection Links", to: "/dashboard/collection-links", icon: Link2 },
      { label: "Widget Studio", to: "/dashboard/widget", icon: LayoutTemplate },
      { label: "Analytics & Reports", to: "/dashboard/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Management",
    items: [
      { label: "Automations", icon: Zap, unavailable: true },
      { label: "Team & Members", icon: UsersRound, unavailable: true },
      { label: "Settings", to: "/profile", icon: Settings },
      { label: "Billing & Subscription", to: "/dashboard/billing", icon: CreditCard },
    ],
  },
];

function NavigationContent({ collapsed, onNavigate, onToggleCollapsed }) {
  return (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 shrink-0 items-center border-b border-slate-100 px-4 ${collapsed ? "justify-center px-2" : "justify-between"}`}>
        <Link to="/dashboard" onClick={onNavigate} className={`flex min-w-0 items-center gap-3 ${collapsed ? "" : "pr-2"}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 font-display text-xl font-extrabold text-white">p</span>
          {!collapsed && <span className="truncate font-display text-lg font-extrabold tracking-tight text-slate-950">Praisify<span className="text-amber-500">.</span></span>}
        </Link>
        {onToggleCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={onToggleCollapsed}
            className="h-8 w-8 shrink-0 text-slate-500 hover:text-indigo-700"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        )}
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Workspace navigation">
        {GROUPS.map((group) => (
          <section key={group.label} className="space-y-1">
            {!collapsed && <h2 className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{group.label}</h2>}
            {group.items.map(({ label, to, icon: Icon, end, unavailable }) => (
              to ? (
                <NavLink
                  key={label}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${collapsed ? "justify-center px-2" : ""} ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ) : (
                <div
                  key={label}
                  aria-disabled="true"
                  title={collapsed ? `${label} — not available yet` : "Requires backend feature work"}
                  className={`flex min-h-10 cursor-not-allowed items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-400 ${collapsed ? "justify-center px-2" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <><span className="truncate">{label}</span><span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">Planned</span></>}
                </div>
              )
            ))}
          </section>
        ))}
      </nav>
      {!collapsed && (
        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <WandSparkles className="h-4 w-4 text-indigo-600" />
              More workspace tools
            </div>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">Automations and team workspaces are not available yet.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function WorkspaceShell({
  profile,
  pageTitle,
  onUpgrade,
  onManage,
  onProfile,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 md:block ${collapsed ? "w-[76px]" : "w-64"}`}
      >
        <NavigationContent collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)} />
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[min(84vw,300px)] p-0 md:hidden">
          <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
          <SheetDescription className="sr-only">Navigate Praisify workspace sections.</SheetDescription>
          <NavigationContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <DashboardHeader
          profile={profile}
          pageTitle={pageTitle}
          onUpgrade={onUpgrade}
          onManage={onManage}
          onProfile={onProfile}
          onOpenNavigation={() => setMobileOpen(true)}
        />
        <div className="mx-auto max-w-[1600px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs text-slate-500">
            <Link to="/dashboard" className="hover:text-indigo-700">Workspace</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-medium text-slate-700">{pageTitle}</span>
          </nav>
          {children}
        </div>
      </div>
    </div>
  );
}
