"""AI Interior Renderer endpoints: catalog options, image-to-image generation, and render history."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from PIL import Image
from sqlalchemy.orm import Session

from ai_engine.config import RENDERS_DIR, get_ai_diagnostics
from ai_engine.gemini_service import analyze_interior_sketch
from ai_engine.image_generator import generate_interior_render
from ai_engine.prompt_builder import build_interior_prompt, get_renderer_catalog
from backend.database import get_db
from backend.models import DesignRender, ProcessedSketch, Project, SketchAsset
from backend.schemas import RenderGenerateRequest, RenderResponse

router = APIRouter(prefix="/api/render", tags=["render"])

RESOLUTION_MAP: dict[str, tuple[int, int]] = {
    "1024x1024": (1024, 1024),
    "1536x1536": (1536, 1536),
    "2048x2048": (2048, 2048),
}


def serialize_render(row: DesignRender) -> RenderResponse:
    try:
        materials = json.loads(row.materials_json or "[]")
        if not isinstance(materials, list):
            materials = []
    except Exception:
        materials = []

    return RenderResponse(
        id=row.id,
        project_id=row.project_id,
        sketch_id=row.sketch_id,
        room_type=row.room_type,
        style=row.style,
        color_palette=row.color_palette,
        custom_colors=row.custom_colors,
        materials=materials,
        lighting=row.lighting,
        camera_view=row.camera_view,
        custom_prompt=row.custom_prompt,
        final_prompt=row.final_prompt,
        analysis_summary=row.analysis_summary,
        image_url=row.image_url,
        sketch_url=row.sketch_url,
        download_url=f"/api/downloads/renders/{Path(row.image_path).name}",
        width=row.width,
        height=row.height,
        resolution_label=f"{row.width} × {row.height}",
        provider=row.provider,
        model_name=row.model_name,
        is_saved_to_gallery=row.is_saved_to_gallery,
        version_number=row.version_number,
        created_at=row.created_at,
    )


@router.get("/options")
def get_render_options():
    """Return room types, interior styles, palettes, materials, lighting, camera views, and resolutions."""
    return {
        **get_renderer_catalog(),
        "diagnostics": get_ai_diagnostics(),
    }


@router.post("/generate", response_model=RenderResponse)
def generate_render(payload: RenderGenerateRequest, db: Session = Depends(get_db)):
    """Execute the end-to-end Sketch -> Gemini Analysis -> FLUX Image-to-Image Interior Render workflow."""
    sketch_asset = db.query(SketchAsset).filter(SketchAsset.id == payload.sketch_id).first()
    if not sketch_asset:
        raise HTTPException(status_code=404, detail="Uploaded sketch was not found.")

    # Use processed sketch from Sketch Studio if explicitly provided, else original uploaded sketch
    ref_path = Path(sketch_asset.image_path)
    ref_url = sketch_asset.image_url
    if payload.processed_sketch_id:
        proc = (
            db.query(ProcessedSketch)
            .filter(ProcessedSketch.id == payload.processed_sketch_id)
            .first()
        )
        if proc and Path(proc.image_path).is_file():
            ref_path = Path(proc.image_path)
            ref_url = proc.image_url

    if not ref_path.is_file():
        raise HTTPException(status_code=404, detail="Reference sketch file is missing on disk.")

    with Image.open(ref_path) as raw_img:
        reference_image = raw_img.convert("RGB")

    # Step 1: Ensure we have an architectural sketch analysis
    analysis_summary = (payload.analysis_summary or sketch_asset.analysis_text or "").strip()
    if not analysis_summary and payload.run_analysis_if_missing:
        diagnostics = get_ai_diagnostics()
        if diagnostics["ready_for_analysis"]:
            try:
                analysis_res = analyze_interior_sketch(reference_image)
                analysis_summary = analysis_res["summary_text"]
                sketch_asset.analysis_text = analysis_summary
                sketch_asset.analysis_json = json.dumps(analysis_res["structured"])
                db.commit()
            except Exception:
                # Non-fatal if analysis fails when image model is ready; proceed with visual sketch reference
                analysis_summary = ""

    # Step 2: Build optimized interior architecture prompt
    final_prompt = build_interior_prompt(
        analysis=analysis_summary,
        room_type=payload.room_type,
        style=payload.style,
        color_palette=payload.color_palette,
        custom_colors=payload.custom_colors,
        materials=payload.materials,
        lighting=payload.lighting,
        camera_view=payload.camera_view,
        custom_prompt=payload.custom_prompt,
    )

    target_w, target_h = RESOLUTION_MAP.get(payload.resolution, (1024, 1024))

    # Step 3: Call real image-to-image generative model with the sketch as reference
    try:
        gen_result = generate_interior_render(
            sketch=reference_image,
            prompt=final_prompt,
            width=target_w,
            height=target_h,
            guidance=payload.guidance,
        )
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except RuntimeError as exc:
        msg = str(exc)
        status = 429 if "429" in msg or "rate limit" in msg.lower() else 502
        raise HTTPException(status_code=status, detail=msg) from exc

    generated_img: Image.Image = gen_result["image"]

    # Step 4: Validate & persist generated HD image
    render_id = f"ren_{uuid.uuid4().hex[:12]}"
    out_filename = f"{render_id}.png"
    out_path = RENDERS_DIR / out_filename
    generated_img.save(out_path, format="PNG")

    if not out_path.is_file() or out_path.stat().st_size == 0:
        raise HTTPException(status_code=500, detail="Generated image failed validation on save.")

    # Step 5: Link or auto-create Project for version history
    project: Project | None = None
    if payload.project_id is not None:
        project = db.query(Project).filter(Project.id == payload.project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Selected project not found.")
    else:
        default_name = (payload.project_name or "").strip() or f"{payload.style} {payload.room_type}"
        project = Project(
            name=default_name,
            description=f"{payload.room_type} rendered in {payload.style} ({payload.lighting}).",
            room_type=payload.room_type,
            style=payload.style,
            cover_image_url=f"/media/renders/{out_filename}",
        )
        db.add(project)
        db.flush()

    if sketch_asset.project_id is None:
        sketch_asset.project_id = project.id

    existing_versions = (
        db.query(DesignRender).filter(DesignRender.project_id == project.id).count()
    )
    version_number = existing_versions + 1

    render_record = DesignRender(
        id=render_id,
        project_id=project.id,
        sketch_id=sketch_asset.id,
        room_type=payload.room_type,
        style=payload.style,
        color_palette=payload.color_palette,
        custom_colors=payload.custom_colors,
        materials_json=json.dumps(payload.materials),
        lighting=payload.lighting,
        camera_view=payload.camera_view,
        custom_prompt=payload.custom_prompt,
        final_prompt=final_prompt,
        analysis_summary=analysis_summary,
        image_path=str(out_path),
        image_url=f"/media/renders/{out_filename}",
        sketch_url=ref_url,
        width=generated_img.width,
        height=generated_img.height,
        provider=gen_result["provider"],
        model_name=gen_result["model"],
        version_number=version_number,
    )
    project.cover_image_url = render_record.image_url
    project.room_type = payload.room_type
    project.style = payload.style
    project.updated_at = datetime.now(timezone.utc)

    db.add(render_record)
    db.commit()
    db.refresh(render_record)

    return serialize_render(render_record)


@router.get("/history", response_model=list[RenderResponse])
def list_render_history(limit: int = 24, db: Session = Depends(get_db)):
    """List recent AI-generated interior designs."""
    rows = (
        db.query(DesignRender)
        .order_by(DesignRender.created_at.desc())
        .limit(max(1, min(100, limit)))
        .all()
    )
    return [serialize_render(row) for row in rows]


@router.get("/{render_id}", response_model=RenderResponse)
def get_render_detail(render_id: str, db: Session = Depends(get_db)):
    """Fetch a single generated design by ID."""
    row = db.query(DesignRender).filter(DesignRender.id == render_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Design render not found.")
    return serialize_render(row)
