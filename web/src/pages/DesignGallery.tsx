import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, Eye, Trash2, Wand2, X } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import { api, type GalleryItem } from "../api/client";
import { useStudioStore } from "../store/studioStore";

const CATEGORIES = [
  "All",
  "Living Rooms",
  "Bedrooms",
  "Kitchens",
  "Bathrooms",
  "Dining Rooms",
  "Office Interiors",
];

export const DesignGallery: React.FC = () => {
  const navigate = useNavigate();
  const { setStyle, setRoomType } = useStudioStore();

  const [category, setCategory] = useState("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const loadGallery = async (cat: string, onlySaved: boolean) => {
    setLoading(true);
    try {
      const data = await api.listGallery({
        category: cat,
        savedOnly: onlySaved,
      });
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGallery(category, savedOnly);
  }, [category, savedOnly]);

  const handleUseInRenderer = (item: GalleryItem) => {
    setRoomType(item.room_type);
    setStyle(item.style);
    setSelected(null);
    navigate("/renderer");
  };

  const handleRemoveSaved = async (id: string) => {
    try {
      await api.removeGalleryItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch {
      // ignore
    }
  };

  return (
    <AppShell
      title="Design Gallery"
      subtitle="Curated architectural interiors across living spaces, suites, kitchens, and personal saved renders."
      actions={
        <button
          type="button"
          onClick={() => setSavedOnly((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
            savedOnly
              ? "border-bronze-600 bg-bronze-600 text-ivory-50"
              : "border-sand-300 bg-ivory-50 text-charcoal-900 hover:bg-ivory-200"
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>{savedOnly ? "Showing Saved Designs" : "My Saved Designs"}</span>
        </button>
      }
    >
      <div className="space-y-7">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                category === cat
                  ? "border-charcoal-900 bg-charcoal-900 text-ivory-50 shadow-xs"
                  : "border-sand-200 bg-ivory-50 text-charcoal-800 hover:border-bronze-400"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-sand-200 bg-ivory-200/70"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-sand-200 bg-ivory-50 p-12 text-center space-y-3">
            <Bookmark className="mx-auto h-9 w-9 text-bronze-500" />
            <h3 className="font-serif text-xl font-semibold text-charcoal-900">
              {savedOnly ? "No Saved Renders Yet" : "No Designs in This Category"}
            </h3>
            <p className="text-sm text-charcoal-700">
              {savedOnly
                ? "Generate an interior design in the AI Interior Renderer and click 'Save to Gallery' to curate your collection."
                : "Select another architectural room category to explore more interior visualizations."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-sand-200 bg-ivory-50 shadow-xs transition hover:-translate-y-1 hover:shadow-editorial flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] overflow-hidden bg-ivory-200">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {!item.is_curated && (
                      <span className="absolute top-3 left-3 rounded-full bg-bronze-600/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory-50">
                        Personal Save
                      </span>
                    )}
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
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-charcoal-900 py-2.5 text-xs font-medium text-ivory-50 hover:bg-charcoal-800 transition"
                  >
                    <Eye className="h-3.5 w-3.5 text-bronze-400" />
                    <span>View Design</span>
                  </button>
                  {!item.is_curated && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSaved(item.id)}
                      aria-label="Remove saved design"
                      className="rounded-xl border border-sand-300 bg-ivory-100 p-2.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Design Lightbox Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-950/65 p-4 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-sand-200 bg-ivory-50 p-6 sm:p-8 shadow-2xl space-y-6">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close design modal"
              className="absolute top-5 right-5 rounded-full border border-sand-200 bg-ivory-100 p-2 text-charcoal-900 hover:bg-ivory-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-10">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze-600">
                {selected.category} · {selected.style}
              </div>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-charcoal-900">
                {selected.title}
              </h2>
            </div>

            {selected.sketch_url ? (
              <BeforeAfterSlider
                beforeUrl={selected.sketch_url}
                afterUrl={selected.image_url}
                beforeLabel="Reference Pencil Sketch"
                afterLabel={`${selected.style} Interior`}
                aspectClass="aspect-[16/10]"
              />
            ) : (
              <img
                src={selected.image_url}
                alt={selected.title}
                className="aspect-[16/10] w-full rounded-2xl object-cover border border-sand-200"
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-sand-200 bg-ivory-100 p-3.5">
                <div className="font-semibold uppercase tracking-wider text-charcoal-700/75">
                  Room Type
                </div>
                <div className="mt-1 text-sm font-medium text-charcoal-900">
                  {selected.room_type}
                </div>
              </div>
              <div className="rounded-xl border border-sand-200 bg-ivory-100 p-3.5">
                <div className="font-semibold uppercase tracking-wider text-charcoal-700/75">
                  Palette
                </div>
                <div className="mt-1 text-sm font-medium text-charcoal-900">
                  {selected.palette}
                </div>
              </div>
              <div className="rounded-xl border border-sand-200 bg-ivory-100 p-3.5">
                <div className="font-semibold uppercase tracking-wider text-charcoal-700/75">
                  Materials
                </div>
                <div className="mt-1 text-sm font-medium text-charcoal-900">
                  {selected.materials.length > 0 ? selected.materials.join(", ") : "Curated Finish"}
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-charcoal-700">{selected.description}</p>

            <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-sand-200">
              <button
                type="button"
                onClick={() => handleUseInRenderer(selected)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-6 py-2.5 text-sm font-medium text-ivory-50 hover:bg-charcoal-800 transition"
              >
                <Wand2 className="h-4 w-4 text-bronze-400" />
                <span>Apply Style in AI Renderer</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
