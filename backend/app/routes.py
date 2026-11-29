from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ExportJob, Project, Scene
from app.schemas import ExportCreate, ExportOut, GenerateRequest, ProjectCreate, ProjectOut, ProjectUpdate, SceneCreate, SceneOut

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    return list(db.scalars(select(Project).order_by(Project.updated_at.desc())).all())


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(**payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/projects/{project_id}", response_model=ProjectOut)
def update_project(project_id: str, payload: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return project


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()


@router.post("/projects/{project_id}/scenes", response_model=SceneOut, status_code=status.HTTP_201_CREATED)
def create_scene(project_id: str, payload: SceneCreate, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    scene = Scene(project_id=project_id, position=len(project.scenes), **payload.model_dump())
    db.add(scene)
    project.status = "storyboard"
    db.commit()
    db.refresh(scene)
    return scene


@router.patch("/projects/{project_id}/scenes/{scene_id}", response_model=SceneOut)
def update_scene(project_id: str, scene_id: str, payload: SceneCreate, db: Session = Depends(get_db)):
    scene = db.get(Scene, scene_id)
    if not scene or scene.project_id != project_id:
        raise HTTPException(status_code=404, detail="Scene not found")
    for key, value in payload.model_dump().items():
        setattr(scene, key, value)
    db.commit()
    db.refresh(scene)
    return scene


@router.delete("/projects/{project_id}/scenes/{scene_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scene(project_id: str, scene_id: str, db: Session = Depends(get_db)):
    scene = db.get(Scene, scene_id)
    if not scene or scene.project_id != project_id:
        raise HTTPException(status_code=404, detail="Scene not found")
    db.delete(scene)
    db.commit()


def draft_storyboard(topic: str, audience: str, count: int) -> list[dict]:
    """Starter template generator. Replace with an AI provider and validate its output."""
    beats = ["Hook", "The big idea", "A closer look", "Try it yourself", "Key takeaways"]
    return [
        {
            "title": beats[index] if index < len(beats) else f"Explore {topic}",
            "narration": f"For {audience}: introduce {topic}. Explain one clear idea, give a concrete example, and connect it to what learners already know.",
            "visual_prompt": f"Educational illustration for {topic}: clear composition, approachable classroom style, no embedded text.",
            "duration_seconds": 35,
        }
        for index in range(count)
    ]


@router.post("/projects/{project_id}/generate", response_model=ProjectOut)
def generate_storyboard(project_id: str, payload: GenerateRequest, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project.topic = payload.topic
    project.audience = payload.audience
    project.status = "storyboard"
    project.scenes.clear()
    for position, scene_data in enumerate(draft_storyboard(payload.topic, payload.audience, payload.scene_count)):
        project.scenes.append(Scene(position=position, **scene_data))
    db.commit()
    db.refresh(project)
    return project


@router.post("/projects/{project_id}/exports", response_model=ExportOut, status_code=status.HTTP_202_ACCEPTED)
def create_export(project_id: str, payload: ExportCreate, db: Session = Depends(get_db)):
    if not db.get(Project, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    job = ExportJob(project_id=project_id, format=payload.format, status="queued")
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.get("/projects/{project_id}/exports", response_model=list[ExportOut])
def list_exports(project_id: str, db: Session = Depends(get_db)):
    if not db.get(Project, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return list(db.scalars(select(ExportJob).where(ExportJob.project_id == project_id).order_by(ExportJob.created_at.desc())).all())
