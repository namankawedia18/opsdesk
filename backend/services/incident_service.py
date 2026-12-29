from typing import Literal

from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from models import Incident as IncidentModel
from models import IncidentComment, User as UserModel
from schemas import Incident, IncidentUpdate, IncidentStatusUpdate, IncidentAssignment, CommentCreate


# GET INCIDENT BY ID
def get_incident(db: Session, incident_id: int):
    incident = (
        db.query(IncidentModel)
        .filter(IncidentModel.id == incident_id)
        .first()
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    return incident


# GET ALL INCIDENTS
def get_incidents(
    db: Session,
    status: Literal[
        "OPEN", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"
    ] | None,
    priority: Literal[
        "LOW", "MEDIUM", "HIGH", "CRITICAL"
    ] | None,
    sort_order: Literal["asc", "desc"],
    page: int,
    limit: int,
    search: str | None
):
    query = db.query(IncidentModel)

    # SEARCH
    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                IncidentModel.title.ilike(search_term),
                IncidentModel.description.ilike(search_term)
            )
        )

    # FILTER BY STATUS
    if status:
        query = query.filter(IncidentModel.status == status)

    # FILTER BY PRIORITY
    if priority:
        query = query.filter(IncidentModel.priority == priority)

    # COUNT BEFORE PAGINATION
    total = query.count()

    # SORT
    if sort_order == "asc":
        query = query.order_by(IncidentModel.id.asc())
    else:
        query = query.order_by(IncidentModel.id.desc())

    # PAGINATION
    offset = (page - 1) * limit

    incidents = (
        query
        .offset(offset)
        .limit(limit)
        .all()
    )

    total_pages = (total + limit - 1) // limit

    return {
        "items": incidents,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages
    }


# CREATE INCIDENT
def create_incident(
    db: Session,
    incident: Incident,
    created_by: int
):
    user = db.query(UserModel).filter(
        UserModel.id == created_by
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Inactive users cannot create incidents"
        )

    new_incident = IncidentModel(
        title=incident.title,
        description=incident.description,
        priority=incident.priority,
        created_by=created_by
    )

    try:
        db.add(new_incident)
        db.commit()
        db.refresh(new_incident)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to create incident"
        )

    return new_incident

# UPDATE INCIDENT - PUT
def update_incident(
    db: Session,
    incident_id: int,
    incident: Incident
):
    existing_incident = get_incident(db, incident_id)

    existing_incident.title = incident.title
    existing_incident.description = incident.description
    existing_incident.priority = incident.priority

    try:
        db.commit()
        db.refresh(existing_incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to update incident"
        )

    return existing_incident


# PARTIALLY UPDATE INCIDENT - PATCH
def patch_incident(
    db: Session,
    incident_id: int,
    incident: IncidentUpdate
):
    existing_incident = get_incident(db, incident_id)

    updated_data = incident.model_dump(exclude_unset=True)

    if not updated_data:
        raise HTTPException(
            status_code=400,
            detail="At least one field must be provided"
        )

    if any(value is None for value in updated_data.values()):
        raise HTTPException(
            status_code=422,
            detail="Fields cannot be null"
        )

    for key, value in updated_data.items():
        setattr(existing_incident, key, value)

    try:
        db.commit()
        db.refresh(existing_incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to update incident"
        )

    return existing_incident


# DELETE INCIDENT
def delete_incident(db: Session, incident_id: int):
    existing_incident = get_incident(db, incident_id)

    try:
        db.delete(existing_incident)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to update incident"
        )

    return {"message": "Incident deleted successfully"}

# Allowed incident status transitions
STATUS_TRANSITIONS = {
    "OPEN": ["IN_PROGRESS", "CLOSED"],
    "IN_PROGRESS": ["WAITING_FOR_USER", "RESOLVED"],
    "WAITING_FOR_USER": ["IN_PROGRESS", "RESOLVED"],
    "RESOLVED": ["CLOSED", "OPEN"],
    "CLOSED": ["OPEN"]
}


def update_incident_status(
    db: Session,
    incident_id: int,
    status_data: IncidentStatusUpdate
):
    existing_incident = get_incident(db, incident_id)

    current_status = existing_incident.status
    new_status = status_data.status

    # Validate status transition
    allowed_statuses = STATUS_TRANSITIONS[current_status]

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change incident status from {current_status} to {new_status}"
        )

    existing_incident.status = new_status

    try:
        db.commit()
        db.refresh(existing_incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to update incident status"
        )

    return existing_incident


def assign_incident(
    db: Session,
    incident_id: int,
    assignment: IncidentAssignment
):
    # Check whether the incident exists
    incident = get_incident(db, incident_id)

    # Find the assigned user
    agent = db.query(UserModel).filter(
        UserModel.id == assignment.assigned_to
    ).first()

    if agent is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Check whether the user is an active IT agent
    if not agent.is_active:
        raise HTTPException(
            status_code=403,
            detail="Cannot assign incidents to inactive users"
        )

    if agent.role != "IT_AGENT":
        raise HTTPException(
            status_code=400,
            detail="Incidents can only be assigned to IT agents"
        )

    incident.assigned_to = agent.id

    try:
        db.commit()
        db.refresh(incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to assign incident"
        )

    return incident


def add_comment(
    db: Session,
    incident_id: int,
    user_id: int,
    comment: CommentCreate
):
    incident = get_incident(db, incident_id)

    user = db.query(UserModel).filter(
        UserModel.id == user_id
    ).first()

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Inactive users cannot comment")

    new_comment = IncidentComment(
        incident_id=incident.id,
        user_id=user.id,
        content=comment.content.strip()
    )

    if not new_comment.content:
        raise HTTPException(status_code=422, detail="Comment cannot be empty")

    try:
        db.add(new_comment)
        db.commit()
        db.refresh(new_comment)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to add comment")

    return new_comment


def get_comments(
    db: Session,
    incident_id: int
):
    get_incident(db, incident_id)

    return (
        db.query(IncidentComment)
        .filter(IncidentComment.incident_id == incident_id)
        .order_by(IncidentComment.created_at.asc())
        .all()
    )
