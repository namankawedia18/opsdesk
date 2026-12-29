from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas import UserCreate, UserResponse, UserRoleUpdate
from services.user_service import (
    get_user_by_id,
    get_user_by_email,
    create_user,
    update_user_role,
    deactivate_user
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/", response_model=UserResponse, status_code=201)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    return create_user(db, user_data)


@router.get("/{user_id}", response_model=UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(get_db)
):
    return get_user_by_id(db, user_id)


@router.get("/by-email/{email}", response_model=UserResponse)
def read_user_by_email(
    email: str,
    db: Session = Depends(get_db)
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
    db: Session = Depends(get_db)
):
    return update_user_role(db, user_id, role_data.role)


@router.patch("/{user_id}/deactivate", response_model=UserResponse)
def disable_user(
    user_id: int,
    db: Session = Depends(get_db)
):
    return deactivate_user(db, user_id)
