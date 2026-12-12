"""Idempotent database seeding for curated InteriorForge AI Design Gallery examples."""

from __future__ import annotations

import json
from sqlalchemy.orm import Session

from backend.models import GalleryItem, StudioSetting

CURATED_GALLERY_ITEMS = [
    {
        "id": "curated-living-1",
        "title": "Champagne Travertine Salon",
        "category": "Living Rooms",
        "room_type": "Living Room",
        "style": "Luxury Contemporary",
        "description": "Warm ivory bouclé curved sofa anchored on honed travertine slabs with fluted walnut millwork and recessed bronze lighting.",
        "image_url": "/media/gallery/living-luxury.png",
        "sketch_url": "/media/samples/sketch-living-room.png",
        "palette": "Warm Beige",
        "materials": ["Marble", "Natural Wood", "Brass"],
    },
    {
        "id": "curated-living-2",
        "title": "Kyoto-Nordic Quiet Lounge",
        "category": "Living Rooms",
        "room_type": "Living Room",
        "style": "Japandi",
        "description": "Low-profile oak daybed, limewash plaster walls, shoji-inspired timber partitions, and soft afternoon daylight.",
        "image_url": "/media/gallery/living-japandi.png",
        "sketch_url": "/media/samples/sketch-living-room.png",
        "palette": "Earthy Tones",
        "materials": ["Natural Wood", "Natural Stone"],
    },
    {
        "id": "curated-bedroom-1",
        "title": "Alabaster Primary Sanctuary",
        "category": "Bedrooms",
        "room_type": "Master Bedroom",
        "style": "Modern Minimalist",
        "description": "Monolithic linen headboard wall with warm ambient cove glow, wide-plank European oak floors, and sheer linen drapery.",
        "image_url": "/media/gallery/bedroom-minimalist.png",
        "sketch_url": "/media/samples/sketch-bedroom.png",
        "palette": "Warm Beige",
        "materials": ["Natural Wood", "Velvet"],
    },
    {
        "id": "curated-bedroom-2",
        "title": "Deccan Heritage Bedroom Suite",
        "category": "Bedrooms",
        "room_type": "Bedroom",
        "style": "Modern Indian",
        "description": "Hand-woven cane headboard framed in Burma teak, artisanal brass sconces, and breathable organic cotton textiles.",
        "image_url": "/media/gallery/bedroom-modern-indian.png",
        "sketch_url": "/media/samples/sketch-bedroom.png",
        "palette": "Natural Wood",
        "materials": ["Natural Wood", "Brass"],
    },
    {
        "id": "curated-kitchen-1",
        "title": "Calacatta & Smoked Oak Kitchen",
        "category": "Kitchens",
        "room_type": "Kitchen",
        "style": "Contemporary Luxury",
        "description": "Sculptural waterfall marble island with integrated brushed brass fixtures, fluted oak tall cabinetry, and linear pendant.",
        "image_url": "/media/gallery/kitchen-luxury.png",
        "sketch_url": "/media/samples/sketch-kitchen.png",
        "palette": "Warm Beige",
        "materials": ["Marble", "Natural Wood", "Brass"],
    },
    {
        "id": "curated-kitchen-2",
        "title": "Copenhagen Sunlit Kitchen",
        "category": "Kitchens",
        "room_type": "Kitchen",
        "style": "Scandinavian",
        "description": "Matte chalk-white joinery paired with soap-finished ash countertops, ceramic tiles, and crisp morning daylight.",
        "image_url": "/media/gallery/kitchen-scandi.png",
        "sketch_url": "/media/samples/sketch-kitchen.png",
        "palette": "White and Grey",
        "materials": ["Natural Wood", "Natural Stone"],
    },
    {
        "id": "curated-bathroom-1",
        "title": "Travertine Hammam Spa Bath",
        "category": "Bathrooms",
        "room_type": "Bathroom",
        "style": "Mediterranean",
        "description": "Arched plaster shower alcove, monolithic carved stone basin, warm brushed bronze taps, and indirect ceiling glow.",
        "image_url": "/media/gallery/bathroom-spa.png",
        "sketch_url": "",
        "palette": "Warm Beige",
        "materials": ["Natural Stone", "Brass", "Glass"],
    },
    {
        "id": "curated-bathroom-2",
        "title": "Obsidian & Brass Powder Suite",
        "category": "Bathrooms",
        "room_type": "Bathroom",
        "style": "Art Deco",
        "description": "Fluted dark stone vanity, arched backlit brass mirror, geometric marble floor mosaic, and warm evening illumination.",
        "image_url": "/media/gallery/bathroom-artdeco.png",
        "sketch_url": "",
        "palette": "Black and Gold",
        "materials": ["Marble", "Brass", "Glass"],
    },
    {
        "id": "curated-dining-1",
        "title": "Haussmann Heritage Dining Room",
        "category": "Dining Rooms",
        "room_type": "Dining Room",
        "style": "Classic European",
        "description": "Herringbone oak floor, panelled wainscoting walls, sculpted travertine dining table, and sculptural alabaster chandelier.",
        "image_url": "/media/gallery/dining-european.png",
        "sketch_url": "",
        "palette": "Warm Beige",
        "materials": ["Natural Wood", "Marble", "Velvet"],
    },
    {
        "id": "curated-dining-2",
        "title": "Artisanal Terracotta Dining Hall",
        "category": "Dining Rooms",
        "room_type": "Dining Room",
        "style": "Bohemian",
        "description": "Solid reclaimed walnut table surrounded by woven wishbone chairs, limewashed walls, and warm sculptural pendant lights.",
        "image_url": "/media/gallery/dining-boho.png",
        "sketch_url": "",
        "palette": "Earthy Tones",
        "materials": ["Natural Wood", "Natural Stone"],
    },
    {
        "id": "curated-office-1",
        "title": "Executive Walnut Study",
        "category": "Office Interiors",
        "room_type": "Home Office",
        "style": "Industrial",
        "description": "Floor-to-ceiling blackened steel glazing, bespoke walnut library shelving, cognac leather desk chair, and warm task lighting.",
        "image_url": "/media/gallery/office-industrial.png",
        "sketch_url": "/media/samples/sketch-home-office.png",
        "palette": "Earthy Tones",
        "materials": ["Natural Wood", "Concrete", "Glass"],
    },
    {
        "id": "curated-office-2",
        "title": "Ivory Atelier Home Office",
        "category": "Office Interiors",
        "room_type": "Home Office",
        "style": "Modern Minimalist",
        "description": "Floating stone-topped architectural desk, acoustic fluted oak wall panels, and glare-free diffused daylight.",
        "image_url": "/media/gallery/office-minimalist.png",
        "sketch_url": "/media/samples/sketch-home-office.png",
        "palette": "White and Grey",
        "materials": ["Natural Wood", "Natural Stone"],
    },
]

