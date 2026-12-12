"""Automated backend API, image processing, and AI workflow tests for InteriorForge AI."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from backend.database import SessionLocal, init_db
from backend.main import app
from backend.models import DesignRender, GalleryItem, ProcessedSketch, Project, SketchAsset


def _make_test_sketch_bytes(width: int = 320, height: int = 240) -> bytes:
    img = Image.new("RGB", (width, height), (250, 248, 242))
    draw = ImageDraw.Draw(img)
    draw.rectangle([30, 30, width - 30, height - 30], outline=(40, 38, 35), width=3)
    draw.rectangle([70, 120, width - 70, height - 60], outline=(60, 58, 52), width=2)
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def client():
    init_db()
    with TestClient(app) as c:
        yield c

    # Clean up test-created database entries and files so workspace stays spotless
    db = SessionLocal()
    try:
        for row in db.query(GalleryItem).filter(GalleryItem.is_curated.is_(False)).all():
            db.delete(row)
        for row in db.query(DesignRender).all():
            if row.image_path and Path(row.image_path).is_file():
                Path(row.image_path).unlink(missing_ok=True)
            db.delete(row)
        for row in db.query(ProcessedSketch).all():
            if row.image_path and Path(row.image_path).is_file():
                Path(row.image_path).unlink(missing_ok=True)
            db.delete(row)
        for row in db.query(SketchAsset).all():
            if row.image_path and Path(row.image_path).is_file():
                Path(row.image_path).unlink(missing_ok=True)
            db.delete(row)
        for row in db.query(Project).all():
            db.delete(row)
        db.commit()
    finally:
        db.close()


def test_health_and_diagnostics(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "InteriorForge AI"
    assert body["frontend_built"] is True

    diag = client.get("/api/diagnostics")
    assert diag.status_code == 200
    d_body = diag.json()
    assert "services" in d_body
    assert "gemini" in d_body["services"]
    assert "cloudflare" in d_body["services"]


def test_spa_and_frontend_routes(client: TestClient):
    for route in ("/", "/dashboard", "/renderer", "/sketch-studio", "/gallery", "/projects", "/settings"):
        res = client.get(route)
        assert res.status_code == 200
        assert "InteriorForge AI" in res.text


def test_renderer_options_and_curated_gallery(client: TestClient):
    opts = client.get("/api/render/options")
    assert opts.status_code == 200
    data = opts.json()
    assert len(data["room_types"]) == 10
    assert len(data["styles"]) == 12
    assert "Warm Beige" in data["color_palettes"]
    assert "Marble" in data["materials"]
    assert "Natural Daylight" in data["lighting_options"]
    assert "Preserve Original Perspective" in data["camera_views"]

    gallery = client.get("/api/gallery")
    assert gallery.status_code == 200
    items = gallery.json()
    assert len(items) >= 12
    categories = {item["category"] for item in items}
    assert {
        "Living Rooms",
        "Bedrooms",
        "Kitchens",
        "Bathrooms",
        "Dining Rooms",
        "Office Interiors",
    }.issubset(categories)


def test_upload_sketch_and_validation(client: TestClient):
    bad = client.post(
        "/api/uploads/sketch",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert bad.status_code == 400

    sketch_bytes = _make_test_sketch_bytes()
    res = client.post(
        "/api/uploads/sketch",
        files={"file": ("living_room_sketch.png", sketch_bytes, "image/png")},
    )
    assert res.status_code == 200
    uploaded = res.json()
    assert uploaded["original_filename"] == "living_room_sketch.png"
    assert uploaded["width"] == 320
    assert uploaded["height"] == 240
    assert uploaded["image_url"].startswith("/media/uploads/")

    dl = client.get(uploaded["download_url"])
    assert dl.status_code == 200
    assert dl.headers["content-type"].startswith("image/png")


def test_sample_sketch_loading(client: TestClient):
    samples = client.get("/api/sketch/samples")
    assert samples.status_code == 200
    sample_list = samples.json()["samples"]
    assert len(sample_list) == 4
    assert all(s["available"] for s in sample_list)

    loaded = client.post("/api/uploads/sample/sketch-living-room")
    assert loaded.status_code == 200
    assert loaded.json()["original_filename"] == "sketch-living-room.png"


def test_sketch_studio_non_destructive_processing(client: TestClient):
    sketch_bytes = _make_test_sketch_bytes(400, 300)
    up = client.post(
        "/api/uploads/sketch",
        files={"file": ("studio_test.png", sketch_bytes, "image/png")},
    )
    assert up.status_code == 200
    sketch_id = up.json()["id"]

    proc = client.post(
        "/api/sketch/process",
        json={
            "sketch_id": sketch_id,
            "rotate_deg": 90,
            "crop_box": {"x": 0.1, "y": 0.1, "w": 0.8, "h": 0.8},
            "grayscale": True,
            "edge_detection": True,
            "enhance_sketch": True,
        },
    )
    assert proc.status_code == 200
    p_data = proc.json()
    assert p_data["source_sketch_id"] == sketch_id
    assert p_data["processed_image_url"] != up.json()["image_url"]

    dl = client.get(p_data["download_url"])
    assert dl.status_code == 200
    assert dl.headers["content-type"].startswith("image/png")


def test_prompt_preview_endpoint(client: TestClient):
    res = client.post(
        "/api/sketch/prompt",
        json={
            "analysis": "Back wall has tall casement window; sofa centered on left.",
            "room_type": "Living Room",
            "style": "Japandi",
            "color_palette": "Earthy Tones",
            "materials": ["Natural Wood", "Natural Stone"],
            "lighting": "Golden Hour",
            "camera_view": "Preserve Original Perspective",
            "custom_prompt": "Add soft linen drapery",
        },
    )
    assert res.status_code == 200
    prompt = res.json()["prompt"]
    assert "Japandi" in prompt
    assert "Living Room" in prompt
    assert "golden hour" in prompt.lower()
    assert "Add soft linen drapery" in prompt


def test_project_crud_and_settings(client: TestClient):
    created = client.post(
        "/api/projects",
        json={"name": "Ivory Residence", "room_type": "Living Room", "style": "Modern Minimalist"},
    )
    assert created.status_code == 201
    proj_id = created.json()["id"]

    renamed = client.patch(f"/api/projects/{proj_id}", json={"name": "Ivory Residence v2"})
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Ivory Residence v2"

    detail = client.get(f"/api/projects/{proj_id}")
    assert detail.status_code == 200
    assert detail.json()["name"] == "Ivory Residence v2"

    deleted = client.delete(f"/api/projects/{proj_id}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    settings = client.get("/api/settings")
    assert settings.status_code == 200
    upd = client.put("/api/settings", json={"default_style": "Japandi"})
    assert upd.status_code == 200
    assert upd.json()["settings"]["default_style"] == "Japandi"
    # Restore default
    client.put("/api/settings", json={"default_style": "Luxury Contemporary"})


def test_generate_render_missing_credentials_returns_clear_error(client: TestClient, monkeypatch):
    sketch_bytes = _make_test_sketch_bytes()
    up = client.post(
        "/api/uploads/sketch",
        files={"file": ("cred_test.png", sketch_bytes, "image/png")},
    )
    sketch_id = up.json()["id"]

    monkeypatch.delenv("CLOUDFLARE_ACCOUNT_ID", raising=False)
    monkeypatch.delenv("CLOUDFLARE_API_TOKEN", raising=False)
    monkeypatch.delenv("REPLICATE_API_TOKEN", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    with patch("ai_engine.config.get_secret", return_value=None), patch(
        "ai_engine.image_generator.get_secret", return_value=None
    ):
        res = client.post(
            "/api/render/generate",
            json={
                "sketch_id": sketch_id,
                "room_type": "Living Room",
                "style": "Luxury Contemporary",
                "run_analysis_if_missing": False,
            },
        )
    assert res.status_code == 503
    assert "credentials" in res.json()["detail"].lower()


def test_end_to_end_mocked_ai_pipeline_and_gallery_save(client: TestClient):
    sketch_bytes = _make_test_sketch_bytes()
    up = client.post(
        "/api/uploads/sketch",
        files={"file": ("e2e_sketch.png", sketch_bytes, "image/png")},
    )
    sketch_id = up.json()["id"]

    mock_analysis = {
        "model": "gemini-2.5-flash",
        "summary_text": "1. Room Structure: Rectangular living room with flat ceiling.",
        "structured": {
            "detected_room_type": "Living Room",
            "recommended_style": "Luxury Contemporary",
            "room_structure": "Rectangular living room",
            "wall_positions": "Left, back, and right walls visible",
            "doors_and_windows": "Large window on right wall",
            "furniture_placement": "Sofa on left, coffee table center",
            "room_dimensions": "Approx 5m x 6m",
            "lighting_and_architecture": "Natural daylight from right",
            "existing_layout": "Open living layout",
            "visual_preservation_notes": "Preserve sofa and window",
        },
    }
    mock_render_img = Image.new("RGB", (1024, 1024), (218, 206, 188))

    with patch("backend.routers.sketch.analyze_interior_sketch", return_value=mock_analysis):
        ana_res = client.post("/api/sketch/analyze", json={"sketch_id": sketch_id})
    assert ana_res.status_code == 200
    assert ana_res.json()["structured"]["detected_room_type"] == "Living Room"

    with patch(
        "backend.routers.render.generate_interior_render",
        return_value={
            "image": mock_render_img,
            "provider": "cloudflare",
            "model": "@cf/black-forest-labs/flux-2-klein-9b",
            "width": 1024,
            "height": 1024,
        },
    ):
        gen_res = client.post(
            "/api/render/generate",
            json={
                "sketch_id": sketch_id,
                "room_type": "Living Room",
                "style": "Luxury Contemporary",
                "color_palette": "Warm Beige",
                "materials": ["Marble", "Brass"],
                "lighting": "Natural Daylight",
                "camera_view": "Preserve Original Perspective",
                "resolution": "1024x1024",
            },
        )
    assert gen_res.status_code == 200
    ren = gen_res.json()
    assert ren["resolution_label"] == "1024 × 1024"
    assert ren["version_number"] == 1
    assert Path("generated_designs/renders", Path(ren["image_url"]).name).is_file()

    dl = client.get(ren["download_url"])
    assert dl.status_code == 200
    assert dl.headers["content-type"].startswith("image/png")

    saved = client.post(f"/api/gallery/save/{ren['id']}")
    assert saved.status_code == 200
    saved_id = saved.json()["id"]
    assert saved.json()["is_curated"] is False

    removed = client.delete(f"/api/gallery/{saved_id}")
    assert removed.status_code == 200
