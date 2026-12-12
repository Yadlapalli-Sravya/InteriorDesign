"""Image upload, sample sketch loading, and secure PNG download endpoints."""

from __future__ import annotations

import json
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from PIL import Image
from sqlalchemy.orm import Session

from ai_engine.config import PROCESSED_DIR, RENDERS_DIR, SAMPLES_DIR, UPLOADS_DIR
from ai_engine.sketch_processor import validate_and_load_image
from backend.database import get_db
from backend.models import Project, SketchAsset
from backend.schemas import SketchUploadResponse

router = APIRouter(prefix="/api", tags=["uploads"])

SAMPLE_SKETCHES = [
    {
        "id": "sketch-living-room",
        "title": "Modern Living Room Perspective",
        "room_type": "Living Room",
        "filename": "sketch-living-room.png",
        "description": "Two-point architectural pencil sketch with sectional sofa, coffee table, media wall, and tall floor-to-ceiling windows.",
    },
    {
        "id": "sketch-bedroom",
        "title": "Master Bedroom Suite Sketch",
        "room_type": "Master Bedroom",
        "filename": "sketch-bedroom.png",
        "description": "Hand-drawn bedroom layout featuring upholstered headboard wall, twin bedside tables, pendant lights, and balcony glazing.",
    },
    {
        "id": "sketch-kitchen",
        "title": "Island Kitchen & Dining Sketch",
        "room_type": "Kitchen",
        "filename": "sketch-kitchen.png",
        "description": "Pencil elevation of an open kitchen with central waterfall island, bar stools, upper cabinetry, and range hood.",
    },
    {
        "id": "sketch-home-office",
        "title": "Executive Home Office Sketch",
        "room_type": "Home Office",
        "filename": "sketch-home-office.png",
        "description": "Architectural study sketch with built-in floor-to-ceiling bookshelves, writing desk, task lamp, and casement window.",
    },
]


def _serialize_sketch(sketch: SketchAsset) -> SketchUploadResponse:
    structured = None
    if sketch.analysis_json:
        try:
            structured = json.loads(sketch.analysis_json)
        except Exception:
            structured = None
    return SketchUploadResponse(
        id=sketch.id,
        project_id=sketch.project_id,
        original_filename=sketch.original_filename,
        image_url=sketch.image_url,
        download_url=f"/api/downloads/uploads/{Path(sketch.image_path).name}",
        width=sketch.width,
        height=sketch.height,
        analysis_text=sketch.analysis_text,
        analysis_structured=structured,
        created_at=sketch.created_at,
    )


@router.post("/uploads/sketch", response_model=SketchUploadResponse)
async def upload_sketch(
    file: UploadFile = File(...),
    project_id: int | None = Form(None),
    db: Session = Depends(get_db),
):
    """Validate and persist an uploaded hand-drawn interior sketch."""
    raw = await file.read()
    try:
        image = validate_and_load_image(raw, file.filename or "sketch.png")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if project_id is not None:
        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj:
            raise HTTPException(status_code=404, detail="Selected project was not found.")

    sketch_id = f"sk_{uuid.uuid4().hex[:12]}"
    dest_name = f"{sketch_id}.png"
    dest_path = UPLOADS_DIR / dest_name
    image.save(dest_path, format="PNG")

    asset = SketchAsset(
        id=sketch_id,
        project_id=project_id,
        original_filename=file.filename or dest_name,
        image_path=str(dest_path),
        image_url=f"/media/uploads/{dest_name}",
        width=image.width,
        height=image.height,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return _serialize_sketch(asset)


@router.post("/uploads/sample/{sample_id}", response_model=SketchUploadResponse)
def load_sample_sketch(
    sample_id: str,
    project_id: int | None = None,
    db: Session = Depends(get_db),
):
    """Copy a curated sample interior pencil sketch into uploads so users can test immediately."""
    sample = next((item for item in SAMPLE_SKETCHES if item["id"] == sample_id), None)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample sketch not found.")

    src_path = SAMPLES_DIR / sample["filename"]
    if not src_path.exists():
        raise HTTPException(status_code=404, detail="Sample sketch asset missing on server.")

    with Image.open(src_path) as img:
        rgb = img.convert("RGB")
        sketch_id = f"sk_{uuid.uuid4().hex[:12]}"
        dest_name = f"{sketch_id}.png"
        dest_path = UPLOADS_DIR / dest_name
        rgb.save(dest_path, format="PNG")
        width, height = rgb.size

    asset = SketchAsset(
        id=sketch_id,
        project_id=project_id,
        original_filename=sample["filename"],
        image_path=str(dest_path),
        image_url=f"/media/uploads/{dest_name}",
        width=width,
        height=height,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return _serialize_sketch(asset)


@router.get("/uploads/sketches", response_model=list[SketchUploadResponse])
def list_recent_sketches(limit: int = 20, db: Session = Depends(get_db)):
    """Return recently uploaded sketches."""
    rows = (
        db.query(SketchAsset)
        .order_by(SketchAsset.created_at.desc())
        .limit(max(1, min(50, limit)))
        .all()
    )
    return [_serialize_sketch(row) for row in rows]


@router.get("/downloads/{kind}/{filename}")
def download_image(kind: str, filename: str):
    """Serve an uploaded, processed, or rendered PNG as a downloadable attachment."""
    dir_map = {
        "uploads": UPLOADS_DIR,
        "processed": PROCESSED_DIR,
        "renders": RENDERS_DIR,
    }
    base_dir = dir_map.get(kind)
    if not base_dir:
        raise HTTPException(status_code=404, detail="Invalid download category.")

    safe_name = Path(filename).name
    target = (base_dir / safe_name).resolve()
    if not str(target).startswith(str(base_dir.resolve())) or not target.is_file():
        raise HTTPException(status_code=404, detail="Requested image file was not found.")

    download_name = (
        f"InteriorForge_HD_{safe_name}" if kind == "renders" else f"InteriorForge_{safe_name}"
    )
    return FileResponse(
        path=target,
        media_type="image/png",
        filename=download_name,
    )
