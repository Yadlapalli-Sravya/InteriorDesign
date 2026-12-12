import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, KeyRound, Loader2, Save, XCircle } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { api, type AIDiagnostics, type RendererCatalog, type StudioSettings } from "../api/client";

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [diagnostics, setDiagnostics] = useState<AIDiagnostics | null>(null);
  const [catalog, setCatalog] = useState<RendererCatalog | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getSettings(), api.getRenderOptions()])
      .then(([settingsRes, catalogRes]) => {
        setSettings(settingsRes.settings);
        setDiagnostics(settingsRes.diagnostics);
        setCatalog(catalogRes);
      })
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : "Failed to load settings."));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedNotice(false);
    setErrorMsg(null);
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings);
      setDiagnostics(res.diagnostics);
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Studio Settings"
      subtitle="Manage default rendering preferences and inspect AI provider connectivity."
    >
      <div className="space-y-8 max-w-4xl">
        {errorMsg && (
          <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        {/* AI Provider Diagnostics */}
        <section className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-bronze-600" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                AI Engine & Credential Diagnostics
              </h2>
              <p className="text-xs text-charcoal-700">
                API secrets are stored strictly on the backend in <code>.env</code> and never
                exposed to browser code.
              </p>
            </div>
          </div>

          {diagnostics && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: "Gemini Vision",
                  role: "Sketch Structure Analysis",
                  configured: diagnostics.services.gemini.configured,
                  model: diagnostics.services.gemini.model,
                  vars: diagnostics.services.gemini.required_vars,
                },
                {
                  name: "Cloudflare Workers AI",
                  role: "FLUX Image-to-Image Render",
                  configured: diagnostics.services.cloudflare.configured,
                  model: diagnostics.services.cloudflare.model,
                  vars: diagnostics.services.cloudflare.required_vars,
                },
                {
                  name: "Replicate (Optional)",
                  role: "ControlNet Scribble Fallback",
                  configured: diagnostics.services.replicate.configured,
                  model: diagnostics.services.replicate.model,
                  vars: diagnostics.services.replicate.required_vars,
                },
              ].map((svc) => (
                <div
                  key={svc.name}
                  className="rounded-2xl border border-sand-200 bg-ivory-100 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-semibold text-charcoal-900">
                      {svc.name}
                    </span>
                    {svc.configured ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-bronze-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-charcoal-700">{svc.role}</div>
                  <div className="truncate rounded-lg bg-ivory-200 px-2 py-1 text-[11px] font-mono text-charcoal-800">
                    {svc.model}
                  </div>
                  <div className="text-[11px] font-medium">
                    Status:{" "}
                    <span className={svc.configured ? "text-emerald-700" : "text-bronze-700"}>
                      {svc.configured ? "Configured" : `Missing: ${svc.vars.join(", ")}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {diagnostics && (!diagnostics.ready_for_analysis || !diagnostics.ready_for_generation) && (
            <div className="rounded-xl border border-sand-300 bg-ivory-200/80 p-4 text-xs leading-relaxed text-charcoal-800">
              <strong>Setup Instructions:</strong> {diagnostics.setup_instructions}
            </div>
          )}
        </section>

        {/* Studio Preferences Form */}
        {settings && (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-sand-200 bg-ivory-50 p-6 shadow-xs space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sand-200">
              <div>
                <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                  Default Studio Preferences
                </h2>
                <p className="text-xs text-charcoal-700">
                  Persisted in the studio database across sessions.
                </p>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
                  <Check className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Studio Display Name
                </label>
                <input
                  type="text"
                  value={settings.studio_name}
                  onChange={(e) => setSettings({ ...settings, studio_name: e.target.value })}
                  className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Default Room Type
                </label>
                <select
                  value={settings.default_room_type}
                  onChange={(e) => setSettings({ ...settings, default_room_type: e.target.value })}
                  className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {(catalog?.room_types ?? []).map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Default Interior Style
                </label>
                <select
                  value={settings.default_style}
                  onChange={(e) => setSettings({ ...settings, default_style: e.target.value })}
                  className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {(catalog?.styles ?? []).map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800 mb-1.5">
                  Default Output Resolution
                </label>
                <select
                  value={settings.default_resolution}
                  onChange={(e) => setSettings({ ...settings, default_resolution: e.target.value })}
                  className="w-full rounded-xl border border-sand-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {(catalog?.resolutions ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal-900 px-6 py-2.5 text-sm font-medium text-ivory-50 hover:bg-charcoal-800 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin text-bronze-400" />
                ) : (
                  <Save className="h-4 w-4 text-bronze-400" />
                )}
                <span>Save Studio Preferences</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
};
