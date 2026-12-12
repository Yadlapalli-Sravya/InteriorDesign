import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Crop,
  Download,
  ImagePlus,
  Loader2,
  RotateCw,
  Sliders,
  Sparkles,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { api, type SampleSketch, type SketchProcessResult } from "../api/client";
import { useStudioStore } from "../store/studioStore";

const CROP_PRESETS = [
  { id: "full", label: "Full Frame", box: { x: 0, y: 0, w: 1, h: 1 } },
  { id: "center85", label: "Center 85%", box: { x: 0.075, y: 0.075, w: 0.85, h: 0.85 } },
  { id: "square", label: "Center 70%", box: { x: 0.15, y: 0.15, w: 0.7, h: 0.7 } },
  { id: "wide", label: "Wide Trim", box: { x: 0.05, y: 0.12, w: 0.9, h: 0.76 } },
];

export const SketchStudio: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeSketch,
    activeProcessedSketch,
    setActiveSketch,
    setActiveProcessedSketch,
  } = useStudioStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [samples, setSamples] = useState<SampleSketch[]>([]);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [cropPreset, setCropPreset] = useState<string>("full");
  const [cropBox, setCropBox] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 1,
    h: 1,
  });
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [edgeDetection, setEdgeDetection] = useState<boolean>(false);
  const [enhanceSketch, setEnhanceSketch] = useState<boolean>(true);
  const [edgeLow, setEdgeLow] = useState<number>(60);
  const [edgeHigh, setEdgeHigh] = useState<number>(160);
  const [processed, setProcessed] = useState<SketchProcessResult | null>(activeProcessedSketch);

  useEffect(() => {
    api
      .getSamples()
      .then((res) => setSamples(res.samples.filter((s) => s.available)))
      .catch(() => {});
  }, []);

  const handleUpload = async (file: File) => {
    setErrorMsg(null);
    setUploading(true);
    try {
      const sk = await api.uploadSketch(file);
      setActiveSketch(sk);
      setProcessed(null);
      setRotateDeg(0);
      setCropPreset("full");
      setCropBox({ x: 0, y: 0, w: 1, h: 1 });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleLoadSample = async (sampleId: string) => {
    setErrorMsg(null);
    setUploading(true);
    try {
      const sk = await api.loadSampleSketch(sampleId);
      setActiveSketch(sk);
      setProcessed(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load sample.");
    } finally {
      setUploading(false);
    }
  };

  const handleApplyProcessing = async () => {
    if (!activeSketch) {
      setErrorMsg("Upload or choose a sketch first.");
      return;
    }
    setErrorMsg(null);
    setProcessing(true);
    try {
      const isFull =
        cropBox.x === 0 && cropBox.y === 0 && cropBox.w === 1 && cropBox.h === 1;
      const result = await api.processSketchStudio({
        sketch_id: activeSketch.id,
        rotate_deg: rotateDeg,
        crop_box: isFull ? null : cropBox,
        grayscale,
        edge_detection: edgeDetection,
        enhance_sketch: enhanceSketch,
        edge_low: edgeLow,
        edge_high: edgeHigh,
      });
      setProcessed(result);
      setActiveProcessedSketch(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sketch processing failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleUseInRenderer = () => {
    if (processed) {
      setActiveProcessedSketch(processed);
    }
    navigate("/renderer");
  };

  return (
    <AppShell
      title="Sketch Studio"
      subtitle="Crop, rotate, clean graphite lines, and extract crisp architectural edges without altering the original upload."
      actions={
        activeSketch && (
          <button
            type="button"
            onClick={handleUseInRenderer}
            className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs sm:text-sm font-medium text-ivory-50 hover:bg-charcoal-800"
          >
            <Wand2 className="h-4 w-4 text-bronze-400" />
            <span>Send to AI Renderer</span>
          </button>
        )
      }
    >
      <div className="space-y-6">
        {errorMsg && (
          <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Controls Panel */}
          <section className="lg:col-span-4 rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-6">
            <div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                Studio Adjustments
              </h2>
              <p className="mt-1 text-xs text-charcoal-700">
                Original uploaded image is preserved intact; every export writes a clean new copy.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-sand-300 bg-ivory-100 py-2.5 text-xs font-medium text-charcoal-900 hover:bg-ivory-200"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-bronze-600" />
              ) : (
                <ImagePlus className="h-4 w-4 text-bronze-600" />
              )}
              <span>{activeSketch ? "Replace Source Sketch" : "Upload Interior Sketch"}</span>
            </button>

            {/* Rotation */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                <RotateCw className="h-3.5 w-3.5 text-bronze-600" />
                <span>Orientation</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[0, 90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setRotateDeg(deg)}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      rotateDeg === deg
                        ? "border-charcoal-900 bg-charcoal-900 text-ivory-50"
                        : "border-sand-200 bg-ivory-100 text-charcoal-800 hover:border-bronze-400"
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            {/* Crop Presets */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                <Crop className="h-3.5 w-3.5 text-bronze-600" />
                <span>Framing & Crop</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CROP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCropPreset(preset.id);
                      setCropBox(preset.box);
                    }}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      cropPreset === preset.id
                        ? "border-charcoal-900 bg-charcoal-900 text-ivory-50"
                        : "border-sand-200 bg-ivory-100 text-charcoal-800 hover:border-bronze-400"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filters */}
            <div className="space-y-3 pt-2 border-t border-sand-200">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                <Sliders className="h-3.5 w-3.5 text-bronze-600" />
                <span>Linework Processing</span>
              </div>

              {[
                {
                  label: "Enhance Pencil Lines",
                  desc: "Boost graphite contrast & denoise paper texture",
                  checked: enhanceSketch,
                  onChange: setEnhanceSketch,
                },
                {
                  label: "Grayscale Conversion",
                  desc: "Clean architectural monochrome luminance",
                  checked: grayscale,
                  onChange: setGrayscale,
                },
                {
                  label: "Architectural Edge Detection",
                  desc: "Extract crisp Canny structural linework",
                  checked: edgeDetection,
                  onChange: setEdgeDetection,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex items-start justify-between gap-3 rounded-xl border border-sand-200 bg-ivory-100 p-3 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-charcoal-900">{opt.label}</div>
                    <div className="text-[11px] text-charcoal-700/80">{opt.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-bronze-600"
                  />
                </label>
              ))}

              {edgeDetection && (
                <div className="rounded-xl border border-sand-200 bg-ivory-100 p-3 space-y-2.5 text-xs">
                  <div>
                    <div className="flex justify-between">
                      <span>Edge Sensitivity Low</span>
                      <span className="font-medium">{edgeLow}</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={140}
                      value={edgeLow}
                      onChange={(e) => setEdgeLow(Number(e.target.value))}
                      className="w-full accent-bronze-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>Edge Sensitivity High</span>
                      <span className="font-medium">{edgeHigh}</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={240}
                      value={edgeHigh}
                      onChange={(e) => setEdgeHigh(Number(e.target.value))}
                      className="w-full accent-bronze-600"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!activeSketch || processing}
              onClick={handleApplyProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-charcoal-900 py-3 text-sm font-medium text-ivory-50 hover:bg-charcoal-800 disabled:opacity-50 transition"
            >
              {processing ? (
                <Loader2 className="h-4 w-4 animate-spin text-bronze-400" />
              ) : (
                <Sparkles className="h-4 w-4 text-bronze-400" />
              )}
              <span>{processing ? "Processing Sketch..." : "Apply Studio Enhancements"}</span>
            </button>

            {samples.length > 0 && (
              <div className="pt-3 border-t border-sand-200">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-700/80 mb-2">
                  Quick Load Sample Sketch
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleLoadSample(s.id)}
                      className="rounded-lg border border-sand-200 bg-ivory-100 px-2.5 py-1.5 text-left text-[11px] font-medium text-charcoal-800 hover:border-bronze-400 truncate"
                    >
                      {s.room_type}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Preview Canvas: Original (Unchanged) vs Processed */}
          <section className="lg:col-span-8 space-y-6">
            {!activeSketch ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-sand-300 bg-ivory-50 px-6 py-24 text-center cursor-pointer hover:border-bronze-500 transition"
              >
                <UploadCloud className="h-12 w-12 text-bronze-600" />
                <h3 className="mt-4 font-serif text-2xl font-semibold text-charcoal-900">
                  Load a Sketch into Sketch Studio
                </h3>
                <p className="mt-2 max-w-md text-sm text-charcoal-700">
                  Upload a pencil drawing or pick a sample sketch on the left to crop, rotate,
                  enhance line contrast, or extract structural edges.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-sand-200 bg-ivory-50 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-700">
                      Original Upload (Preserved)
                    </span>
                    <span className="text-[11px] text-charcoal-700/75">
                      {activeSketch.width} × {activeSketch.height}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-sand-200 bg-white">
                    <img
                      src={activeSketch.image_url}
                      alt="Original uploaded sketch"
                      className="aspect-square w-full object-contain bg-ivory-100"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-sand-200 bg-ivory-50 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-bronze-700">
                      Processed Studio Output
                    </span>
                    {processed && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <Check className="h-3 w-3" />
                        {processed.width} × {processed.height}
                      </span>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-xl border border-sand-200 bg-white">
                    {processed ? (
                      <img
                        src={processed.processed_image_url}
                        alt="Processed architectural sketch"
                        className="aspect-square w-full object-contain bg-ivory-100"
                      />
                    ) : (
                      <div className="aspect-square flex flex-col items-center justify-center bg-ivory-100 p-6 text-center text-xs text-charcoal-700/75">
                        Configure orientation, framing, and linework adjustments on the left, then
                        click <strong>Apply Studio Enhancements</strong>.
                      </div>
                    )}
                  </div>

                  {processed && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <a
                        href={processed.download_url}
                        download
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-sand-300 bg-ivory-100 px-3 py-2 text-xs font-medium text-charcoal-900 hover:bg-ivory-200"
                      >
                        <Download className="h-3.5 w-3.5 text-bronze-600" />
                        <span>Download Sketch</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleUseInRenderer}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-charcoal-900 px-3 py-2 text-xs font-medium text-ivory-50 hover:bg-charcoal-800"
                      >
                        <Wand2 className="h-3.5 w-3.5 text-bronze-400" />
                        <span>Render This Sketch</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
};
