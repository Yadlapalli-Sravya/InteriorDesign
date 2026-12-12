"""Image-to-image interior rendering via Cloudflare Workers AI (FLUX) and optional Replicate."""

from __future__ import annotations

import base64
from io import BytesIO
from typing import Any

import requests
from PIL import Image, ImageFilter, ImageOps

from ai_engine.config import get_secret

DEFAULT_CLOUDFLARE_MODEL = "@cf/black-forest-labs/flux-2-klein-9b"
REPLICATE_MODEL_VERSION = "435061a1b5a4c1e26740464bf786efdfa9cb3a3ac488595a2de23e143fdb0117"


def is_cloudflare_configured() -> bool:
    """Return True when Cloudflare Workers AI credentials are set."""
    return bool(get_secret("CLOUDFLARE_ACCOUNT_ID") and get_secret("CLOUDFLARE_API_TOKEN"))


def is_replicate_configured() -> bool:
    """Return True when Replicate API token is set."""
    return bool(get_secret("REPLICATE_API_TOKEN"))


def _parse_cloudflare_error(response: requests.Response) -> str:
    status = response.status_code
    try:
        detail = response.json()
    except Exception:
        detail = response.text[:500]

    if status in (401, 403):
        return (
            f"Cloudflare authentication failed ({status}). Verify CLOUDFLARE_API_TOKEN has "
            f"'Workers AI: Read & Edit' permissions. Details: {detail}"
        )
    if status == 404:
        return (
            f"Cloudflare model endpoint not found (404). Verify CLOUDFLARE_ACCOUNT_ID and model ID. Details: {detail}"
        )
    if status == 429:
        return f"Cloudflare rate limit exceeded (429). Please wait a moment and try again. Details: {detail}"
    return f"Cloudflare Workers AI error ({status}): {detail}"


def _prepare_reference_png(sketch: Image.Image, max_dim: int = 511) -> bytes:
    """Prepare the sketch image as an EXIF-corrected RGB PNG within reference size constraints."""
    prepared = ImageOps.exif_transpose(sketch).convert("RGB")
    prepared.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = BytesIO()
    prepared.save(buf, format="PNG")
    return buf.getvalue()


