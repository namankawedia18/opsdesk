
from typing import Literal

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import case, func, or_

from models import Incident as IncidentModel
from models import IncidentComment, User as UserModel

from schemas import (
    Incident,
    IncidentUpdate,
    IncidentStatusUpdate,
    IncidentAssignment,
    CommentCreate
)


# INCIDENT ACCESS CONTROL

IncidentAction = Literal[
    "view",
    "update",
    "comment",
    "status",
    "delete",
    "assign"
]


def get_incident_by_id(db: Session, incident_id: int):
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


def check_incident_permission(
    db: Session,
    incident_id: int,
    current_user: UserModel,
    action: IncidentAction
):
    incident = get_incident_by_id(db, incident_id)

    role = current_user.role

    # ADMIN: unrestricted access
    if role == "ADMIN":
        return incident

    # EMPLOYEE: access only to own incidents
    if role == "EMPLOYEE":
        if (
            action in ("view", "update", "comment")
            and incident.created_by == current_user.id
        ):
            return incident

    # IT AGENT
    elif role == "IT_AGENT":

        # Agents can view all incidents
        if action == "view":
            return incident

        # Agents can update, change status, and view/add comments only when assigned
        if (
            action in ("update", "status", "comment")
            and incident.assigned_to == current_user.id
        ):
            return incident

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to perform this action"
    )


# GET INCIDENT BY ID

def get_incident(
    db: Session,
    incident_id: int,
    current_user: UserModel
):
    return check_incident_permission(
        db,
        incident_id,
        current_user,
        "view"
    )


def _scope_incidents_query(query, current_user: UserModel):
    # Employees can only see their own incidents
    if current_user.role == "EMPLOYEE":
        return query.filter(
            IncidentModel.created_by == current_user.id
        )
    return query


def get_incident_stats(db: Session, current_user: UserModel):
    base_query = _scope_incidents_query(
        db.query(IncidentModel),
        current_user
    )

    row = base_query.with_entities(
        func.count(IncidentModel.id).label("total"),
        func.coalesce(
            func.sum(case((IncidentModel.status == "OPEN", 1), else_=0)),
            0
        ).label("open"),
        func.coalesce(
            func.sum(case((IncidentModel.status == "IN_PROGRESS", 1), else_=0)),
            0
        ).label("in_progress"),
        func.coalesce(
            func.sum(case((IncidentModel.status == "RESOLVED", 1), else_=0)),
            0
        ).label("resolved"),
        func.coalesce(
            func.sum(case((IncidentModel.priority == "CRITICAL", 1), else_=0)),
            0
        ).label("critical"),
    ).one()

    return {
        "total": int(row.total or 0),
        "open": int(row.open or 0),
        "in_progress": int(row.in_progress or 0),
        "resolved": int(row.resolved or 0),
        "critical": int(row.critical or 0),
    }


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
    search: str | None,
    current_user: UserModel
):
    query = _scope_incidents_query(
        db.query(IncidentModel),
        current_user
    )

    # SEARCH (escape SQL LIKE wildcards so % and _ match literally)
    if search and search.strip():
        escaped = (
            search.strip()
            .replace("!", "!!")
            .replace("%", "!%")
            .replace("_", "!_")
        )
        search_term = f"%{escaped}%"

        query = query.filter(
            or_(
                IncidentModel.title.ilike(search_term, escape="!"),
                IncidentModel.description.ilike(search_term, escape="!")
            )
        )

    # FILTER BY STATUS
    if status:
        query = query.filter(
            IncidentModel.status == status
        )

    # FILTER BY PRIORITY
    if priority:
        query = query.filter(
            IncidentModel.priority == priority
        )

    # COUNT BEFORE PAGINATION (direct COUNT(id) without subquery wrapper)
    total = int(
        query.with_entities(func.count(IncidentModel.id)).scalar() or 0
    )

    total_pages = (total + limit - 1) // limit
    offset = (page - 1) * limit

    # Skip item query when no matching rows exist for this page
    if total == 0 or offset >= total:
        return {
            "items": [],
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages
        }

    # SORT
    if sort_order == "asc":
        query = query.order_by(IncidentModel.id.asc())
    else:
        query = query.order_by(IncidentModel.id.desc())

    # PAGINATION
    incidents = (
        query
        .offset(offset)
        .limit(limit)
        .all()
    )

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
    incident: Incident,
    current_user: UserModel
):
    existing_incident = check_incident_permission(
        db, incident_id, current_user, "update"
    )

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
    incident: IncidentUpdate,
    current_user: UserModel
):
    existing_incident = check_incident_permission(
        db, incident_id, current_user, "update"
    )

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

def delete_incident(
    db: Session,
    incident_id: int,
    current_user: UserModel
):
    existing_incident = check_incident_permission(
        db, incident_id, current_user, "delete"
    )

    try:
        db.delete(existing_incident)
        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to delete incident"
        )

    return {
        "message": "Incident deleted successfully"
    }


# INCIDENT STATUS TRANSITIONS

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
    status_data: IncidentStatusUpdate,
    current_user: UserModel
):
    existing_incident = check_incident_permission(
        db, incident_id, current_user, "status"
    )

    current_status = existing_incident.status
    new_status = status_data.status

    allowed_statuses = STATUS_TRANSITIONS.get(current_status, [])

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change incident status "
                f"from {current_status} to {new_status}"
            )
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


# ASSIGN INCIDENT

def assign_incident(
    db: Session,
    incident_id: int,
    assignment: IncidentAssignment,
    current_user: UserModel
):
    incident = check_incident_permission(
        db, incident_id, current_user, "assign"
    )

    agent = db.query(UserModel).filter(
        UserModel.id == assignment.assigned_to
    ).first()

    if agent is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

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


# ADD COMMENT

def add_comment(
    db: Session,
    incident_id: int,
    current_user: UserModel,
    comment: CommentCreate
):
    incident = check_incident_permission(
        db, incident_id, current_user, "comment"
    )

    content = comment.content.strip()

    if not content:
        raise HTTPException(
            status_code=422,
            detail="Comment cannot be empty"
        )

    new_comment = IncidentComment(
        incident_id=incident.id,
        user_id=current_user.id,
        content=content
    )

    try:
        db.add(new_comment)
        db.commit()
        db.refresh(new_comment)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to add comment"
        )

    return new_comment


# GET COMMENTS

def get_comments(
    db: Session,
    incident_id: int,
    current_user: UserModel
):
    incident = check_incident_permission(
        db, incident_id, current_user, "comment"
    )

    return (
        db.query(IncidentComment)
        .options(joinedload(IncidentComment.user))
        .filter(
            IncidentComment.incident_id == incident.id
        )
        .order_by(
            IncidentComment.created_at.asc(),
            IncidentComment.id.asc()
        )
        .all()
    )
