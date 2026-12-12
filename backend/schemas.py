"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class SketchUploadResponse(BaseModel):
    id: str
    project_id: int | None = None
    original_filename: str
    image_url: str
    download_url: str
    width: int
    height: int
    analysis_text: str = ""
    analysis_structured: dict[str, Any] | None = None
    created_at: datetime


class SketchAnalyzeRequest(BaseModel):
    sketch_id: str


class SketchAnalyzeResponse(BaseModel):
    sketch_id: str
    model: str
    summary_text: str
    structured: dict[str, Any]
    suggested_prompt: str


class PromptBuildRequest(BaseModel):
    analysis: str = ""
    room_type: str = "Living Room"
    style: str = "Luxury Contemporary"
    color_palette: str = "Warm Beige"
    custom_colors: str = ""
    materials: list[str] = Field(default_factory=list)
    lighting: str = "Natural Daylight"
    camera_view: str = "Preserve Original Perspective"
    custom_prompt: str = ""


class CropBox(BaseModel):
    x: float = Field(0.0, ge=0.0, le=0.95)
    y: float = Field(0.0, ge=0.0, le=0.95)
    w: float = Field(1.0, ge=0.05, le=1.0)
    h: float = Field(1.0, ge=0.05, le=1.0)


class SketchProcessRequest(BaseModel):
    sketch_id: str
    rotate_deg: int = 0
    crop_box: CropBox | None = None
    grayscale: bool = False
    edge_detection: bool = False
    enhance_sketch: bool = False
    edge_low: int = Field(60, ge=10, le=240)
    edge_high: int = Field(160, ge=20, le=255)


class SketchProcessResponse(BaseModel):
    id: str
    source_sketch_id: str
    source_image_url: str
    processed_image_url: str
    download_url: str
    width: int
    height: int
    operations: dict[str, Any]


class RenderGenerateRequest(BaseModel):
    sketch_id: str
    processed_sketch_id: str | None = None
    project_id: int | None = None
    project_name: str | None = None
    room_type: str = "Living Room"
    style: str = "Luxury Contemporary"
    color_palette: str = "Warm Beige"
    custom_colors: str = ""
    materials: list[str] = Field(default_factory=list)
    lighting: str = "Natural Daylight"
    camera_view: str = "Preserve Original Perspective"
    custom_prompt: str = ""
    analysis_summary: str = ""
    run_analysis_if_missing: bool = True
    resolution: str = "1024x1024"
    guidance: float = Field(4.5, ge=1.0, le=12.0)


class RenderResponse(BaseModel):
    id: str
    project_id: int | None = None
    sketch_id: str | None = None
    room_type: str
    style: str
    color_palette: str
    custom_colors: str
    materials: list[str]
    lighting: str
    camera_view: str
    custom_prompt: str
    final_prompt: str
    analysis_summary: str
    image_url: str
    sketch_url: str
    download_url: str
    width: int
    height: int
    resolution_label: str
    provider: str
    model_name: str
    is_saved_to_gallery: bool
    version_number: int
    created_at: datetime


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    description: str = ""
    room_type: str = "Living Room"
    style: str = "Luxury Contemporary"


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=160)
    description: str | None = None
    room_type: str | None = None
    style: str | None = None


class ProjectSummary(BaseModel):
    id: int
    name: str
    description: str
    room_type: str
    style: str
    cover_image_url: str
    sketch_count: int
    render_count: int
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(ProjectSummary):
    sketches: list[SketchUploadResponse]
    renders: list[RenderResponse]


class GalleryItemResponse(BaseModel):
    id: str
    title: str
    category: str
    room_type: str
    style: str
    description: str
    image_url: str
    sketch_url: str
    palette: str
    materials: list[str]
    is_curated: bool
    render_id: str | None = None
    created_at: datetime


class SettingsUpdateRequest(BaseModel):
    default_room_type: str | None = None
    default_style: str | None = None
    default_palette: str | None = None
    default_lighting: str | None = None
    default_resolution: str | None = None
    auto_analyze_on_upload: bool | None = None
    auto_save_projects: bool | None = None
    studio_name: str | None = None
