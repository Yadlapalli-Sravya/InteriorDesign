"""Configuration, environment loading, directory setup, and AI provider diagnostics."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

GENERATED_DIR = BASE_DIR / "generated_designs"
UPLOADS_DIR = GENERATED_DIR / "uploads"
PROCESSED_DIR = GENERATED_DIR / "processed"
RENDERS_DIR = GENERATED_DIR / "renders"

ASSETS_DIR = BASE_DIR / "assets"
SAMPLES_DIR = ASSETS_DIR / "samples"
STYLES_ASSETS_DIR = ASSETS_DIR / "styles"
GALLERY_ASSETS_DIR = ASSETS_DIR / "gallery"
HERO_ASSETS_DIR = ASSETS_DIR / "hero"
WEB_DIST_DIR = BASE_DIR / "web" / "dist"

for _dir in (
    GENERATED_DIR,
    UPLOADS_DIR,
    PROCESSED_DIR,
    RENDERS_DIR,
    ASSETS_DIR,
    SAMPLES_DIR,
    STYLES_ASSETS_DIR,
    GALLERY_ASSETS_DIR,
    HERO_ASSETS_DIR,
):
    _dir.mkdir(parents=True, exist_ok=True)


def get_secret(key: str, default: str | None = None) -> str | None:
    """Resolve a configuration value from environment variables (reloading .env if needed)."""
    load_dotenv(BASE_DIR / ".env", override=False)
    val = os.getenv(key)
    if val and val.strip():
        return val.strip()
    return default


def _secret_status(key: str) -> str:
    val = get_secret(key)
    return "env" if val else "missing"


def get_ai_diagnostics() -> dict[str, Any]:
    """Return non-secret configuration diagnostics for Gemini, Cloudflare, and Replicate."""
    gemini_src = _secret_status("GEMINI_API_KEY")
    cf_id_src = _secret_status("CLOUDFLARE_ACCOUNT_ID")
    cf_tok_src = _secret_status("CLOUDFLARE_API_TOKEN")
    rep_src = _secret_status("REPLICATE_API_TOKEN")

    gemini_model = get_secret("GEMINI_MODEL", "gemini-2.5-flash") or "gemini-2.5-flash"
    cf_model = (
        get_secret("CLOUDFLARE_FLUX_MODEL", "@cf/black-forest-labs/flux-2-klein-9b")
        or "@cf/black-forest-labs/flux-2-klein-9b"
    )

    missing_required: list[str] = []
    if gemini_src == "missing":
        missing_required.append("GEMINI_API_KEY")
    if cf_id_src == "missing" and rep_src == "missing":
        missing_required.append("CLOUDFLARE_ACCOUNT_ID")
    if cf_tok_src == "missing" and rep_src == "missing":
        missing_required.append("CLOUDFLARE_API_TOKEN")

    cloudflare_ready = cf_id_src != "missing" and cf_tok_src != "missing"
    replicate_ready = rep_src != "missing"

    return {
        "env_file_present": (BASE_DIR / ".env").exists(),
        "missing_required": missing_required,
        "ready_for_analysis": gemini_src != "missing",
        "ready_for_generation": cloudflare_ready or replicate_ready,
        "services": {
            "gemini": {
                "configured": gemini_src != "missing",
                "model": gemini_model,
                "source": gemini_src,
                "required_vars": ["GEMINI_API_KEY"],
                "missing_vars": [] if gemini_src != "missing" else ["GEMINI_API_KEY"],
            },
            "cloudflare": {
                "configured": cloudflare_ready,
                "model": cf_model,
                "sources": {
                    "CLOUDFLARE_ACCOUNT_ID": cf_id_src,
                    "CLOUDFLARE_API_TOKEN": cf_tok_src,
                },
                "required_vars": ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
                "missing_vars": [
                    name
                    for name, src in (
                        ("CLOUDFLARE_ACCOUNT_ID", cf_id_src),
                        ("CLOUDFLARE_API_TOKEN", cf_tok_src),
                    )
                    if src == "missing"
                ],
            },
            "replicate": {
                "configured": replicate_ready,
                "model": "jagilley/controlnet-scribble",
                "source": rep_src,
                "optional": True,
                "required_vars": ["REPLICATE_API_TOKEN"],
                "missing_vars": [] if replicate_ready else ["REPLICATE_API_TOKEN"],
            },
        },
        "setup_instructions": (
            "Copy .env.example to .env in the project root and configure GEMINI_API_KEY, "
            "CLOUDFLARE_ACCOUNT_ID, and CLOUDFLARE_API_TOKEN, then restart the server."
        ),
    }
