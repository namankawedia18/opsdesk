from typing import Literal

from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from models import User as UserModel
from schemas import UserCreate


def get_user_by_id(db: Session, user_id: int):
    user = db.query(UserModel).filter(
        UserModel.id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


def get_user_by_email(db: Session, email: str):
    return db.query(UserModel).filter(
        UserModel.email == email
    ).first()


def get_user_by_firebase_uid(db: Session, firebase_uid: str):
    return db.query(UserModel).filter(
        UserModel.firebase_uid == firebase_uid
    ).first()


def create_user(db: Session, user_data: UserCreate):
    new_user = UserModel(**user_data.model_dump())

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A user with this email or Firebase UID already exists"
        )

    return new_user


def update_user_role(
    db: Session,
    user_id: int,
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"]
):
    user = get_user_by_id(db, user_id)

    user.role = role

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to update user role"
        )

    return user


def deactivate_user(db: Session, user_id: int):
    user = get_user_by_id(db, user_id)

    user.is_active = False

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to deactivate user"
        )

    return user
