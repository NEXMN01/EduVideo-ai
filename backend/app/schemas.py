from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class SceneCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    narration: str = ""
    visual_prompt: str = ""
    duration_seconds: int = Field(default=30, ge=5, le=600)


class SceneOut(SceneCreate):
    id: str
    project_id: str
    position: int
    model_config = ConfigDict(from_attributes=True)


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    topic: str = Field(default="", max_length=500)
    audience: str = Field(default="General", max_length=160)


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    topic: str | None = Field(default=None, max_length=500)
    audience: str | None = Field(default=None, max_length=160)
    status: str | None = Field(default=None, pattern="^(draft|storyboard|ready)$")


class ProjectOut(ProjectCreate):
    id: str
    status: str
    created_at: datetime
    updated_at: datetime
    scenes: list[SceneOut] = []
    model_config = ConfigDict(from_attributes=True)


class GenerateRequest(BaseModel):
    topic: str = Field(min_length=3, max_length=500)
    audience: str = Field(default="General", max_length=160)
    scene_count: int = Field(default=5, ge=3, le=10)


class ExportCreate(BaseModel):
    format: str = Field(default="mp4", pattern="^(mp4|webm)$")


class ExportOut(BaseModel):
    id: str
    project_id: str
    status: str
    format: str
    output_url: str | None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
