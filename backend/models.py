"""SQLAlchemy ORM models for projects, sketches, renders, gallery, and studio settings."""

from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    room_type: Mapped[str] = mapped_column(String(80), default="Living Room", nullable=False)
    style: Mapped[str] = mapped_column(String(80), default="Luxury Contemporary", nullable=False)
    cover_image_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    sketches: Mapped[list["SketchAsset"]] = relationship(
        "SketchAsset", back_populates="project", cascade="all, delete-orphan"
    )
    renders: Mapped[list["DesignRender"]] = relationship(
        "DesignRender", back_populates="project", cascade="all, delete-orphan"
    )


class SketchAsset(Base):
    __tablename__ = "sketch_assets"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, index=True)
    project_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    width: Mapped[int] = mapped_column(Integer, default=0)
    height: Mapped[int] = mapped_column(Integer, default=0)
    analysis_json: Mapped[str] = mapped_column(Text, default="", nullable=False)
    analysis_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    project: Mapped["Project | None"] = relationship("Project", back_populates="sketches")
    renders: Mapped[list["DesignRender"]] = relationship("DesignRender", back_populates="sketch")


class ProcessedSketch(Base):
    __tablename__ = "processed_sketches"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, index=True)
    source_sketch_id: Mapped[str] = mapped_column(String(40), ForeignKey("sketch_assets.id", ondelete="CASCADE"), nullable=False)
    operations_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    width: Mapped[int] = mapped_column(Integer, default=0)
    height: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class DesignRender(Base):
    __tablename__ = "design_renders"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, index=True)
    project_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    sketch_id: Mapped[str | None] = mapped_column(String(40), ForeignKey("sketch_assets.id", ondelete="SET NULL"), nullable=True)
    room_type: Mapped[str] = mapped_column(String(80), nullable=False)
    style: Mapped[str] = mapped_column(String(80), nullable=False)
    color_palette: Mapped[str] = mapped_column(String(80), default="Warm Beige", nullable=False)
    custom_colors: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    materials_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    lighting: Mapped[str] = mapped_column(String(80), default="Natural Daylight", nullable=False)
    camera_view: Mapped[str] = mapped_column(String(80), default="Preserve Original Perspective", nullable=False)
    custom_prompt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    final_prompt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    analysis_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    sketch_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    width: Mapped[int] = mapped_column(Integer, default=1024)
    height: Mapped[int] = mapped_column(Integer, default=1024)
    provider: Mapped[str] = mapped_column(String(60), default="cloudflare", nullable=False)
    model_name: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    is_saved_to_gallery: Mapped[bool] = mapped_column(Boolean, default=False)
    version_number: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    project: Mapped["Project | None"] = relationship("Project", back_populates="renders")
    sketch: Mapped["SketchAsset | None"] = relationship("SketchAsset", back_populates="renders")


class GalleryItem(Base):
    __tablename__ = "gallery_items"

    id: Mapped[str] = mapped_column(String(48), primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    room_type: Mapped[str] = mapped_column(String(80), nullable=False)
    style: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    sketch_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    palette: Mapped[str] = mapped_column(String(120), default="Warm Beige", nullable=False)
    materials_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    is_curated: Mapped[bool] = mapped_column(Boolean, default=True)
    render_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class StudioSetting(Base):
    __tablename__ = "studio_settings"

    key: Mapped[str] = mapped_column(String(80), primary_key=True)
    value: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)
