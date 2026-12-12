import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  FolderKanban,
  Images,
  PenTool,
  Plus,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { AIDiagnosticsBanner } from "../components/AIDiagnosticsBanner";
import { api, type DashboardSummary } from "../api/client";
import { useStudioStore } from "../store/studioStore";

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveSketch, setActiveRender, setStyle, setRoomType } = useStudioStore();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then((data) => {
        setSummary(data);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard."))
      .finally(() => setLoading(false));
  }, []);

  const handleOpenSketchInRenderer = (sketch: DashboardSummary["recent_sketches"][number]) => {
    setActiveSketch(sketch);
    setActiveRender(null);
    navigate("/renderer");
  };

  const handleInspireMe = (item: DashboardSummary["featured_gallery"][number]) => {
    setRoomType(item.room_type);
    setStyle(item.style);
    navigate("/renderer");
  };

  return (
    <AppShell
      title="Studio Dashboard"
      subtitle="Overview of your architectural sketches, AI interior renders, and design projects."
      actions={
        <Link
          to="/renderer"
          className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs sm:text-sm font-medium text-ivory-50 shadow-xs transition hover:bg-charcoal-800"
        >
          <Plus className="h-4 w-4 text-bronze-400" />
          <span>Start New Design</span>
        </Link>
      }
    >
      <div className="space-y-8">
        <AIDiagnosticsBanner diagnostics={summary?.diagnostics ?? null} />

        {error && (
          <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}

        {/* Welcome & Quick Launch */}
        <section className="rounded-3xl border border-sand-200 bg-gradient-to-br from-ivory-50 via-ivory-100 to-ivory-200/80 p-6 sm:p-8 shadow-editorial">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Welcome to InteriorForge Studio</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal-900">
                Transform hand-drawn room sketches into bespoke interior photography.
              </h2>
              <p className="text-sm leading-relaxed text-charcoal-700">
                Upload a pencil sketch, analyze walls and furniture placement with Gemini Vision,
                and render photorealistic rooms in 12 architectural styles.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/renderer"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-6 py-3 text-sm font-medium text-ivory-50 hover:bg-charcoal-800 transition"
              >
                <Wand2 className="h-4 w-4 text-bronze-400" />
                <span>Open AI Interior Renderer</span>
              </Link>
              <Link
                to="/sketch-studio"
                className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-50 px-5 py-3 text-sm font-medium text-charcoal-900 hover:bg-ivory-200 transition"
              >
                <PenTool className="h-4 w-4 text-bronze-600" />
                <span>Sketch Studio</span>
              </Link>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Generated Designs",
                value: summary?.metrics.generated_designs ?? 0,
                icon: Wand2,
                to: "/projects",
              },
              {
                label: "Active Projects",
                value: summary?.metrics.total_projects ?? 0,
                icon: FolderKanban,
                to: "/projects",
              },
              {
                label: "Uploaded Sketches",
                value: summary?.metrics.uploaded_sketches ?? 0,
                icon: Upload,
                to: "/sketch-studio",
              },
              {
                label: "Saved to Gallery",
                value: summary?.metrics.saved_gallery_items ?? 0,
                icon: Images,
                to: "/gallery",
              },
            ].map(({ label, value, icon: Icon, to }) => (
              <Link
                key={label}
                to={to}
                className="rounded-2xl border border-sand-200 bg-ivory-50/90 p-4 transition hover:border-bronze-400 hover:shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-charcoal-700/80">{label}</span>
                  <Icon className="h-4 w-4 text-bronze-600" />
                </div>
                <div className="mt-2 font-serif text-3xl font-semibold text-charcoal-900">
                  {loading ? "—" : value}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Projects & Recently Uploaded Sketches */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <section className="lg:col-span-7 rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-sand-200">
              <div>
                <h3 className="font-serif text-xl font-semibold text-charcoal-900">
                  Recent Projects
                </h3>
                <p className="text-xs text-charcoal-700/75">
                  Reopen room iterations and version histories
                </p>
              </div>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-bronze-700 hover:text-charcoal-900"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!loading && (summary?.recent_projects.length ?? 0) === 0 ? (
              <div className="py-10 text-center space-y-3">
                <FolderKanban className="mx-auto h-8 w-8 text-bronze-500/70" />
                <p className="text-sm text-charcoal-700">
                  No projects yet. Generate your first interior render to automatically create a
                  project.
                </p>
                <Link
                  to="/renderer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-900 px-4 py-2 text-xs font-medium text-ivory-50"
                >
                  Start First Design
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {summary?.recent_projects.map((proj) => (
                  <Link
                    key={proj.id}
                    to={`/projects?id=${proj.id}`}
                    className="group overflow-hidden rounded-xl border border-sand-200 bg-ivory-100 transition hover:border-bronze-400"
                  >
                    <div className="aspect-[16/10] bg-ivory-200 overflow-hidden">
                      {proj.cover_image_url ? (
                        <img
                          src={proj.cover_image_url}
                          alt={proj.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-charcoal-700/60">
                          No render yet
                        </div>
                      )}
                    </div>
                    <div className="p-3.5">
                      <div className="truncate font-medium text-sm text-charcoal-900">
                        {proj.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-charcoal-700/75">
                        <span>{proj.room_type}</span>
                        <span>{proj.render_count} version(s)</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-sand-200">
              <div>
                <h3 className="font-serif text-xl font-semibold text-charcoal-900">
                  Recent Sketches
                </h3>
                <p className="text-xs text-charcoal-700/75">
                  Click any sketch to load it in the AI Renderer
                </p>
              </div>
              <Link
                to="/sketch-studio"
                className="inline-flex items-center gap-1 text-xs font-medium text-bronze-700 hover:text-charcoal-900"
              >
                <span>Sketch Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!loading && (summary?.recent_sketches.length ?? 0) === 0 ? (
              <div className="py-10 text-center space-y-3">
                <Upload className="mx-auto h-8 w-8 text-bronze-500/70" />
                <p className="text-sm text-charcoal-700">
                  No uploaded sketches yet. Upload your pencil sketch or try a studio sample.
                </p>
                <Link
                  to="/renderer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-ivory-100 px-4 py-2 text-xs font-medium text-charcoal-900"
                >
                  Upload Sketch
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {summary?.recent_sketches.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => handleOpenSketchInRenderer(sk)}
                    className="flex w-full items-center gap-3.5 rounded-xl border border-sand-200 bg-ivory-100 p-2.5 text-left transition hover:border-bronze-400 hover:bg-ivory-200/70"
                  >
                    <img
                      src={sk.image_url}
                      alt={sk.original_filename}
                      className="h-14 w-16 shrink-0 rounded-lg border border-sand-200 object-cover bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-charcoal-900">
                        {sk.original_filename}
                      </div>
                      <div className="text-xs text-charcoal-700/75">
                        {sk.width} × {sk.height} px
                      </div>
                    </div>
                    <span className="text-xs font-medium text-bronze-700 shrink-0">Render →</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Featured Interior Design Inspirations */}
        <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-sand-200">
            <div>
              <h3 className="font-serif text-xl font-semibold text-charcoal-900">
                Featured Interior Inspirations
              </h3>
              <p className="text-xs text-charcoal-700/75">
                Select any style direction to prefill your next AI Interior Render
              </p>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1 text-xs font-medium text-bronze-700 hover:text-charcoal-900"
            >
              <span>Full Design Gallery</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {summary?.featured_gallery.map((item) => (
              <div
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-sand-200 bg-ivory-100 flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-ivory-200">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] uppercase tracking-wider text-bronze-700">
                      {item.room_type} · {item.style}
                    </div>
                    <h4 className="mt-1 font-serif text-base font-semibold text-charcoal-900">
                      {item.title}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs text-charcoal-700">
                      {item.description}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => handleInspireMe(item)}
                    className="w-full rounded-xl border border-sand-300 bg-ivory-50 py-2 text-xs font-medium text-charcoal-900 transition hover:bg-charcoal-900 hover:text-ivory-50"
                  >
                    Use Style in Renderer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