def _apply_hd_refinement(image: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Upscale generated 1024x1024 output cleanly when higher HD export resolution is selected."""
    if image.width == target_w and image.height == target_h:
        return image
    upscaled = image.resize((target_w, target_h), Image.Resampling.LANCZOS)
    return upscaled.filter(ImageFilter.UnsharpMask(radius=1.1, percent=65, threshold=2))


def generate_cloudflare_interior(
    *,
    sketch: Image.Image,
    prompt: str,
    width: int = 1024,
    height: int = 1024,
    guidance: float = 4.5,
) -> dict[str, Any]:
    """Generate a photorealistic interior render from a reference sketch using Cloudflare FLUX."""
    account_id = get_secret("CLOUDFLARE_ACCOUNT_ID")
    api_token = get_secret("CLOUDFLARE_API_TOKEN")
    model_id = get_secret("CLOUDFLARE_FLUX_MODEL", DEFAULT_CLOUDFLARE_MODEL) or DEFAULT_CLOUDFLARE_MODEL

    if not account_id or not api_token:
        raise ValueError(
            "Cloudflare Workers AI credentials (CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN) "
            "are missing. Configure them in .env to enable AI interior rendering."
        )

    endpoint = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model_id}"

    # Cloudflare Workers AI image-to-image requires reference images < 512x512
    image_bytes = _prepare_reference_png(sketch, max_dim=511)

    # FLUX.2 Klein 9B natively targets 1024x1024; if user requested >1024 HD, generate at 1024 then refine
    gen_w = min(1024, max(512, int(width)))
    gen_h = min(1024, max(512, int(height)))

    data = {
        "prompt": prompt,
        "width": str(gen_w),
        "height": str(gen_h),
        "guidance": str(float(guidance)),
    }
    files = {
        "input_image_0": (
            "interior_sketch.png",
            image_bytes,
            "image/png",
        )
    }
    headers = {"Authorization": f"Bearer {api_token}"}

    try:
        response = requests.post(
            endpoint,
            headers=headers,
            data=data,
            files=files,
            timeout=300,
        )
    except requests.Timeout as exc:
        raise RuntimeError("Cloudflare Workers AI request timed out after 300 seconds.") from exc
    except requests.RequestException as exc:
        raise RuntimeError(f"Could not reach Cloudflare Workers AI: {exc}") from exc

    if response.status_code != 200:
        raise RuntimeError(_parse_cloudflare_error(response))

    content_type = (response.headers.get("content-type") or "").lower()
    generated_img: Image.Image | None = None

    if content_type.startswith("image/"):
        if not response.content:
            raise RuntimeError("Cloudflare returned an empty image payload.")
        try:
            generated_img = Image.open(BytesIO(response.content)).convert("RGB")
        except Exception as exc:
            raise RuntimeError(f"Cloudflare returned unreadable image bytes: {exc}") from exc
    else:
        try:
            payload = response.json()
        except ValueError as exc:
            raise RuntimeError(
                f"Unexpected non-JSON response from Cloudflare ({content_type}): {response.text[:300]}"
            ) from exc

        if not payload.get("success", True):
            raise RuntimeError(f"Cloudflare Workers AI returned an error: {payload.get('errors', payload)}")

        image_b64 = (payload.get("result") or {}).get("image")
        if not image_b64 or not isinstance(image_b64, str):
            raise RuntimeError("Cloudflare response did not contain a generated image.")

        if image_b64.startswith("data:image/") and "," in image_b64:
            image_b64 = image_b64.split(",", 1)[1]

        try:
            raw_bytes = base64.b64decode(image_b64)
            generated_img = Image.open(BytesIO(raw_bytes)).convert("RGB")
        except Exception as exc:
            raise RuntimeError(f"Failed to decode generated image from Cloudflare: {exc}") from exc

    if width > gen_w or height > gen_h:
        generated_img = _apply_hd_refinement(generated_img, width, height)

    return {
        "image": generated_img,
        "provider": "cloudflare",
        "model": model_id,
        "width": generated_img.width,
        "height": generated_img.height,
    }


def generate_replicate_interior(
    *,
    sketch: Image.Image,
    prompt: str,
    width: int = 1024,
    height: int = 1024,
) -> dict[str, Any]:
    """Optional fallback image-to-image generation via Replicate HTTP API."""
    token = get_secret("REPLICATE_API_TOKEN")
    if not token:
        raise ValueError("REPLICATE_API_TOKEN is missing.")

    buf = BytesIO()
    sketch_rgb = ImageOps.exif_transpose(sketch).convert("RGB")
    sketch_rgb.thumbnail((768, 768), Image.Resampling.LANCZOS)
    sketch_rgb.save(buf, format="PNG")
    data_uri = f"data:image/png;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"

    headers = {
        "Authorization": f"Token {token}",
        "Content-Type": "application/json",
    }
    body = {
        "version": REPLICATE_MODEL_VERSION,
        "input": {
            "image": data_uri,
            "prompt": prompt,
            "image_resolution": "768",
            "ddim_steps": 25,
            "scale": 8.5,
            "num_samples": "1",
            "a_prompt": "best quality, photorealistic interior architecture, architectural digest photography",
            "n_prompt": "cartoon, blurry, distorted walls, crooked perspective, low quality",
        },
    }

    resp = requests.post("https://api.replicate.com/v1/predictions", json=body, headers=headers, timeout=30)
    if resp.status_code not in (200, 201):
        raise RuntimeError(f"Replicate API error ({resp.status_code}): {resp.text[:300]}")
    pred = resp.json()
    poll_url = pred.get("urls", {}).get("get")
    if not poll_url:
        raise RuntimeError("Replicate did not return a prediction polling URL.")

    import time

    for _ in range(90):
        poll = requests.get(poll_url, headers=headers, timeout=20).json()
        status = poll.get("status")
        if status == "succeeded":
            outputs = poll.get("output") or []
            if not outputs:
                raise RuntimeError("Replicate returned empty output.")
            img_resp = requests.get(outputs[0], timeout=60)
            img_resp.raise_for_status()
            img = Image.open(BytesIO(img_resp.content)).convert("RGB")
            img = _apply_hd_refinement(img, width, height)
            return {
                "image": img,
                "provider": "replicate",
                "model": "jagilley/controlnet-scribble",
                "width": img.width,
                "height": img.height,
            }
        if status in ("failed", "canceled"):
            raise RuntimeError(f"Replicate prediction {status}: {poll.get('error')}")
        time.sleep(2)

    raise RuntimeError("Replicate generation timed out.")


def generate_interior_render(
    *,
    sketch: Image.Image,
    prompt: str,
    width: int = 1024,
    height: int = 1024,
    guidance: float = 4.5,
) -> dict[str, Any]:
    """Route image-to-image rendering to configured real AI provider (never fake)."""
    if is_cloudflare_configured():
        return generate_cloudflare_interior(
            sketch=sketch,
            prompt=prompt,
            width=width,
            height=height,
            guidance=guidance,
        )
    if is_replicate_configured():
        return generate_replicate_interior(
            sketch=sketch,
            prompt=prompt,
            width=width,
            height=height,
        )
    raise ValueError(
        "No image generation credentials are configured. Set CLOUDFLARE_ACCOUNT_ID and "
        "CLOUDFLARE_API_TOKEN (or REPLICATE_API_TOKEN) in your .env file and restart the server."
    )
