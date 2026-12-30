from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from models import User
from database import get_db
from schemas import UserCreate, UserResponse, UserRoleUpdate
from security import get_current_firebase_user, require_admin
from services.user_service import (
    get_user_by_id,
    get_user_by_email,
    list_users,
    create_user,
    update_user_role,
    deactivate_user,
    activate_user,
    get_or_create_firebase_user
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/me", response_model=UserResponse)
def register_current_user(
    firebase_user: dict = Depends(get_current_firebase_user),
    db: Session = Depends(get_db)
):
    return get_or_create_firebase_user(db, firebase_user)


@router.get("/", response_model=list[UserResponse])
def read_users(
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"] | None = None,
    is_active: bool | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return list_users(db, role=role, is_active=is_active)



@router.get("/{user_id}", response_model=UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return get_user_by_id(db, user_id)


@router.get("/by-email/{email}", response_model=UserResponse)
def read_user_by_email(
    email: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    user = get_user_by_email(db, email)

    if user is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")

    return user


@router.patch("/{user_id}/role", response_model=UserResponse)
def change_user_role(
    user_id: int,
    role_data: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return update_user_role(
        db,
        user_id,
        role_data.role,
        acting_admin_id=admin.id
    )


@router.patch("/{user_id}/deactivate", response_model=UserResponse)
def disable_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return deactivate_user(db, user_id, acting_admin_id=admin.id)


@router.patch("/{user_id}/activate", response_model=UserResponse)
def enable_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return activate_user(db, user_id)
