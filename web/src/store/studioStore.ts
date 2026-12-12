import { create } from "zustand";
import type {
  RenderResult,
  SketchAnalyzeResult,
  SketchAsset,
  SketchProcessResult,
} from "../api/client";

interface StudioState {
  activeProjectId: number | null;
  activeSketch: SketchAsset | null;
  activeProcessedSketch: SketchProcessResult | null;
  analysisResult: SketchAnalyzeResult | null;
  activeRender: RenderResult | null;

  roomType: string;
  style: string;
  colorPalette: string;
  customColors: string;
  materials: string[];
  lighting: string;
  cameraView: string;
  resolution: string;
  customPrompt: string;

  setActiveProjectId: (id: number | null) => void;
  setActiveSketch: (sketch: SketchAsset | null) => void;
  setActiveProcessedSketch: (proc: SketchProcessResult | null) => void;
  setAnalysisResult: (analysis: SketchAnalyzeResult | null) => void;
  setActiveRender: (render: RenderResult | null) => void;

  setRoomType: (roomType: string) => void;
  setStyle: (style: string) => void;
  setColorPalette: (palette: string) => void;
  setCustomColors: (colors: string) => void;
  toggleMaterial: (material: string) => void;
  setMaterials: (materials: string[]) => void;
  setLighting: (lighting: string) => void;
  setCameraView: (view: string) => void;
  setResolution: (resolution: string) => void;
  setCustomPrompt: (prompt: string) => void;

  resetWorkflow: () => void;
}

export const useStudioStore = create<StudioState>((set) => ({
  activeProjectId: null,
  activeSketch: null,
  activeProcessedSketch: null,
  analysisResult: null,
  activeRender: null,

  roomType: "Living Room",
  style: "Luxury Contemporary",
  colorPalette: "Warm Beige",
  customColors: "",
  materials: ["Marble", "Natural Wood", "Brass"],
  lighting: "Natural Daylight",
  cameraView: "Preserve Original Perspective",
  resolution: "1024x1024",
  customPrompt: "",

  setActiveProjectId: (activeProjectId) => set({ activeProjectId }),
  setActiveSketch: (activeSketch) =>
    set({
      activeSketch,
      activeProcessedSketch: null,
      analysisResult: null,
    }),
  setActiveProcessedSketch: (activeProcessedSketch) => set({ activeProcessedSketch }),
  setAnalysisResult: (analysisResult) => set({ analysisResult }),
  setActiveRender: (activeRender) => set({ activeRender }),

  setRoomType: (roomType) => set({ roomType }),
  setStyle: (style) => set({ style }),
  setColorPalette: (colorPalette) => set({ colorPalette }),
  setCustomColors: (customColors) => set({ customColors }),
  toggleMaterial: (material) =>
    set((state) => ({
      materials: state.materials.includes(material)
        ? state.materials.filter((m) => m !== material)
        : [...state.materials, material],
    })),
  setMaterials: (materials) => set({ materials }),
  setLighting: (lighting) => set({ lighting }),
  setCameraView: (cameraView) => set({ cameraView }),
  setResolution: (resolution) => set({ resolution }),
  setCustomPrompt: (customPrompt) => set({ customPrompt }),

  resetWorkflow: () =>
    set({
      activeSketch: null,
      activeProcessedSketch: null,
      analysisResult: null,
      activeRender: null,
      customPrompt: "",
    }),
}));
