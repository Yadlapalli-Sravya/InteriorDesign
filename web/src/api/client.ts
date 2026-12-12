export interface AIDiagnostics {
  env_file_present: boolean;
  missing_required: string[];
  ready_for_analysis: boolean;
  ready_for_generation: boolean;
  services: {
    gemini: {
      configured: boolean;
      model: string;
      source: string;
      required_vars: string[];
      missing_vars: string[];
    };
    cloudflare: {
      configured: boolean;
      model: string;
      sources: Record<string, string>;
      required_vars: string[];
      missing_vars: string[];
    };
    replicate: {
      configured: boolean;
      model: string;
      source: string;
      optional: boolean;
      required_vars: string[];
      missing_vars: string[];
    };
  };
  setup_instructions: string;
}

export interface RoomTypeOption {
  name: string;
  description: string;
  tag: string;
}

export interface StyleOption {
  name: string;
  subtitle: string;
  image: string;
}

export interface ResolutionOption {
  id: string;
  label: string;
  width: number;
  height: number;
  hd: boolean;
}

export interface RendererCatalog {
  room_types: RoomTypeOption[];
  styles: StyleOption[];
  color_palettes: string[];
  materials: string[];
  lighting_options: string[];
  camera_views: string[];
  resolutions: ResolutionOption[];
  diagnostics: AIDiagnostics;
}

export interface SketchAnalysisStructured {
  detected_room_type: string;
  recommended_style: string;
  room_structure: string;
  wall_positions: string;
  doors_and_windows: string;
  furniture_placement: string;
  room_dimensions: string;
  lighting_and_architecture: string;
  existing_layout: string;
  visual_preservation_notes: string;
}

export interface SketchAsset {
  id: string;
  project_id: number | null;
  original_filename: string;
  image_url: string;
  download_url: string;
  width: number;
  height: number;
  analysis_text: string;
  analysis_structured: SketchAnalysisStructured | null;
  created_at: string;
}

export interface SketchAnalyzeResult {
  sketch_id: string;
  model: string;
  summary_text: string;
  structured: SketchAnalysisStructured;
  suggested_prompt: string;
}

export interface SampleSketch {
  id: string;
  title: string;
  room_type: string;
  filename: string;
  description: string;
  image_url: string;
  available: boolean;
}

export interface SketchProcessResult {
  id: string;
  source_sketch_id: string;
  source_image_url: string;
  processed_image_url: string;
  download_url: string;
  width: number;
  height: number;
  operations: Record<string, unknown>;
}

export interface RenderResult {
  id: string;
  project_id: number | null;
  sketch_id: string | null;
  room_type: string;
  style: string;
  color_palette: string;
  custom_colors: string;
  materials: string[];
  lighting: string;
  camera_view: string;
  custom_prompt: string;
  final_prompt: string;
  analysis_summary: string;
  image_url: string;
  sketch_url: string;
  download_url: string;
  width: number;
  height: number;
  resolution_label: string;
  provider: string;
  model_name: string;
  is_saved_to_gallery: boolean;
  version_number: number;
  created_at: string;
}

