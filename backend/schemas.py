from pydantic import BaseModel, ConfigDict, Field, EmailStr, field_validator
from typing import Literal
from fastapi import Query
from datetime import datetime


def _validate_non_blank(value: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        raise ValueError("Field cannot be empty or whitespace")
    return trimmed


class Incident(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1, max_length=10000)
    priority: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] = "MEDIUM"

    @field_validator("title", "description")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        return _validate_non_blank(value)


class IncidentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, min_length=1, max_length=10000)
    priority: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] | None = None

    @field_validator("title", "description")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_non_blank(value)
    
class IncidentResponse(BaseModel):
    id: int
    title: str
    description: str
    status: str
    priority: str
    created_at: datetime
    updated_at: datetime
    created_by: int | None = None
    assigned_to: int | None = None

    model_config = ConfigDict(from_attributes=True)
    
class PaginatedIncidentsResponse(BaseModel):
    items: list[IncidentResponse]
    total: int
    page: int = Query(1, ge=1)
    limit: int = Query(10, ge=1, le=100)
    total_pages: int


class IncidentStatsResponse(BaseModel):
    total: int
    open: int
    in_progress: int
    resolved: int
    critical: int
    
class IncidentStatusUpdate(BaseModel):
    status: Literal["OPEN", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"]
    
class UserCreate(BaseModel):
    firebase_uid: str
    full_name: str
    email: EmailStr
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"] = "EMPLOYEE"

class UserRoleUpdate(BaseModel):
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"]
    
class UserResponse(BaseModel):
    id: int
    firebase_uid: str
    full_name: str
    email: EmailStr
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"]
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
    
class IncidentAssignment(BaseModel):
    assigned_to: int = Field(gt=0)
    
class CommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=5000)


class CommentResponse(BaseModel):
    id: int
    incident_id: int
    user_id: int
    author_name: str | None = None
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)