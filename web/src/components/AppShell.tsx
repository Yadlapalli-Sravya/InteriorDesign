import React, { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  Compass,
  FolderKanban,
  Images,
  LayoutDashboard,
  Menu,
  PenTool,
  Settings,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "AI Interior Renderer", to: "/renderer", icon: Wand2 },
  { label: "Sketch Studio", to: "/sketch-studio", icon: PenTool },
  { label: "Design Gallery", to: "/gallery", icon: Images },
  { label: "My Projects", to: "/projects", icon: FolderKanban },
  { label: "Settings", to: "/settings", icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({ title, subtitle, actions, children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-ivory-50 px-5 py-6">
      <div>
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="group flex items-center gap-3 px-2 pb-6 border-b border-sand-200"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal-900 text-bronze-400 shadow-sm transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="font-serif text-lg font-semibold tracking-tight text-charcoal-900">
              InteriorForge <span className="text-bronze-600">AI</span>
            </div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-charcoal-700/70">
              Architecture Studio
            </div>
          </div>
        </Link>

        <nav className="mt-6 space-y-1.5" aria-label="Studio navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-charcoal-900 text-ivory-50 shadow-sm"
                    : "text-charcoal-700 hover:bg-ivory-200 hover:text-charcoal-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 ${isActive ? "text-bronze-400" : "text-bronze-600"}`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 pt-6 border-t border-sand-200">
        <div className="rounded-2xl border border-sand-200 bg-ivory-200/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-bronze-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Sketch-to-HD Engine</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-charcoal-700">
            Upload a hand-drawn room sketch to preserve layout, windows, doors, and furniture perspective.
          </p>
          <Link
            to="/renderer"
            onClick={() => setMobileOpen(false)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-bronze-600 px-3 py-2 text-xs font-medium text-ivory-50 transition hover:bg-bronze-700"
          >
            <Wand2 className="h-3.5 w-3.5" />
            New Interior Render
          </Link>
        </div>

        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="block px-3 py-1.5 text-xs font-medium text-charcoal-700/75 hover:text-charcoal-900"
        >
          ← Back to Studio Showcase
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory-100 text-charcoal-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-sand-200 bg-ivory-50 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal-950/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-sand-200 bg-ivory-50 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-charcoal-700 hover:bg-ivory-200"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-sand-200/80 bg-ivory-100/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-8 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-xl border border-sand-200 bg-ivory-50 p-2 text-charcoal-900 hover:bg-ivory-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-serif text-xl sm:text-2xl font-semibold text-charcoal-900">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs sm:text-sm text-charcoal-700/80">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-8 py-7 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
};
