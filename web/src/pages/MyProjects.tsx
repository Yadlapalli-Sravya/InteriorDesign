import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Download,
  Edit3,
  FolderKanban,
  FolderOpen,
  Plus,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { AppShell } from "../components/AppShell";
import { api, type ProjectDetail, type ProjectSummary, type RenderResult } from "../api/client";
import { useStudioStore } from "../store/studioStore";

export const MyProjects: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    setActiveProjectId,
    setActiveSketch,
    setActiveRender,
    setRoomType,
    setStyle,
    setLighting,
    setColorPalette,
    setMaterials,
    setCustomPrompt,
  } = useStudioStore();

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRoomType, setNewRoomType] = useState("Living Room");
  const [newStyle, setNewStyle] = useState("Luxury Contemporary");

  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const loadProjects = async () => {
    setLoading(true);
    try {
      const list = await api.listProjects();
      setProjects(list);
      const paramId = Number(searchParams.get("id"));
      const targetId = paramId && list.some((p) => p.id === paramId) ? paramId : list[0]?.id;
      if (targetId) {
        const detail = await api.getProjectDetail(targetId);
        setSelectedDetail(detail);
      } else {
        setSelectedDetail(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const selectProject = async (projectId: number) => {
    setSearchParams({ id: String(projectId) });
    try {
      const detail = await api.getProjectDetail(projectId);
      setSelectedDetail(detail);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to open project.");
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setErrorMsg(null);
    try {
      const created = await api.createProject({
        name: newName.trim(),
        room_type: newRoomType,
        style: newStyle,
      });
      setCreating(false);
      setNewName("");
      await loadProjects();
      await selectProject(created.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create project.");
    }
  };

  const handleRenameSubmit = async (projectId: number) => {
    if (!renameValue.trim()) return;
    try {
      await api.updateProject(projectId, { name: renameValue.trim() });
      setRenamingId(null);
      await loadProjects();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Rename failed.");
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    try {
      await api.deleteProject(projectId);
      setSearchParams({});
      await loadProjects();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleReopenDesign = (render: RenderResult) => {
    if (selectedDetail) {
      setActiveProjectId(selectedDetail.id);
      const matchingSketch = selectedDetail.sketches.find((s) => s.id === render.sketch_id);
      if (matchingSketch) {
        setActiveSketch(matchingSketch);
      }
    }
    setActiveRender(render);
    setRoomType(render.room_type);
    setStyle(render.style);
    setColorPalette(render.color_palette);
    setMaterials(render.materials);
    setLighting(render.lighting);
    setCustomPrompt(render.custom_prompt);
    navigate("/renderer");
  };

  return (
    <AppShell
      title="My Projects"
      subtitle="Organize interior sketches, rename design concepts, compare saved versions, and reopen past renders."
      actions={
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs sm:text-sm font-medium text-ivory-50 hover:bg-charcoal-800"
        >
          <Plus className="h-4 w-4 text-bronze-400" />
          <span>Create Project</span>
        </button>
      }
    >
      <div className="space-y-6">
        {errorMsg && (
          <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        {creating && (
          <form
            onSubmit={handleCreateProject}
            className="rounded-2xl border border-sand-200 bg-ivory-50 p-5 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                Project Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., South Mumbai Penthouse Living"
                className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-sm focus:border-bronze-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                Room Type
              </label>
              <input
                type="text"
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value)}
                className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-sm focus:border-bronze-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-charcoal-900 py-2.5 text-xs font-medium text-ivory-50 hover:bg-charcoal-800"
              >
                Save Project
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-xl border border-sand-300 bg-ivory-100 px-3 py-2 text-xs text-charcoal-800"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {!loading && projects.length === 0 ? (
          <div className="rounded-3xl border border-sand-200 bg-ivory-50 p-14 text-center space-y-4">
            <FolderKanban className="mx-auto h-11 w-11 text-bronze-500" />
            <h2 className="font-serif text-2xl font-semibold text-charcoal-900">
              No Interior Projects Yet
            </h2>
            <p className="mx-auto max-w-md text-sm text-charcoal-700">
              Create a project above or launch the AI Interior Renderer to automatically save your
              uploaded sketches and HD iterations.
            </p>
            <button
              type="button"
              onClick={() => navigate("/renderer")}
              className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-6 py-3 text-sm font-medium text-ivory-50"
            >
              <Wand2 className="h-4 w-4 text-bronze-400" />
              <span>Launch AI Interior Renderer</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Project List */}
            <aside className="lg:col-span-4 space-y-3">
              {projects.map((p) => {
                const isSelected = selectedDetail?.id === p.id;
                const isRenaming = renamingId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-4 transition ${
                      isSelected
                        ? "border-charcoal-900 bg-ivory-50 shadow-editorial"
                        : "border-sand-200 bg-ivory-50/75 hover:border-bronze-400"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => selectProject(p.id)}
                        className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-sand-200 bg-ivory-200"
                      >
                        {p.cover_image_url ? (
                          <img
                            src={p.cover_image_url}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-bronze-600">
                            <FolderOpen className="h-5 w-5" />
                          </div>
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              className="w-full rounded-lg border border-sand-300 bg-white px-2 py-1 text-xs"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameSubmit(p.id)}
                              className="rounded-lg bg-charcoal-900 p-1 text-ivory-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="rounded-lg border border-sand-300 p-1 text-charcoal-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => selectProject(p.id)}
                            className="block w-full text-left"
                          >
                            <div className="truncate font-serif text-base font-semibold text-charcoal-900">
                              {p.name}
                            </div>
                            <div className="mt-0.5 text-xs text-charcoal-700/80">
                              {p.room_type} · {p.render_count} render(s)
                            </div>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 pt-2 border-t border-sand-200/70">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameValue(p.name);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-charcoal-700 hover:bg-ivory-200"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Rename</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </aside>

            {/* Selected Project Detail */}
            <section className="lg:col-span-8 rounded-3xl border border-sand-200 bg-ivory-50 p-6 sm:p-8 shadow-xs space-y-7">
              {selectedDetail ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sand-200">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
                        {selectedDetail.room_type} · {selectedDetail.style}
                      </div>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-charcoal-900">
                        {selectedDetail.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(selectedDetail.id);
                        if (selectedDetail.sketches[0]) {
                          setActiveSketch(selectedDetail.sketches[0]);
                        }
                        navigate("/renderer");
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-5 py-2.5 text-xs font-medium text-ivory-50 hover:bg-charcoal-800"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-bronze-400" />
                      <span>Generate New Version</span>
                    </button>
                  </div>

                  {/* Uploaded Sketches */}
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-charcoal-900">
                      Uploaded Sketches ({selectedDetail.sketches.length})
                    </h3>
                    {selectedDetail.sketches.length === 0 ? (
                      <p className="text-xs text-charcoal-700/80">
                        No sketches linked to this project yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {selectedDetail.sketches.map((sk) => (
                          <div
                            key={sk.id}
                            className="overflow-hidden rounded-xl border border-sand-200 bg-ivory-100 p-2.5"
                          >
                            <img
                              src={sk.image_url}
                              alt={sk.original_filename}
                              className="aspect-[4/3] w-full rounded-lg object-cover bg-white"
                            />
                            <div className="mt-2 truncate text-xs font-medium text-charcoal-900">
                              {sk.original_filename}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Generated Render Versions */}
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-charcoal-900">
                      Generated Render Versions ({selectedDetail.renders.length})
                    </h3>
                    {selectedDetail.renders.length === 0 ? (
                      <p className="text-xs text-charcoal-700/80">
                        No AI interior renders saved under this project yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {selectedDetail.renders.map((ren) => (
                          <div
                            key={ren.id}
                            className="overflow-hidden rounded-2xl border border-sand-200 bg-ivory-100 flex flex-col justify-between"
                          >
                            <div>
                              <div className="relative aspect-[4/3] bg-ivory-200">
                                <img
                                  src={ren.image_url}
                                  alt={`${ren.style} v${ren.version_number}`}
                                  className="h-full w-full object-cover"
                                />
                                <span className="absolute top-3 left-3 rounded-full bg-charcoal-900/85 px-2.5 py-0.5 text-[11px] font-medium text-ivory-50">
                                  Version {ren.version_number}
                                </span>
                              </div>
                              <div className="p-4 space-y-1">
                                <div className="font-serif text-base font-semibold text-charcoal-900">
                                  {ren.style} · {ren.room_type}
                                </div>
                                <div className="text-xs text-charcoal-700">
                                  {ren.lighting} · {ren.resolution_label}
                                </div>
                              </div>
                            </div>
                            <div className="px-4 pb-4 flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleReopenDesign(ren)}
                                className="flex-1 rounded-xl bg-charcoal-900 py-2 text-xs font-medium text-ivory-50 hover:bg-charcoal-800"
                              >
                                Reopen Design
                              </button>
                              <a
                                href={ren.download_url}
                                download
                                className="inline-flex items-center justify-center rounded-xl border border-sand-300 bg-ivory-50 px-3 py-2 text-xs font-medium text-charcoal-900 hover:bg-ivory-200"
                                title="Download HD PNG"
                              >
                                <Download className="h-3.5 w-3.5 text-bronze-600" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-charcoal-700">
                  Select a project on the left to inspect its sketches and generated versions.
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
};
