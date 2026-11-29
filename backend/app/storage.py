from datetime import datetime, timedelta, timezone
from uuid import uuid4

import boto3
from botocore.config import Config
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings

router = APIRouter()


class UploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=180, pattern=r"^[\w. -]+$")
    content_type: str = Field(pattern=r"^(video|image|audio)/[a-zA-Z0-9.+-]+$")


@router.post("/storage/upload-url")
def create_upload_url(payload: UploadRequest):
    if not settings.s3_bucket:
        raise HTTPException(status_code=503, detail="Cloud storage is not configured")
    client = boto3.client(
        "s3",
        region_name=settings.s3_region,
        endpoint_url=settings.s3_endpoint_url or None,
        config=Config(signature_version="s3v4"),
    )
    key = f"uploads/{uuid4()}/{payload.filename}"
    try:
        url = client.generate_presigned_url(
            "put_object",
            Params={"Bucket": settings.s3_bucket, "Key": key, "ContentType": payload.content_type},
            ExpiresIn=900,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not create upload URL") from exc
    return {"upload_url": url, "object_key": key, "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}
