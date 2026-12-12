"""Unified FastAPI application serving InteriorForge AI APIs, media assets, and React SPA."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from ai_engine.config import (
    GALLERY_ASSETS_DIR,
    HERO_ASSETS_DIR,
    PROCESSED_DIR,
    RENDERS_DIR,
    SAMPLES_DIR,
    STYLES_ASSETS_DIR,
    UPLOADS_DIR,
    WEB_DIST_DIR,
    get_ai_diagnostics,
)
from backend.database import get_db, init_db
from backend.models import DesignRender, GalleryItem, Project, SketchAsset, StudioSetting
from backend.routers import gallery, projects, render, sketch, upload
from backend.schemas import SettingsUpdateRequest


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="InteriorForge AI",
    description="AI-Powered Interior Home Design & Architectural Visualization Studio",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routers
app.include_router(upload.router)
app.include_router(sketch.router)
app.include_router(render.router)
app.include_router(projects.router)
app.include_router(gallery.router)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "InteriorForge AI",
        "frontend_built": (WEB_DIST_DIR / "index.html").exists(),
    }


@app.get("/api/diagnostics")
def diagnostics():
    """Return non-secret AI provider configuration status."""
    return get_ai_diagnostics()


@app.get("/api/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    """Aggregate studio metrics for the user dashboard."""
    project_count = db.query(Project).count()
    render_count = db.query(DesignRender).count()
    sketch_count = db.query(SketchAsset).count()
    saved_gallery_count = db.query(GalleryItem).filter(GalleryItem.is_curated.is_(False)).count()

    recent_projects = db.query(Project).order_by(Project.updated_at.desc()).limit(6).all()
    recent_sketches = db.query(SketchAsset).order_by(SketchAsset.created_at.desc()).limit(6).all()
    recent_renders = db.query(DesignRender).order_by(DesignRender.created_at.desc()).limit(6).all()
    featured_gallery = (
        db.query(GalleryItem).filter(GalleryItem.is_curated.is_(True)).limit(6).all()
    )

    return {
        "metrics": {
            "total_projects": project_count,
            "generated_designs": render_count,
            "uploaded_sketches": sketch_count,
            "saved_gallery_items": saved_gallery_count,
        },
        "recent_projects": [projects._summarize_project(p) for p in recent_projects],
        "recent_sketches": [upload._serialize_sketch(s) for s in recent_sketches],
        "recent_renders": [render.serialize_render(r) for r in recent_renders],
        "featured_gallery": [gallery._serialize_gallery_item(g) for g in featured_gallery],
        "diagnostics": get_ai_diagnostics(),
    }


@app.get("/api/settings")
def get_settings(db: Session = Depends(get_db)):
    """Return persisted studio settings alongside AI provider diagnostics."""
    rows = db.query(StudioSetting).all()
    raw = {row.key: row.value for row in rows}
    return {
        "settings": {
            "studio_name": raw.get("studio_name", "InteriorForge Studio"),
            "default_room_type": raw.get("default_room_type", "Living Room"),
            "default_style": raw.get("default_style", "Luxury Contemporary"),
            "default_palette": raw.get("default_palette", "Warm Beige"),
            "default_lighting": raw.get("default_lighting", "Natural Daylight"),
            "default_resolution": raw.get("default_resolution", "1024x1024"),
            "auto_analyze_on_upload": raw.get("auto_analyze_on_upload", "true") == "true",
            "auto_save_projects": raw.get("auto_save_projects", "true") == "true",
        },
        "diagnostics": get_ai_diagnostics(),
    }


@app.put("/api/settings")
def update_settings(payload: SettingsUpdateRequest, db: Session = Depends(get_db)):
    """Update studio default preferences."""
    updates = payload.model_dump(exclude_none=True)
    for key, val in updates.items():
        str_val = "true" if val is True else "false" if val is False else str(val)
        row = db.query(StudioSetting).filter(StudioSetting.key == key).first()
        if row:
            row.value = str_val
        else:
            db.add(StudioSetting(key=key, value=str_val))
    db.commit()
    return get_settings(db)


# Static media mounts
app.mount("/media/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="media_uploads")
app.mount("/media/processed", StaticFiles(directory=str(PROCESSED_DIR)), name="media_processed")
app.mount("/media/renders", StaticFiles(directory=str(RENDERS_DIR)), name="media_renders")
app.mount("/media/samples", StaticFiles(directory=str(SAMPLES_DIR)), name="media_samples")
app.mount("/media/styles", StaticFiles(directory=str(STYLES_ASSETS_DIR)), name="media_styles")
app.mount("/media/gallery", StaticFiles(directory=str(GALLERY_ASSETS_DIR)), name="media_gallery")
app.mount("/media/hero", StaticFiles(directory=str(HERO_ASSETS_DIR)), name="media_hero")

if (WEB_DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(WEB_DIST_DIR / "assets")), name="web_assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    """Serve compiled frontend SPA files or fallback to index.html for client-side routing."""
    if full_path.startswith("api/") or full_path.startswith("media/"):
        raise HTTPException(status_code=404, detail="Endpoint not found.")

    if WEB_DIST_DIR.exists():
        candidate = (WEB_DIST_DIR / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and str(candidate).startswith(str(WEB_DIST_DIR.resolve()))
        ):
            return FileResponse(candidate)

        index_file = WEB_DIST_DIR / "index.html"
        if index_file.exists():
            return FileResponse(index_file)

    return {
        "message": "InteriorForge AI API is running. Run `npm --prefix web run build` to serve the production UI."
    }
