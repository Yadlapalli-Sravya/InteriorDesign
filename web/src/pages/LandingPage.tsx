import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  Download,
  Eye,
  FolderKanban,
  Layers,
  PenTool,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  Wand2,
} from "lucide-react";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import { api, type GalleryItem, type StyleOption } from "../api/client";
import { useStudioStore } from "../store/studioStore";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Upload Hand-Drawn Sketch",
    description:
      "Drop a pencil room sketch, architectural elevation, or rough layout photo in PNG or JPEG format.",
    icon: Upload,
  },
  {
    step: "02",
    title: "AI Spatial Understanding",
    description:
      "Gemini Vision inspects walls, ceiling height, windows, doors, and furniture coordinates to lock proportions.",
    icon: Eye,
  },
  {
    step: "03",
    title: "Curate Style & Materials",
    description:
      "Direct 12 architectural styles, color palettes, stone and timber materials, lighting moods, and camera framing.",
    icon: Layers,
  },
  {
    step: "04",
    title: "Render & Download HD",
    description:
      "Image-to-image FLUX transforms your sketch strokes into photorealistic interiors ready for 1024px+ PNG download.",
    icon: Download,
  },
];

const PLATFORM_FEATURES = [
  {
    title: "Layout & Perspective Fidelity",
    description:
      "Passes your sketch directly as a visual structural reference so wall geometry, windows, and seating positions remain faithful.",
    icon: ShieldCheck,
  },
  {
    title: "Architectural Sketch Studio",
    description:
      "Crop, rotate, convert to grayscale, run Canny edge detection, and enhance faint graphite lines non-destructively.",
    icon: PenTool,
  },
  {
    title: "Material & Lighting Direction",
    description:
      "Combine honed marble, natural oak, velvet, brass, and five calibrated architectural lighting scenarios.",
    icon: Sun,
  },
  {
    title: "Multi-Version Project Workspace",
    description:
      "Organize rooms into persistent studio projects, compare iterations side-by-side, and save favorites to your gallery.",
    icon: FolderKanban,
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const setStyle = useStudioStore((s) => s.setStyle);
  const [styles, setStyles] = useState<StyleOption[]>([]);
  const [galleryPreview, setGalleryPreview] = useState<GalleryItem[]>([]);

  useEffect(() => {
    api
      .getRenderOptions()
      .then((res) => setStyles(res.styles))
      .catch(() => {});
    api
      .listGallery()
      .then((items) => setGalleryPreview(items.slice(0, 6)))
      .catch(() => {});
  }, []);

  const handleTryStyle = (styleName: string) => {
    setStyle(styleName);
    navigate("/renderer");
  };

  return (
    <div className="min-h-screen bg-ivory-100 text-charcoal-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-sand-200/80 bg-ivory-100/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-8 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal-900 text-bronze-400 shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif text-xl font-semibold tracking-tight text-charcoal-900">
                InteriorForge <span className="text-bronze-600">AI</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-charcoal-700/70">
                Architectural Visualization Studio
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-charcoal-700">
            <a href="#transformation" className="hover:text-charcoal-900 transition">
              Transformation
            </a>
            <a href="#how-it-works" className="hover:text-charcoal-900 transition">
              How It Works
            </a>
            <a href="#styles" className="hover:text-charcoal-900 transition">
              Styles
            </a>
            <a href="#examples" className="hover:text-charcoal-900 transition">
              Examples
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center rounded-full border border-sand-300 bg-ivory-50 px-4 py-2 text-xs font-medium text-charcoal-900 transition hover:bg-ivory-200"
            >
              Studio Dashboard
            </Link>
            <Link
              to="/renderer"
              className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs sm:text-sm font-medium text-ivory-50 shadow-sm transition hover:bg-charcoal-800"
            >
              <span>Start Designing</span>
              <ArrowRight className="h-4 w-4 text-bronze-400" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sand-200 bg-gradient-to-b from-ivory-50 via-ivory-100 to-ivory-200/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 px-4 sm:px-8 py-14 sm:py-20 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-50 px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.14em] text-bronze-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-bronze-600" />
              <span>AI Interior Architecture Platform</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight text-charcoal-900">
              Design Your Dream Home with AI
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-charcoal-700">
              Turn your hand-drawn interior sketches into breathtaking photorealistic spaces.
              Imagine it. Sketch it. Transform it.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/renderer"
                className="inline-flex items-center gap-2.5 rounded-full bg-charcoal-900 px-7 py-3.5 text-sm font-medium text-ivory-50 shadow-editorial transition hover:-translate-y-0.5 hover:bg-charcoal-800"
              >
                <Wand2 className="h-4 w-4 text-bronze-400" />
                <span>Start Designing</span>
              </Link>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-50 px-7 py-3.5 text-sm font-medium text-charcoal-900 transition hover:bg-ivory-200"
              >
                <span>Explore Designs</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-sand-200/90 max-w-lg">
              <div>
                <div className="font-serif text-2xl font-semibold text-charcoal-900">12</div>
                <div className="text-xs text-charcoal-700/80">Curated Interior Styles</div>
              </div>
              <div>
                <div className="font-serif text-2xl font-semibold text-charcoal-900">10</div>
                <div className="text-xs text-charcoal-700/80">Architectural Room Types</div>
              </div>
              <div>
                <div className="font-serif text-2xl font-semibold text-charcoal-900">HD</div>
                <div className="text-xs text-charcoal-700/80">1024px+ PNG Exports</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-sand-200 bg-ivory-200 shadow-editorial-lg">
              <img
                src="/media/hero/hero-living-room.png"
                alt="Luxury contemporary living room rendered in warm ivory, travertine, and oak"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/25 bg-charcoal-950/70 px-5 py-3.5 text-ivory-50 backdrop-blur-md flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-bronze-400">
                    Editorial Living Sanctuary
                  </div>
                  <div className="text-sm font-medium">
                    Warm Travertine, Fluted Oak & Champagne Brass
                  </div>
                </div>
                <Link
                  to="/renderer"
                  className="shrink-0 rounded-full bg-bronze-500 px-3.5 py-1.5 text-xs font-medium text-ivory-50 hover:bg-bronze-400 transition"
                >
                  Try Studio
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Sketch-to-Realistic Transformation Showcase */}
      <section id="transformation" className="mx-auto max-w-7xl px-4 sm:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7">
            <BeforeAfterSlider
              beforeUrl="/media/hero/hero-sketch.png"
              afterUrl="/media/hero/hero-render.png"
              beforeLabel="Hand-Drawn Pencil Sketch"
              afterLabel="InteriorForge AI Render"
              aspectClass="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
              Structural Precision
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-charcoal-900">
              Your exact room layout, elevated to studio photography.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-charcoal-700">
              Drag the architectural slider to inspect how pencil walls, window openings, sofa
              contours, and perspective lines remain anchored while surface materials, shadows, and
              daylight come alive.
            </p>
            <ul className="space-y-3 pt-2 text-sm text-charcoal-800">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-bronze-600 shrink-0" />
                <span>Preserves structural walls, doors, windows, and ceiling geometry</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-bronze-600 shrink-0" />
                <span>Gemini Vision detects furniture zones & room dimensions automatically</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-bronze-600 shrink-0" />
                <span>Image-to-image FLUX generation renders realistic wood, stone, and fabric</span>
              </li>
            </ul>
            <div className="pt-3 flex flex-wrap gap-3">
              <Link
                to="/renderer"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-6 py-3 text-sm font-medium text-ivory-50 hover:bg-charcoal-800 transition"
              >
                <span>Upload Your Sketch</span>
                <ArrowRight className="h-4 w-4 text-bronze-400" />
              </Link>
              <Link
                to="/sketch-studio"
                className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-50 px-6 py-3 text-sm font-medium text-charcoal-900 hover:bg-ivory-200 transition"
              >
                <span>Open Sketch Studio</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-sand-200 bg-ivory-200/60 py-16 sm:py-22"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
              Studio Workflow
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-charcoal-900">
              From Graphite Lines to Architectural Reality
            </h2>
            <p className="mt-3 text-sm sm:text-base text-charcoal-700">
              A disciplined four-stage visualization pipeline engineered for interior architects,
              homeowners, and spatial designers.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map(({ step, title, description, icon: Icon }) => (
              <div
                key={step}
                className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-editorial transition hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-2xl font-semibold text-bronze-500">{step}</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-200 text-charcoal-900">
                    <Icon className="h-5 w-5 text-bronze-600" />
                  </div>
                </div>
                <h3 className="mt-5 font-serif text-xl font-semibold text-charcoal-900">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-charcoal-700">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Interior Design Styles */}
      <section id="styles" className="mx-auto max-w-7xl px-4 sm:px-8 py-16 sm:py-22">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
              Architectural Vocabulary
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-charcoal-900">
              12 Curated Interior Design Styles
            </h2>
          </div>
          <Link
            to="/renderer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-bronze-700 hover:text-charcoal-900"
          >
            <span>Open All Styles in Renderer</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {styles.map((style) => (
            <button
              key={style.name}
              type="button"
              onClick={() => handleTryStyle(style.name)}
              className="group text-left overflow-hidden rounded-2xl border border-sand-200 bg-ivory-50 shadow-xs transition hover:-translate-y-1 hover:shadow-editorial"
            >
              <div className="aspect-[4/3] overflow-hidden bg-ivory-200">
                <img
                  src={style.image}
                  alt={style.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <div className="font-serif text-base font-semibold text-charcoal-900">
                  {style.name}
                </div>
                <div className="mt-1 line-clamp-2 text-xs text-charcoal-700/85">
                  {style.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Example AI-Generated Interiors */}
      <section id="examples" className="border-t border-sand-200 bg-ivory-50 py-16 sm:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
                Curated Portfolio
              </div>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-charcoal-900">
                Example Interior Visualizations
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-ivory-100 px-5 py-2 text-xs font-medium text-charcoal-900 hover:bg-ivory-200"
            >
              <span>Browse Full Gallery</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {galleryPreview.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group overflow-hidden rounded-2xl border border-sand-200 bg-ivory-100 shadow-xs transition hover:-translate-y-1 hover:shadow-editorial"
              >
                <div className="aspect-[4/3] overflow-hidden bg-ivory-200">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-bronze-700">
                    <span>{item.room_type}</span>
                    <span>{item.style}</span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-charcoal-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-charcoal-700">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Key Platform Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-16 sm:py-22">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PLATFORM_FEATURES.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="flex items-start gap-4 rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-charcoal-900 text-bronze-400">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-charcoal-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-700">{description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-3xl border border-sand-300 bg-charcoal-900 px-6 sm:px-12 py-12 text-ivory-50 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-editorial-lg">
          <div className="max-w-2xl">
            <div className="text-xs uppercase tracking-[0.2em] text-bronze-400">
              Ready to Visualize
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold">
              Transform your next room sketch in seconds.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ivory-200/80">
              Launch the AI Interior Renderer with built-in sample pencil sketches or upload your
              own architectural drawing.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/renderer"
              className="inline-flex items-center gap-2 rounded-full bg-bronze-500 px-7 py-3.5 text-sm font-medium text-ivory-50 hover:bg-bronze-400 transition"
            >
              <Wand2 className="h-4 w-4" />
              <span>Start Designing</span>
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-ivory-200/25 px-7 py-3.5 text-sm font-medium text-ivory-50 hover:bg-white/10 transition"
            >
              <span>Open Dashboard</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sand-200 bg-ivory-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <Compass className="h-5 w-5 text-bronze-600" />
              <span className="font-serif text-lg font-semibold text-charcoal-900">
                InteriorForge AI
              </span>
            </div>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-charcoal-700/85">
              AI-powered interior home design studio converting hand-drawn room sketches into
              photorealistic architectural visualizations.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-medium text-charcoal-700">
            <Link to="/dashboard" className="hover:text-charcoal-900">
              Dashboard
            </Link>
            <Link to="/renderer" className="hover:text-charcoal-900">
              AI Interior Renderer
            </Link>
            <Link to="/sketch-studio" className="hover:text-charcoal-900">
              Sketch Studio
            </Link>
            <Link to="/gallery" className="hover:text-charcoal-900">
              Design Gallery
            </Link>
            <Link to="/projects" className="hover:text-charcoal-900">
              My Projects
            </Link>
            <Link to="/settings" className="hover:text-charcoal-900">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
