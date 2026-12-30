
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models import User
from security import get_current_user

from schemas import (
    Incident,
    IncidentUpdate,
    IncidentResponse,
    PaginatedIncidentsResponse,
    IncidentStatsResponse,
    IncidentAssignment,
    IncidentStatusUpdate,
    CommentCreate,
    CommentResponse
)

from services.incident_service import (
    get_incident,
    get_incidents,
    get_incident_stats,
    create_incident,
    update_incident,
    patch_incident,
    delete_incident,
    update_incident_status,
    assign_incident,
    get_comments,
    add_comment
)


router = APIRouter(
    prefix="/incidents",
    tags=["Incidents"]
)


# CREATE INCIDENT

@router.post(
    "/",
    response_model=IncidentResponse,
    status_code=201
)
def report_incident(
    incident: Incident,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return create_incident(
        db,
        incident,
        current_user.id
    )


# GET ALL INCIDENTS

@router.get(
    "/",
    response_model=PaginatedIncidentsResponse
)
def list_incidents(
    status: Literal[
        "OPEN", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"
    ] | None = None,

    priority: Literal[
        "LOW", "MEDIUM", "HIGH", "CRITICAL"
    ] | None = None,

    sort_order: Literal["asc", "desc"] = "asc",

    page: int = Query(1, ge=1),

    limit: int = Query(10, ge=1, le=100),

    search: str | None = Query(
        default=None,
        min_length=1,
        max_length=100
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)
):
    return get_incidents(
        db=db,
        status=status,
        priority=priority,
        sort_order=sort_order,
        page=page,
        limit=limit,
        search=search,
        current_user=current_user
    )


# GET INCIDENT STATISTICS

@router.get(
    "/stats",
    response_model=IncidentStatsResponse
)
def read_incident_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_incident_stats(
        db=db,
        current_user=current_user
    )


# GET INCIDENT BY ID

@router.get(
    "/{incident_id}",
    response_model=IncidentResponse
)
def get_incident_by_id(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_incident(
        db,
        incident_id,
        current_user
    )


# UPDATE INCIDENT - PUT

@router.put(
    "/{incident_id}",
    response_model=IncidentResponse
)
def update_incident_by_id(
    incident_id: int,
    incident: Incident,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return update_incident(
        db,
        incident_id,
        incident,
        current_user
    )


# PARTIALLY UPDATE INCIDENT - PATCH

@router.patch(
    "/{incident_id}",
    response_model=IncidentResponse
)
def patch_incident_by_id(
    incident_id: int,
    incident: IncidentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return patch_incident(
        db,
        incident_id,
        incident,
        current_user
    )


# DELETE INCIDENT

@router.delete("/{incident_id}")
def delete_incident_by_id(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return delete_incident(
        db,
        incident_id,
        current_user
    )


# CHANGE INCIDENT STATUS

@router.patch(
    "/{incident_id}/status",
    response_model=IncidentResponse
)
def change_incident_status(
    incident_id: int,
    status_data: IncidentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return update_incident_status(
        db,
        incident_id,
        status_data,
        current_user
    )


# ASSIGN INCIDENT

@router.patch(
    "/{incident_id}/assign",
    response_model=IncidentResponse
)
def assign_incident_to_agent(
    incident_id: int,
    assignment: IncidentAssignment,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return assign_incident(
        db,
        incident_id,
        assignment,
        current_user
    )


# CREATE INCIDENT COMMENT

@router.post(
    "/{incident_id}/comments",
    response_model=CommentResponse,
    status_code=201
)
def create_incident_comment(
    incident_id: int,
    comment: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return add_comment(
        db,
        incident_id,
        current_user,
        comment
    )


# GET INCIDENT COMMENTS

@router.get(
    "/{incident_id}/comments",
    response_model=list[CommentResponse]
)
def read_incident_comments(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_comments(
        db,
        incident_id,
        current_user
    )
