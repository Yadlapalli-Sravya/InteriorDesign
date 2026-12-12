"""Sketch analysis, prompt generation, sample listing, and Sketch Studio endpoints."""

from __future__ import annotations

import json
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from PIL import Image
from sqlalchemy.orm import Session

from ai_engine.config import PROCESSED_DIR, SAMPLES_DIR
from ai_engine.gemini_service import analyze_interior_sketch
from ai_engine.prompt_builder import build_interior_prompt
from ai_engine.sketch_processor import process_sketch_image
from backend.database import get_db
from backend.models import ProcessedSketch, SketchAsset
from backend.routers.upload import SAMPLE_SKETCHES
from backend.schemas import (
    PromptBuildRequest,
    SketchAnalyzeRequest,
    SketchAnalyzeResponse,
    SketchProcessRequest,
    SketchProcessResponse,
)

router = APIRouter(prefix="/api/sketch", tags=["sketch"])


@router.get("/samples")
def list_sample_sketches():
    """List available built-in sample interior pencil sketches."""
    items = []
    for sample in SAMPLE_SKETCHES:
        exists = (SAMPLES_DIR / sample["filename"]).exists()
        items.append(
            {
                **sample,
                "image_url": f"/media/samples/{sample['filename']}",
                "available": exists,
            }
        )
    return {"samples": items}


@router.post("/analyze", response_model=SketchAnalyzeResponse)
def analyze_sketch(payload: SketchAnalyzeRequest, db: Session = Depends(get_db)):
    """Analyze an uploaded sketch with Gemini Vision and persist architectural notes."""
    asset = db.query(SketchAsset).filter(SketchAsset.id == payload.sketch_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Uploaded sketch not found.")

    img_path = Path(asset.image_path)
    if not img_path.is_file():
        raise HTTPException(status_code=404, detail="Sketch image file missing on disk.")

    with Image.open(img_path) as raw_img:
        image = raw_img.convert("RGB")

    try:
        result = analyze_interior_sketch(image)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except RuntimeError as exc:
        msg = str(exc)
        status = 429 if "429" in msg else 502
        raise HTTPException(status_code=status, detail=msg) from exc

    structured = result["structured"]
    summary_text = result["summary_text"]

    asset.analysis_json = json.dumps(structured)
    asset.analysis_text = summary_text
    db.commit()

    suggested_prompt = build_interior_prompt(
        analysis=summary_text,
        room_type=structured.get("detected_room_type", "Living Room"),
        style=structured.get("recommended_style", "Luxury Contemporary"),
    )

    return SketchAnalyzeResponse(
        sketch_id=asset.id,
        model=result["model"],
        summary_text=summary_text,
        structured=structured,
        suggested_prompt=suggested_prompt,
    )


@router.post("/prompt")
def generate_prompt_preview(payload: PromptBuildRequest):
    """Assemble an optimized interior design prompt from analysis and customization options."""
    prompt = build_interior_prompt(
        analysis=payload.analysis,
        room_type=payload.room_type,
        style=payload.style,
        color_palette=payload.color_palette,
        custom_colors=payload.custom_colors,
        materials=payload.materials,
        lighting=payload.lighting,
        camera_view=payload.camera_view,
        custom_prompt=payload.custom_prompt,
    )
    return {"prompt": prompt}


@router.post("/process", response_model=SketchProcessResponse)
def process_sketch_studio(payload: SketchProcessRequest, db: Session = Depends(get_db)):
    """Process an uploaded sketch in Sketch Studio without modifying the original upload."""
    asset = db.query(SketchAsset).filter(SketchAsset.id == payload.sketch_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Source sketch not found.")

    src_path = Path(asset.image_path)
    if not src_path.is_file():
        raise HTTPException(status_code=404, detail="Source sketch file missing on disk.")

    with Image.open(src_path) as raw_img:
        source_img = raw_img.convert("RGB")

    crop_dict = payload.crop_box.model_dump() if payload.crop_box else None
    processed = process_sketch_image(
        source_img,
        rotate_deg=payload.rotate_deg,
        crop_box=crop_dict,
        grayscale=payload.grayscale,
        edge_detection=payload.edge_detection,
        enhance_sketch=payload.enhance_sketch,
        edge_low=payload.edge_low,
        edge_high=payload.edge_high,
    )

    proc_id = f"proc_{uuid.uuid4().hex[:12]}"
    dest_name = f"{proc_id}.png"
    dest_path = PROCESSED_DIR / dest_name
    processed.save(dest_path, format="PNG")

    ops = {
        "rotate_deg": payload.rotate_deg,
        "crop_box": crop_dict,
        "grayscale": payload.grayscale,
        "edge_detection": payload.edge_detection,
        "enhance_sketch": payload.enhance_sketch,
        "edge_low": payload.edge_low,
        "edge_high": payload.edge_high,
    }
    record = ProcessedSketch(
        id=proc_id,
        source_sketch_id=asset.id,
        operations_json=json.dumps(ops),
        image_path=str(dest_path),
        image_url=f"/media/processed/{dest_name}",
        width=processed.width,
        height=processed.height,
    )
    db.add(record)
    db.commit()

    return SketchProcessResponse(
        id=proc_id,
        source_sketch_id=asset.id,
        source_image_url=asset.image_url,
        processed_image_url=record.image_url,
        download_url=f"/api/downloads/processed/{dest_name}",
        width=processed.width,
        height=processed.height,
        operations=ops,
    )
