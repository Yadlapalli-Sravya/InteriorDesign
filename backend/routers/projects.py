"""Project management endpoints: create, rename, inspect versions, and delete."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Project
from backend.routers.render import serialize_render
from backend.routers.upload import _serialize_sketch
from backend.schemas import (
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectSummary,
    ProjectUpdateRequest,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _summarize_project(project: Project) -> ProjectSummary:
    renders = sorted(project.renders, key=lambda r: r.created_at, reverse=True)
    sketches = sorted(project.sketches, key=lambda s: s.created_at, reverse=True)
    cover = project.cover_image_url
    if not cover and renders:
        cover = renders[0].image_url
    elif not cover and sketches:
        cover = sketches[0].image_url
    return ProjectSummary(
        id=project.id,
        name=project.name,
        description=project.description,
        room_type=project.room_type,
        style=project.style,
        cover_image_url=cover,
        sketch_count=len(sketches),
        render_count=len(renders),
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectSummary])
def list_projects(db: Session = Depends(get_db)):
    """Return all saved interior design projects ordered by most recently updated."""
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    return [_summarize_project(proj) for proj in projects]


@router.post("", response_model=ProjectSummary, status_code=201)
def create_project(payload: ProjectCreateRequest, db: Session = Depends(get_db)):
    """Create a new interior design project."""
    project = Project(
        name=payload.name.strip(),
        description=payload.description.strip(),
        room_type=payload.room_type,
        style=payload.style,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _summarize_project(project)


@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project_detail(project_id: int, db: Session = Depends(get_db)):
    """Return a project with all uploaded sketches and generated render versions."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    summary = _summarize_project(project)
    sketches = sorted(project.sketches, key=lambda s: s.created_at, reverse=True)
    renders = sorted(project.renders, key=lambda r: r.version_number, reverse=True)

    return ProjectDetailResponse(
        **summary.model_dump(),
        sketches=[_serialize_sketch(s) for s in sketches],
        renders=[serialize_render(r) for r in renders],
    )


@router.patch("/{project_id}", response_model=ProjectSummary)
def update_project(project_id: int, payload: ProjectUpdateRequest, db: Session = Depends(get_db)):
    """Rename or update an existing project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if payload.name is not None:
        cleaned = payload.name.strip()
        if not cleaned:
            raise HTTPException(status_code=400, detail="Project name cannot be empty.")
        project.name = cleaned
    if payload.description is not None:
        project.description = payload.description.strip()
    if payload.room_type is not None:
        project.room_type = payload.room_type
    if payload.style is not None:
        project.style = payload.style

    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)
    return _summarize_project(project)


@router.delete("/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    """Delete a project and its linked sketch/render metadata."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    db.delete(project)
    db.commit()
    return {"deleted": True, "project_id": project_id}