export interface ProjectSummary {
  id: number;
  name: string;
  description: string;
  room_type: string;
  style: string;
  cover_image_url: string;
  sketch_count: number;
  render_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail extends ProjectSummary {
  sketches: SketchAsset[];
  renders: RenderResult[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  room_type: string;
  style: string;
  description: string;
  image_url: string;
  sketch_url: string;
  palette: string;
  materials: string[];
  is_curated: boolean;
  render_id: string | null;
  created_at: string;
}

export interface StudioSettings {
  studio_name: string;
  default_room_type: string;
  default_style: string;
  default_palette: string;
  default_lighting: string;
  default_resolution: string;
  auto_analyze_on_upload: boolean;
  auto_save_projects: boolean;
}

export interface DashboardSummary {
  metrics: {
    total_projects: number;
    generated_designs: number;
    uploaded_sketches: number;
    saved_gallery_items: number;
  };
  recent_projects: ProjectSummary[];
  recent_sketches: SketchAsset[];
  recent_renders: RenderResult[];
  featured_gallery: GalleryItem[];
  diagnostics: AIDiagnostics;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        message = data.detail;
      } else if (data?.detail) {
        message = JSON.stringify(data.detail);
      }
    } catch {
      const text = await response.text();
      if (text) message = text.slice(0, 300);
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getDashboardSummary: () => request<DashboardSummary>("/api/dashboard/summary"),
  getDiagnostics: () => request<AIDiagnostics>("/api/diagnostics"),
  getRenderOptions: () => request<RendererCatalog>("/api/render/options"),
  getSamples: () => request<{ samples: SampleSketch[] }>("/api/sketch/samples"),

  uploadSketch: async (file: File, projectId?: number | null): Promise<SketchAsset> => {
    const formData = new FormData();
    formData.append("file", file);
    if (projectId !== undefined && projectId !== null) {
      formData.append("project_id", String(projectId));
    }
    return request<SketchAsset>("/api/uploads/sketch", {
      method: "POST",
      body: formData,
    });
  },

  loadSampleSketch: (sampleId: string, projectId?: number | null) =>
    request<SketchAsset>(
      `/api/uploads/sample/${encodeURIComponent(sampleId)}${
        projectId ? `?project_id=${projectId}` : ""
      }`,
      { method: "POST" }
    ),

  getRecentSketches: (limit = 16) => request<SketchAsset[]>(`/api/uploads/sketches?limit=${limit}`),

  analyzeSketch: (sketchId: string) =>
    request<SketchAnalyzeResult>("/api/sketch/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sketch_id: sketchId }),
    }),

  buildPromptPreview: (payload: {
    analysis: string;
    room_type: string;
    style: string;
    color_palette: string;
    custom_colors: string;
    materials: string[];
    lighting: string;
    camera_view: string;
    custom_prompt: string;
  }) =>
    request<{ prompt: string }>("/api/sketch/prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  processSketchStudio: (payload: {
    sketch_id: string;
    rotate_deg: number;
    crop_box: { x: number; y: number; w: number; h: number } | null;
    grayscale: boolean;
    edge_detection: boolean;
    enhance_sketch: boolean;
    edge_low?: number;
    edge_high?: number;
  }) =>
    request<SketchProcessResult>("/api/sketch/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  generateRender: (payload: {
    sketch_id: string;
    processed_sketch_id?: string | null;
    project_id?: number | null;
    project_name?: string | null;
    room_type: string;
    style: string;
    color_palette: string;
    custom_colors: string;
    materials: string[];
    lighting: string;
    camera_view: string;
    custom_prompt: string;
    analysis_summary: string;
    run_analysis_if_missing?: boolean;
    resolution: string;
    guidance?: number;
  }) =>
    request<RenderResult>("/api/render/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getRenderHistory: (limit = 24) => request<RenderResult[]>(`/api/render/history?limit=${limit}`),
  getRenderDetail: (renderId: string) => request<RenderResult>(`/api/render/${encodeURIComponent(renderId)}`),

  listProjects: () => request<ProjectSummary[]>("/api/projects"),
  createProject: (payload: {
    name: string;
    description?: string;
    room_type?: string;
    style?: string;
  }) =>
    request<ProjectSummary>("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  getProjectDetail: (projectId: number) => request<ProjectDetail>(`/api/projects/${projectId}`),
  updateProject: (
    projectId: number,
    payload: { name?: string; description?: string; room_type?: string; style?: string }
  ) =>
    request<ProjectSummary>(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteProject: (projectId: number) =>
    request<{ deleted: boolean; project_id: number }>(`/api/projects/${projectId}`, {
      method: "DELETE",
    }),

  listGallery: (params?: { category?: string; style?: string; savedOnly?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.style && params.style !== "All") qs.set("style", params.style);
    if (params?.savedOnly) qs.set("saved_only", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<GalleryItem[]>(`/api/gallery${suffix}`);
  },
  saveRenderToGallery: (renderId: string) =>
    request<GalleryItem>(`/api/gallery/save/${encodeURIComponent(renderId)}`, {
      method: "POST",
    }),
  removeGalleryItem: (itemId: string) =>
    request<{ deleted: boolean; id: string }>(`/api/gallery/${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    }),

  getSettings: () =>
    request<{ settings: StudioSettings; diagnostics: AIDiagnostics }>("/api/settings"),
  updateSettings: (payload: Partial<StudioSettings>) =>
    request<{ settings: StudioSettings; diagnostics: AIDiagnostics }>("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
};