DEFAULT_SETTINGS = {
    "studio_name": "InteriorForge Studio",
    "default_room_type": "Living Room",
    "default_style": "Luxury Contemporary",
    "default_palette": "Warm Beige",
    "default_lighting": "Natural Daylight",
    "default_resolution": "1024x1024",
    "auto_analyze_on_upload": "true",
    "auto_save_projects": "true",
}


def seed_curated_gallery(db: Session) -> None:
    """Insert curated gallery items and default studio settings if missing."""
    existing_ids = {
        row[0] for row in db.query(GalleryItem.id).filter(GalleryItem.is_curated.is_(True)).all()
    }
    for item in CURATED_GALLERY_ITEMS:
        if item["id"] not in existing_ids:
            db.add(
                GalleryItem(
                    id=item["id"],
                    title=item["title"],
                    category=item["category"],
                    room_type=item["room_type"],
                    style=item["style"],
                    description=item["description"],
                    image_url=item["image_url"],
                    sketch_url=item["sketch_url"],
                    palette=item["palette"],
                    materials_json=json.dumps(item["materials"]),
                    is_curated=True,
                )
            )

    existing_keys = {row[0] for row in db.query(StudioSetting.key).all()}
    for key, val in DEFAULT_SETTINGS.items():
        if key not in existing_keys:
            db.add(StudioSetting(key=key, value=val))

    db.commit()
