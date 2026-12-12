"""Unit tests for Sketch Studio OpenCV processing and Interior prompt assembly."""

from __future__ import annotations

from io import BytesIO

import pytest
from PIL import Image, ImageDraw

from ai_engine.prompt_builder import INTERIOR_STYLES, ROOM_TYPES, build_interior_prompt
from ai_engine.sketch_processor import process_sketch_image, validate_and_load_image


def _sample_image(w: int = 300, h: int = 200) -> Image.Image:
    img = Image.new("RGB", (w, h), (248, 244, 236))
    d = ImageDraw.Draw(img)
    d.rectangle([20, 20, w - 20, h - 20], outline=(35, 32, 30), width=4)
    d.line([(20, 20), (100, 70)], fill=(35, 32, 30), width=3)
    return img


def test_validate_and_load_image_rejects_tiny_or_corrupt():
    with pytest.raises(ValueError):
        validate_and_load_image(b"", "empty.png")

    with pytest.raises(ValueError):
        validate_and_load_image(b"not-an-image", "bad.png")

    tiny = Image.new("RGB", (32, 32), (255, 255, 255))
    buf = BytesIO()
    tiny.save(buf, format="PNG")
    with pytest.raises(ValueError):
        validate_and_load_image(buf.getvalue(), "tiny.png")


def test_process_sketch_image_operations():
    src = _sample_image(300, 200)

    # Rotation by 90 swaps dimensions
    rot = process_sketch_image(src, rotate_deg=90)
    assert rot.size == (200, 300)

    # Crop preserves bounded dimensions
    cropped = process_sketch_image(src, crop_box={"x": 0.1, "y": 0.1, "w": 0.5, "h": 0.5})
    assert cropped.size == (150, 100)

    # Edge detection + enhancement produces valid RGB output
    edges = process_sketch_image(src, edge_detection=True, enhance_sketch=True)
    assert edges.mode == "RGB"
    assert edges.size == (300, 200)

    # Grayscale conversion keeps equal channel values
    gray = process_sketch_image(src, grayscale=True)
    r, g, b = gray.getpixel((10, 10))
    assert r == g == b


def test_build_interior_prompt_contains_all_selections():
    assert len(ROOM_TYPES) == 10
    assert len(INTERIOR_STYLES) == 12

    prompt = build_interior_prompt(
        analysis="Back wall window, L-sofa left, oak coffee table center.",
        room_type="Master Bedroom",
        style="Modern Indian",
        color_palette="Custom Colors",
        custom_colors="Terracotta silk and warm sandstone",
        materials=["Marble", "Brass"],
        lighting="Warm Ambient Lighting",
        camera_view="Architectural Perspective",
        custom_prompt="Include woven cane wardrobe shutters.",
    )
    assert "Master Bedroom" in prompt
    assert "Modern Indian" in prompt
    assert "Terracotta silk and warm sandstone" in prompt
    assert "Calacatta or Carrara marble" in prompt
    assert "satin brass" in prompt
    assert "2700K architectural cove LED" in prompt
    assert "two-point architectural visualization" in prompt
    assert "Include woven cane wardrobe shutters." in prompt
