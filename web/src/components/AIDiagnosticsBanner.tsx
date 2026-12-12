import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Settings } from "lucide-react";
import type { AIDiagnostics } from "../api/client";

interface AIDiagnosticsBannerProps {
  diagnostics: AIDiagnostics | null;
  compact?: boolean;
}

export const AIDiagnosticsBanner: React.FC<AIDiagnosticsBannerProps> = ({
  diagnostics,
  compact = false,
}) => {
  if (!diagnostics) return null;

  const geminiReady = diagnostics.ready_for_analysis;
  const genReady = diagnostics.ready_for_generation;

  if (geminiReady && genReady) {
    if (compact) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-700/20 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>
            <strong>AI Studio Connected:</strong> Gemini Vision ({diagnostics.services.gemini.model}) &{" "}
            {diagnostics.services.cloudflare.configured
              ? `Cloudflare FLUX (${diagnostics.services.cloudflare.model})`
              : "Replicate ControlNet"}
          </span>
        </div>
        <Link
          to="/settings"
          className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
        >
          Provider Status
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-bronze-500/35 bg-ivory-200 px-4 py-3.5 text-sm text-charcoal-900 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-bronze-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-charcoal-900">
              AI API credentials require configuration
            </p>
            <p className="mt-0.5 text-xs text-charcoal-700">
              {!geminiReady && !genReady
                ? "Configure GEMINI_API_KEY, CLOUDFLARE_ACCOUNT_ID, and CLOUDFLARE_API_TOKEN in .env to enable AI sketch analysis and HD rendering."
                : !geminiReady
                  ? "GEMINI_API_KEY is missing in .env (required for AI sketch analysis)."
                  : "CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN are missing in .env (required for FLUX image-to-image rendering)."}
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl border border-sand-300 bg-ivory-50 px-3 py-1.5 text-xs font-medium text-charcoal-900 hover:bg-ivory-100 shrink-0"
        >
          <Settings className="h-3.5 w-3.5 text-bronze-600" />
          Setup Guide
        </Link>
      </div>
    </div>
  );
};
