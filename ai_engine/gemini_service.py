"""Gemini Vision service for interior architecture sketch analysis."""

from __future__ import annotations

import json
import time
from typing import Any

from google import genai
from google.genai import types
from PIL import Image

from ai_engine.config import get_secret
from ai_engine.prompt_builder import INTERIOR_STYLES, ROOM_TYPES

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"

SKETCH_ANALYSIS_PROMPT = """
You are InteriorForge AI, a senior interior architect and spatial visualization specialist.

Carefully inspect the uploaded hand-drawn interior sketch, architectural drawing, or room reference image.
Describe ONLY what is visibly present in the image, preserving exact spatial relationships (left, right, center, foreground, background).

Return ONLY valid JSON matching this exact schema:
{
  "detected_room_type": "best match from [Living Room, Bedroom, Master Bedroom, Kitchen, Dining Room, Bathroom, Home Office, Kids Room, Studio Apartment, Full Home Interior]",
  "recommended_style": "best match from [Modern Minimalist, Luxury Contemporary, Scandinavian, Industrial, Traditional Indian, Modern Indian, Japandi, Bohemian, Mediterranean, Classic European, Art Deco, Contemporary Luxury]",
  "room_structure": "concise description of ceiling shape/height, floor plane, room geometry, and focal architectural walls",
  "wall_positions": "positions of left, right, back, and partition walls, alcoves, or niches",
  "doors_and_windows": "positions, proportions, and types of all visible windows, French doors, archways, or entry doors",
  "furniture_placement": "exact placement of visible furniture (sofas, beds, tables, chairs, cabinetry, islands, rugs, shelves) relative to walls and camera",
  "room_dimensions": "estimated proportions or dimensions if identifiable from scale cues (e.g. ceiling-to-door ratio, window width), or 'Estimated residential scale based on visible openings'",
  "lighting_and_architecture": "visible lighting fixtures, beams, ceiling coves, columns, paneling, molding, and natural daylight entry points",
  "existing_layout": "2-sentence concise architectural summary of the existing layout and camera perspective",
  "visual_preservation_notes": "key lines, focal points, and proportions that must remain locked during photorealistic rendering"
}
""".strip()


def get_gemini_client() -> tuple[genai.Client, str]:
    """Create a Google GenAI client and return (client, model_name)."""
    api_key = get_secret("GEMINI_API_KEY")
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your .env file "
            "(see .env.example) and restart the server."
        )
    model_name = get_secret("GEMINI_MODEL", DEFAULT_GEMINI_MODEL) or DEFAULT_GEMINI_MODEL
    return genai.Client(api_key=api_key), model_name


def _call_with_retry(func):
    for attempt in range(3):
        try:
            return func()
        except ValueError:
            raise
        except Exception as error:
            message = str(error)
            lower = message.lower()
            if (
                "api key" in lower
                or "api_key" in lower
                or "permission" in lower
                or "401" in message
                or "403" in message
            ):
                raise RuntimeError(f"Gemini authentication failed: {message}") from error
            if "429" in message or "quota" in lower or "rate" in lower:
                if attempt < 2:
                    time.sleep(2 ** (attempt + 1))
                    continue
                raise RuntimeError(f"Gemini rate limit exceeded (429): {message}") from error
            temporary = "503" in message or "unavailable" in lower or "timeout" in lower
            if temporary and attempt < 2:
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"Gemini analysis request failed: {message}") from error


def _format_analysis_text(structured: dict[str, Any]) -> str:
    """Format structured sketch analysis into a clean architectural summary."""
    lines = [
        f"1. Room Structure: {structured.get('room_structure', '')}",
        f"2. Wall Positions: {structured.get('wall_positions', '')}",
        f"3. Doors & Windows: {structured.get('doors_and_windows', '')}",
        f"4. Furniture Placement: {structured.get('furniture_placement', '')}",
        f"5. Room Dimensions: {structured.get('room_dimensions', '')}",
        f"6. Lighting & Architectural Elements: {structured.get('lighting_and_architecture', '')}",
        f"7. Existing Layout: {structured.get('existing_layout', '')}",
    ]
    return "\n".join(line for line in lines if line.strip())


def _normalize_structured_analysis(raw: dict[str, Any]) -> dict[str, Any]:
    detected_room = str(raw.get("detected_room_type") or "Living Room").strip()
    if detected_room not in ROOM_TYPES:
        detected_room = "Living Room"

    rec_style = str(raw.get("recommended_style") or "Luxury Contemporary").strip()
    if rec_style not in INTERIOR_STYLES:
        rec_style = "Luxury Contemporary"

    fields = (
        "room_structure",
        "wall_positions",
        "doors_and_windows",
        "furniture_placement",
        "room_dimensions",
        "lighting_and_architecture",
        "existing_layout",
        "visual_preservation_notes",
    )
    cleaned: dict[str, Any] = {
        "detected_room_type": detected_room,
        "recommended_style": rec_style,
    }
    for key in fields:
        cleaned[key] = str(raw.get(key) or "Not clearly identifiable from sketch.").strip()[:600]
    return cleaned


def analyze_interior_sketch(image: Image.Image) -> dict[str, Any]:
    """Analyze an uploaded interior room sketch with Gemini Vision."""
    client, model_name = get_gemini_client()

    # Keep payload brisk for Vision while preserving full sketch clarity
    prepared = image.convert("RGB")
    prepared.thumbnail((1400, 1400), Image.Resampling.LANCZOS)

    def _run():
        response = client.models.generate_content(
            model=model_name,
            contents=[SKETCH_ANALYSIS_PROMPT, prepared],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        if not response.text:
            raise RuntimeError("Gemini returned an empty response for the sketch.")

        raw_text = response.text.strip()
        if raw_text.startswith("```"):
            raw_text = raw_text.strip("`")
            if raw_text.startswith("json"):
                raw_text = raw_text[4:].strip()

        try:
            parsed = json.loads(raw_text)
            if not isinstance(parsed, dict):
                raise ValueError("Expected JSON object from Gemini.")
            structured = _normalize_structured_analysis(parsed)
        except Exception:
            # Fallback if model returned plain text instead of strict JSON
            structured = _normalize_structured_analysis(
                {
                    "room_structure": raw_text[:400],
                    "existing_layout": raw_text[:500],
                }
            )

        return {
            "structured": structured,
            "summary_text": _format_analysis_text(structured),
            "model": model_name,
        }

    return _call_with_retry(_run)
