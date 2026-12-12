import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FolderPlus,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { AIDiagnosticsBanner } from "../components/AIDiagnosticsBanner";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import {
  api,
  type ProjectSummary,
  type RendererCatalog,
  type SampleSketch,
} from "../api/client";
import { useStudioStore } from "../store/studioStore";

const LOADING_STEPS = [
  "Validating architectural sketch geometry...",
  "Mapping wall planes, doors, windows & furniture placement...",
  "Translating pencil strokes into marble, wood & textile materials...",
  "Synthesizing calibrated lighting & photorealistic HD render...",
];

export const AIRenderer: React.FC = () => {
  const {
    activeProjectId,
    activeSketch,
    activeProcessedSketch,
    analysisResult,
    activeRender,
    roomType,
    style,
    colorPalette,
    customColors,
    materials,
    lighting,
    cameraView,
    resolution,
    customPrompt,
    setActiveProjectId,
    setActiveSketch,
    setAnalysisResult,
    setActiveRender,
    setRoomType,
    setStyle,
    setColorPalette,
    setCustomColors,
    toggleMaterial,
    setLighting,
    setCameraView,
    setResolution,
    setCustomPrompt,
    resetWorkflow,
  } = useStudioStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const [catalog, setCatalog] = useState<RendererCatalog | null>(null);
  const [samples, setSamples] = useState<SampleSketch[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectName, setProjectName] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [savingGallery, setSavingGallery] = useState(false);

  const [promptPreview, setPromptPreview] = useState("");
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    api.getRenderOptions().then(setCatalog).catch(() => {});
    api
      .getSamples()
      .then((res) => setSamples(res.samples.filter((s) => s.available)))
      .catch(() => {});
    api.listProjects().then(setProjects).catch(() => {});
  }, []);

  useEffect(() => {
    if (!generating) return;
    const timer = window.setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [generating]);

  useEffect(() => {
    if (!catalog) return;
    const handle = window.setTimeout(() => {
      api
        .buildPromptPreview({
          analysis: analysisResult?.summary_text || activeSketch?.analysis_text || "",
          room_type: roomType,
          style,
          color_palette: colorPalette,
          custom_colors: customColors,
          materials,
          lighting,
          camera_view: cameraView,
          custom_prompt: customPrompt,
        })
        .then((res) => setPromptPreview(res.prompt))
        .catch(() => {});
    }, 250);
    return () => window.clearTimeout(handle);
  }, [
    catalog,
    analysisResult,
    activeSketch,
    roomType,
    style,
    colorPalette,
    customColors,
    materials,
    lighting,
    cameraView,
    customPrompt,
  ]);

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    setStatusNote(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".png") && !lower.endsWith(".jpg") && !lower.endsWith(".jpeg")) {
      setErrorMsg("Unsupported file type. Please upload a PNG, JPG, or JPEG sketch.");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await api.uploadSketch(file, activeProjectId);
      setActiveSketch(uploaded);
      setActiveRender(null);
      setStatusNote(`Uploaded "${uploaded.original_filename}" (${uploaded.width} × ${uploaded.height} px).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSampleLoad = async (sampleId: string) => {
    setErrorMsg(null);
    setStatusNote(null);
    setUploading(true);
    try {
      const uploaded = await api.loadSampleSketch(sampleId, activeProjectId);
      setActiveSketch(uploaded);
      setActiveRender(null);
      const matchedSample = samples.find((s) => s.id === sampleId);
      if (matchedSample?.room_type) {
        setRoomType(matchedSample.room_type);
      }
      setStatusNote(`Loaded studio sample "${uploaded.original_filename}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load sample sketch.");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzeSketch = async () => {
    if (!activeSketch) {
      setErrorMsg("Upload or select a sketch before running AI analysis.");
      return;
    }
    setErrorMsg(null);
    setAnalyzing(true);
    try {
      const res = await api.analyzeSketch(activeSketch.id);
      setAnalysisResult(res);
      setStatusNote(`Sketch analyzed with ${res.model}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sketch analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    if (!activeSketch) {
      setErrorMsg("Please upload a hand-drawn interior sketch in Step 1 first.");
      return;
    }
    setErrorMsg(null);
    setStatusNote(null);
    setLoadingStepIdx(0);
    setGenerating(true);

    try {
      const render = await api.generateRender({
        sketch_id: activeSketch.id,
        processed_sketch_id: activeProcessedSketch?.id ?? null,
        project_id: activeProjectId,
        project_name: projectName.trim() || null,
        room_type: roomType,
        style,
        color_palette: colorPalette,
        custom_colors: customColors,
        materials,
        lighting,
        camera_view: cameraView,
        custom_prompt: customPrompt,
        analysis_summary: analysisResult?.summary_text || activeSketch.analysis_text || "",
        run_analysis_if_missing: true,
        resolution,
      });

      setActiveRender(render);
      if (render.project_id) {
        setActiveProjectId(render.project_id);
        api.listProjects().then(setProjects).catch(() => {});
      }
      setStatusNote(`Rendered ${render.style} ${render.room_type} (v${render.version_number}).`);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Interior generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToGallery = async () => {
    if (!activeRender) return;
    setSavingGallery(true);
    try {
      await api.saveRenderToGallery(activeRender.id);
      setActiveRender({ ...activeRender, is_saved_to_gallery: true });
      setStatusNote("Saved to your personal Design Gallery.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save to gallery.");
    } finally {
      setSavingGallery(false);
    }
  };

  const handleStartNewProject = () => {
    resetWorkflow();
    setActiveProjectId(null);
    setProjectName("");
    setErrorMsg(null);
    setStatusNote(null);
  };

  const previewSketchUrl = activeProcessedSketch?.processed_image_url || activeSketch?.image_url;

  return (
    <AppShell
      title="AI Interior Renderer"
      subtitle="Upload a pencil sketch, analyze spatial layout, and render photorealistic interiors."
      actions={
        <button
          type="button"
          onClick={handleStartNewProject}
          className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-ivory-50 px-4 py-2 text-xs font-medium text-charcoal-900 hover:bg-ivory-200"
        >
          <RotateCcw className="h-3.5 w-3.5 text-bronze-600" />
          <span>New Project</span>
        </button>
      }
    >
      <div className="space-y-8">
        <AIDiagnosticsBanner diagnostics={catalog?.diagnostics ?? null} />

        {errorMsg && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-900 shadow-xs">
            <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Generation Notice</p>
              <p className="mt-0.5 text-xs sm:text-sm leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        )}

        {statusNote && !errorMsg && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-sand-300 bg-ivory-50 px-4 py-3 text-xs sm:text-sm text-charcoal-900">
            <Check className="h-4 w-4 text-bronze-600 shrink-0" />
            <span>{statusNote}</span>
          </div>
        )}

        {/* Loading Overlay Card during Generation */}
        <AnimatePresence>
          {generating && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-3xl border border-bronze-400/50 bg-charcoal-900 px-6 py-10 text-center text-ivory-50 shadow-editorial-lg"
            >
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-bronze-400" />
              <h3 className="mt-4 font-serif text-2xl font-semibold">
                Crafting Your Photorealistic Interior
              </h3>
              <p className="mt-2 text-sm text-ivory-200/85">{LOADING_STEPS[loadingStepIdx]}</p>
              <div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 text-xs text-bronze-400">
                <span>Style: {style}</span>
                <span>•</span>
                <span>{roomType}</span>
                <span>•</span>
                <span>{resolution}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STEP 7: Results Showcase (Displayed prominently after successful generation) */}
        {activeRender && (
          <section
            ref={resultsRef}
            className="rounded-3xl border border-bronze-400/50 bg-ivory-50 p-6 sm:p-8 shadow-editorial-lg space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sand-200">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Render Complete · Version {activeRender.version_number}</span>
                </div>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-charcoal-900">
                  {activeRender.style} {activeRender.room_type}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={activeRender.download_url}
                  download
                  className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs sm:text-sm font-medium text-ivory-50 hover:bg-charcoal-800 transition"
                >
                  <Download className="h-4 w-4 text-bronze-400" />
                  <span>Download HD PNG</span>
                </a>
                <button
                  type="button"
                  disabled={savingGallery || activeRender.is_saved_to_gallery}
                  onClick={handleSaveToGallery}
                  className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-100 px-4 py-2.5 text-xs sm:text-sm font-medium text-charcoal-900 hover:bg-ivory-200 disabled:opacity-60 transition"
                >
                  <Bookmark className="h-4 w-4 text-bronze-600" />
                  <span>
                    {activeRender.is_saved_to_gallery ? "Saved in Gallery" : "Save to Gallery"}
                  </span>
                </button>
              </div>
            </div>

            {/* Metadata Chips */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-sand-200 bg-ivory-200 px-3 py-1 font-medium">
                Room: {activeRender.room_type}
              </span>
              <span className="rounded-full border border-sand-200 bg-ivory-200 px-3 py-1 font-medium">
                Style: {activeRender.style}
              </span>
              <span className="rounded-full border border-sand-200 bg-ivory-200 px-3 py-1 font-medium">
                Resolution: {activeRender.resolution_label}
              </span>
              <span className="rounded-full border border-sand-200 bg-ivory-200 px-3 py-1 font-medium">
                Lighting: {activeRender.lighting}
              </span>
              <span className="rounded-full border border-sand-200 bg-ivory-200 px-3 py-1 font-medium">
                Palette: {activeRender.color_palette}
              </span>
            </div>

            {/* Interactive Before & After Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-charcoal-700">
                  Interactive Before & After Slider
                </div>
                <BeforeAfterSlider
                  beforeUrl={activeRender.sketch_url}
                  afterUrl={activeRender.image_url}
                  beforeLabel="Original Pencil Sketch"
                  afterLabel={`${activeRender.style} Render`}
                  aspectClass="aspect-square"
                />
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-4">
                <div className="rounded-2xl border border-sand-200 bg-ivory-100 p-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal-700/80">
                    Original Pencil Sketch
                  </div>
                  <img
                    src={activeRender.sketch_url}
                    alt="Original interior pencil sketch"
                    className="aspect-[4/3] w-full rounded-xl object-cover bg-white border border-sand-200"
                  />
                </div>
                <div className="rounded-2xl border border-sand-200 bg-ivory-100 p-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-bronze-700">
                    AI Photorealistic Output
                  </div>
                  <img
                    src={activeRender.image_url}
                    alt="AI generated photorealistic interior"
                    className="aspect-[4/3] w-full rounded-xl object-cover border border-sand-200"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sand-200">
              <div className="text-xs text-charcoal-700">
                Engine: <span className="font-medium">{activeRender.model_name}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="inline-flex items-center gap-2 rounded-full border border-charcoal-900 bg-ivory-50 px-5 py-2 text-xs sm:text-sm font-medium text-charcoal-900 hover:bg-charcoal-900 hover:text-ivory-50 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Generate Another Version</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartNewProject}
                  className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-ivory-100 px-5 py-2 text-xs sm:text-sm font-medium text-charcoal-900 hover:bg-ivory-200 transition"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-bronze-600" />
                  <span>Start New Project</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Main 2-Column Studio Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left Column: Step 1 Upload + Step 5 AI Sketch Analysis */}
          <div className="xl:col-span-5 space-y-6">
            {/* Step 1: Upload Sketch */}
            <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze-600">
                    Step 01
                  </span>
                  <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                    Upload Interior Sketch
                  </h2>
                </div>
                {activeSketch && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSketch(null);
                      setActiveRender(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelected(f);
                  e.target.value = "";
                }}
              />

              {!activeSketch ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center cursor-pointer transition ${
                    dragActive
                      ? "border-bronze-600 bg-bronze-400/10"
                      : "border-sand-300 bg-ivory-100 hover:border-bronze-500 hover:bg-ivory-200/60"
                  }`}
                >
                  {uploading ? (
                    <Loader2 className="h-9 w-9 animate-spin text-bronze-600" />
                  ) : (
                    <UploadCloud className="h-9 w-9 text-bronze-600" />
                  )}
                  <p className="mt-3 text-sm font-medium text-charcoal-900">
                    {uploading
                      ? "Validating & uploading sketch..."
                      : "Drag & drop your room sketch here"}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-700/80">
                    Supports pencil sketches, architectural drawings & room layouts (PNG, JPG, JPEG)
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-charcoal-900 px-4 py-2 text-xs font-medium text-ivory-50">
                    <ImagePlus className="h-3.5 w-3.5 text-bronze-400" />
                    Browse Files
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-white">
                    <img
                      src={previewSketchUrl}
                      alt={activeSketch.original_filename}
                      className="max-h-80 w-full object-contain bg-ivory-100"
                    />
                    {activeProcessedSketch && (
                      <span className="absolute top-3 left-3 rounded-full bg-charcoal-900/80 px-2.5 py-1 text-[11px] font-medium text-ivory-50">
                        Using Sketch Studio Preprocessed Version
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-700">
                    <span className="truncate max-w-[210px] font-medium">
                      {activeSketch.original_filename} ({activeSketch.width}×{activeSketch.height})
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to="/sketch-studio"
                        className="rounded-lg border border-sand-300 bg-ivory-100 px-2.5 py-1 font-medium text-charcoal-900 hover:bg-ivory-200"
                      >
                        Refine in Studio
                      </Link>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-sand-300 bg-ivory-100 px-2.5 py-1 font-medium text-charcoal-900 hover:bg-ivory-200"
                      >
                        Replace
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Built-in Sample Sketches */}
              {samples.length > 0 && (
                <div className="pt-3 border-t border-sand-200">
                  <div className="text-xs font-semibold uppercase tracking-wider text-charcoal-700/80">
                    Or Try a Studio Sample Sketch
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {samples.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSampleLoad(s.id)}
                        className="flex items-center gap-2.5 rounded-xl border border-sand-200 bg-ivory-100 p-2 text-left transition hover:border-bronze-500"
                      >
                        <img
                          src={s.image_url}
                          alt={s.title}
                          className="h-10 w-12 rounded-lg object-cover border border-sand-200 bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-charcoal-900">
                            {s.room_type}
                          </div>
                          <div className="truncate text-[10px] text-charcoal-700/75">
                            Sample Sketch
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Step 5: AI Sketch Analysis */}
            <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze-600">
                    Step 05
                  </span>
                  <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                    AI Sketch Analysis
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={!activeSketch || analyzing}
                  onClick={handleAnalyzeSketch}
                  className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-900 px-4 py-2 text-xs font-medium text-ivory-50 hover:bg-charcoal-800 disabled:opacity-50 transition"
                >
                  {analyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-bronze-400" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-bronze-400" />
                  )}
                  <span>{analyzing ? "Analyzing..." : "Analyze Sketch"}</span>
                </button>
              </div>

              {analysisResult ? (
                <div className="space-y-3 rounded-xl border border-sand-200 bg-ivory-100 p-4 text-xs">
                  <div className="flex flex-wrap gap-2 pb-2 border-b border-sand-200">
                    <span className="rounded-full bg-charcoal-900 px-2.5 py-0.5 text-ivory-50">
                      Detected: {analysisResult.structured.detected_room_type}
                    </span>
                    <span className="rounded-full bg-bronze-600 px-2.5 py-0.5 text-ivory-50">
                      Suggested: {analysisResult.structured.recommended_style}
                    </span>
                  </div>
                  <div className="space-y-2 text-charcoal-800 leading-relaxed">
                    <p>
                      <strong>Structure:</strong> {analysisResult.structured.room_structure}
                    </p>
                    <p>
                      <strong>Walls:</strong> {analysisResult.structured.wall_positions}
                    </p>
                    <p>
                      <strong>Doors & Windows:</strong>{" "}
                      {analysisResult.structured.doors_and_windows}
                    </p>
                    <p>
                      <strong>Furniture:</strong> {analysisResult.structured.furniture_placement}
                    </p>
                    <p>
                      <strong>Dimensions:</strong> {analysisResult.structured.room_dimensions}
                    </p>
                    <p>
                      <strong>Lighting & Details:</strong>{" "}
                      {analysisResult.structured.lighting_and_architecture}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-charcoal-700">
                  Run Gemini Vision to extract room structure, wall positions, doors, windows,
                  furniture placement, and lighting before generating—or click Generate directly to
                  run analysis automatically.
                </p>
              )}

              {/* Prompt Preview Toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowPromptPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-bronze-700 hover:text-charcoal-900"
                >
                  {showPromptPreview ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {showPromptPreview
                      ? "Hide Optimized Prompt"
                      : "Inspect Optimized Generation Prompt"}
                  </span>
                </button>
                {showPromptPreview && (
                  <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-sand-200 bg-ivory-100 p-3 text-[11px] leading-relaxed text-charcoal-800">
                    {promptPreview}
                  </pre>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Steps 2, 3, 4 & Generate CTA */}
          <div className="xl:col-span-7 space-y-6">
            {/* Step 2: Select Room Type */}
            <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze-600">
                  Step 02
                </span>
                <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                  Select Room Type
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {(catalog?.room_types ?? []).map((rt) => {
                  const active = roomType === rt.name;
                  return (
                    <button
                      key={rt.name}
                      type="button"
                      onClick={() => setRoomType(rt.name)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? "border-charcoal-900 bg-charcoal-900 text-ivory-50 shadow-xs"
                          : "border-sand-200 bg-ivory-100 text-charcoal-900 hover:border-bronze-400"
                      }`}
                    >
                      <div className="text-xs font-semibold leading-snug">{rt.name}</div>
                      <div
                        className={`mt-0.5 text-[10px] ${
                          active ? "text-bronze-400" : "text-charcoal-700/70"
                        }`}
                      >
                        {rt.tag}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Select Interior Design Style */}
            <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze-600">
                  Step 03
                </span>
                <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                  Select Interior Design Style
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {(catalog?.styles ?? []).map((item) => {
                  const active = style === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setStyle(item.name)}
                      className={`group overflow-hidden rounded-2xl border text-left transition ${
                        active
                          ? "border-bronze-600 ring-2 ring-bronze-500/40 bg-ivory-200"
                          : "border-sand-200 bg-ivory-100 hover:border-bronze-400"
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-ivory-200 overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        {active && (
                          <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-charcoal-900 text-bronze-400 shadow">
                            <Check className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="truncate text-xs font-semibold text-charcoal-900">
                          {item.name}
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-[10px] text-charcoal-700/80">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 4: Customization */}
            <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-6">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-bronze-600" />
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze-600">
                    Step 04
                  </span>
                  <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                    Architectural Customization
                  </h2>
                </div>
              </div>

              {/* Color Palette */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                  Color Palette
                </label>
                <div className="flex flex-wrap gap-2">
                  {(catalog?.color_palettes ?? []).map((pal) => (
                    <button
                      key={pal}
                      type="button"
                      onClick={() => setColorPalette(pal)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                        colorPalette === pal
                          ? "border-charcoal-900 bg-charcoal-900 text-ivory-50"
                          : "border-sand-300 bg-ivory-100 text-charcoal-800 hover:border-bronze-400"
                      }`}
                    >
                      {pal}
                    </button>
                  ))}
                </div>
                {colorPalette === "Custom Colors" && (
                  <input
                    type="text"
                    value={customColors}
                    onChange={(e) => setCustomColors(e.target.value)}
                    placeholder="e.g., Sage olive walls, warm travertine cream, smoked bronze trim"
                    className="mt-2 w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                  />
                )}
              </div>

              {/* Materials */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                  Materials (Select Multiple)
                </label>
                <div className="flex flex-wrap gap-2">
                  {(catalog?.materials ?? []).map((mat) => {
                    const selected = materials.includes(mat);
                    return (
                      <button
                        key={mat}
                        type="button"
                        onClick={() => toggleMaterial(mat)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                          selected
                            ? "border-bronze-600 bg-bronze-600 text-ivory-50"
                            : "border-sand-300 bg-ivory-100 text-charcoal-800 hover:border-bronze-400"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                        <span>{mat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lighting & Camera View & Resolution */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                    Lighting
                  </label>
                  <select
                    value={lighting}
                    onChange={(e) => setLighting(e.target.value)}
                    className="w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                  >
                    {(catalog?.lighting_options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                    Camera View
                  </label>
                  <select
                    value={cameraView}
                    onChange={(e) => setCameraView(e.target.value)}
                    className="w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                  >
                    {(catalog?.camera_views ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                    Output Resolution
                  </label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                  >
                    {(catalog?.resolutions ?? []).map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Project Assignment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                    Save to Project
                  </label>
                  <select
                    value={activeProjectId ?? ""}
                    onChange={(e) =>
                      setActiveProjectId(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                  >
                    <option value="">Create New Project Automatically</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.render_count} versions)
                      </option>
                    ))}
                  </select>
                </div>

                {activeProjectId === null && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                      New Project Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder={`${style} ${roomType}`}
                      className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-charcoal-900 focus:border-bronze-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Custom Prompt */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Additional Design Requirements (Optional)
                </label>
                <textarea
                  rows={3}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Create a luxury modern living room with beige sofas, marble flooring, wooden wall panels, warm LED lighting, large windows and elegant furniture."
                  className="w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm text-charcoal-900 placeholder:text-charcoal-700/45 focus:border-bronze-500 focus:outline-none"
                />
              </div>

              {/* Step 6 Generate CTA */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-charcoal-700">
                  Your uploaded sketch is passed directly to the AI image-to-image model to
                  preserve walls, doors, windows, and perspective.
                </p>
                <button
                  type="button"
                  disabled={!activeSketch || generating}
                  onClick={handleGenerate}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-charcoal-900 px-8 py-3.5 text-sm font-medium text-ivory-50 shadow-editorial transition hover:bg-charcoal-800 disabled:opacity-50 shrink-0"
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin text-bronze-400" />
                  ) : (
                    <Wand2 className="h-4 w-4 text-bronze-400" />
                  )}
                  <span>
                    {generating ? "Generating HD Interior..." : "Generate HD Interior Design"}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
