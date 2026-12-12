"""OpenCV & Pillow image validation and non-destructive Sketch Studio processing."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image, ImageOps

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB


def validate_and_load_image(raw_bytes: bytes, filename: str = "sketch.png") -> Image.Image:
    """Validate uploaded bytes as a readable PNG/JPG/JPEG image and normalize orientation."""
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError("Image exceeds the 15 MB upload limit.")

    ext = Path(filename).suffix.lower()
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file format. Please upload a PNG, JPG, or JPEG image.")

    try:
        img = Image.open(BytesIO(raw_bytes))
        img.verify()
        img = Image.open(BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError("Invalid or corrupted image file. Please upload a valid PNG or JPEG.") from exc

    if img.format and img.format.upper() not in ("PNG", "JPEG", "JPG"):
        raise ValueError(f"Unsupported image encoding ({img.format}). Use PNG, JPG, or JPEG.")

    normalized = ImageOps.exif_transpose(img).convert("RGB")
    if normalized.width < 64 or normalized.height < 64:
        raise ValueError("Image resolution is too small (minimum 64 × 64 pixels).")
    return normalized


def process_sketch_image(
    source_image: Image.Image,
    *,
    rotate_deg: int = 0,
    crop_box: dict[str, float] | None = None,
    grayscale: bool = False,
    edge_detection: bool = False,
    enhance_sketch: bool = False,
    edge_low: int = 60,
    edge_high: int = 160,
) -> Image.Image:
    """Apply non-destructive Sketch Studio adjustments to a copy of the source sketch."""
    img = source_image.convert("RGB")

    # 1. Rotation (clockwise degrees normalized)
    rot = int(rotate_deg) % 360
    if rot != 0:
        # PIL rotate is counter-clockwise, so negate for intuitive clockwise UI rotation
        img = img.rotate(-rot, expand=True, resample=Image.Resampling.BICUBIC, fillcolor=(250, 248, 244))

    # 2. Normalized crop box {x, y, w, h} in 0..1
    if crop_box:
        x = max(0.0, min(0.95, float(crop_box.get("x", 0.0))))
        y = max(0.0, min(0.95, float(crop_box.get("y", 0.0))))
        w = max(0.05, min(1.0 - x, float(crop_box.get("w", 1.0))))
        h = max(0.05, min(1.0 - y, float(crop_box.get("h", 1.0))))
        left = int(round(x * img.width))
        top = int(round(y * img.height))
        right = max(left + 16, int(round((x + w) * img.width)))
        bottom = max(top + 16, int(round((y + h) * img.height)))
        img = img.crop((left, top, min(img.width, right), min(img.height, bottom)))

    # Convert to OpenCV BGR for crisp sketch signal processing
    bgr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)

    # 3. Sketch enhancement (CLAHE + bilateral denoising + crisp line sharpening)
    if enhance_sketch:
        lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)
        l_chan, a_chan, b_chan = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.6, tileGridSize=(8, 8))
        l_enhanced = clahe.apply(l_chan)
        lab_enhanced = cv2.merge((l_enhanced, a_chan, b_chan))
        bgr = cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)
        bgr = cv2.bilateralFilter(bgr, d=5, sigmaColor=35, sigmaSpace=35)
        # Subtle unsharp mask to crisp up graphite strokes
        blurred = cv2.GaussianBlur(bgr, (0, 0), sigmaX=1.4)
        bgr = cv2.addWeighted(bgr, 1.45, blurred, -0.45, 0)

    # 4. Edge detection (architectural black-on-ivory line drawing)
    if edge_detection:
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (3, 3), 0)
        edges = cv2.Canny(blurred, threshold1=int(edge_low), threshold2=int(edge_high))
        # Dilate very slightly for crisp 1.5px architectural strokes, then invert on warm white paper
        kernel = np.ones((2, 2), np.uint8)
        edges = cv2.dilate(edges, kernel, iterations=1)
        inverted = 255 - edges
        rgb = cv2.cvtColor(inverted, cv2.COLOR_GRAY2RGB)
        return Image.fromarray(rgb)

    # 5. Grayscale conversion
    if grayscale:
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        rgb = cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB)
        return Image.fromarray(rgb)

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgb)
