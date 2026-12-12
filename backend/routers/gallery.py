"""Design Gallery endpoints: curated interior architecture examples + user-saved renders."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import DesignRender, GalleryItem
from backend.schemas import GalleryItemResponse

router = APIRouter(prefix="/api/gallery", tags=["gallery"])

ROOM_TO_GALLERY_CATEGORY = {
    "Living Room": "Living Rooms",
    "Studio Apartment": "Living Rooms",
    "Full Home Interior": "Living Rooms",
    "Bedroom": "Bedrooms",
    "Master Bedroom": "Bedrooms",
    "Kids Room": "Bedrooms",
    "Kitchen": "Kitchens",
    "Bathroom": "Bathrooms",
    "Dining Room": "Dining Rooms",
    "Home Office": "Office Interiors",
}


def _serialize_gallery_item(row: GalleryItem) -> GalleryItemResponse:
    try:
        materials = json.loads(row.materials_json or "[]")
        if not isinstance(materials, list):
            materials = []
    except Exception:
        materials = []

    return GalleryItemResponse(
        id=row.id,
        title=row.title,
        category=row.category,
        room_type=row.room_type,
        style=row.style,
        description=row.description,
        image_url=row.image_url,
        sketch_url=row.sketch_url,
        palette=row.palette,
        materials=materials,
        is_curated=row.is_curated,
        render_id=row.render_id,
        created_at=row.created_at,
    )


@router.get("", response_model=list[GalleryItemResponse])
def list_gallery(
    category: str | None = None,
    style: str | None = None,
    saved_only: bool = False,
    db: Session = Depends(get_db),
):
    """List interior design gallery items filtered by category, style, or personal saves."""
    query = db.query(GalleryItem)
    if category and category != "All":
        query = query.filter(GalleryItem.category == category)
    if style and style != "All":
        query = query.filter(GalleryItem.style == style)
    if saved_only:
        query = query.filter(GalleryItem.is_curated.is_(False))

    items = query.order_by(GalleryItem.is_curated.asc(), GalleryItem.created_at.desc()).all()
    return [_serialize_gallery_item(item) for item in items]


@router.post("/save/{render_id}", response_model=GalleryItemResponse)
def save_render_to_gallery(render_id: str, db: Session = Depends(get_db)):
    """Save an AI-generated interior design render into the user's personal Design Gallery."""
    render = db.query(DesignRender).filter(DesignRender.id == render_id).first()
    if not render:
        raise HTTPException(status_code=404, detail="Generated render not found.")

    existing = db.query(GalleryItem).filter(GalleryItem.render_id == render_id).first()
    if existing:
        render.is_saved_to_gallery = True
        db.commit()
        return _serialize_gallery_item(existing)

    category = ROOM_TO_GALLERY_CATEGORY.get(render.room_type, "Living Rooms")
    item = GalleryItem(
        id=f"saved-{uuid.uuid4().hex[:10]}",
        title=f"{render.style} {render.room_type}",
        category=category,
        room_type=render.room_type,
        style=render.style,
        description=render.custom_prompt or f"{render.lighting} · {render.color_palette}",
        image_url=render.image_url,
        sketch_url=render.sketch_url,
        palette=render.color_palette,
        materials_json=render.materials_json,
        is_curated=False,
        render_id=render.id,
    )
    render.is_saved_to_gallery = True
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_gallery_item(item)


@router.delete("/{item_id}")
def remove_from_gallery(item_id: str, db: Session = Depends(get_db)):
    """Remove a user-saved design from the personal gallery."""
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found.")
    if item.is_curated:
        raise HTTPException(status_code=400, detail="Curated studio inspirations cannot be deleted.")

    if item.render_id:
        render = db.query(DesignRender).filter(DesignRender.id == item.render_id).first()
        if render:
            render.is_saved_to_gallery = False

    db.delete(item)
    db.commit()
    return {"deleted": True, "id": item_id}
