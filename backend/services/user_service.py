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


def list_users(
    db: Session,
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"] | None = None,
    is_active: bool | None = None
):
    query = db.query(UserModel)

    if role is not None:
        query = query.filter(UserModel.role == role)

    if is_active is not None:
        query = query.filter(UserModel.is_active == is_active)

    return query.order_by(
        UserModel.full_name.asc(),
        UserModel.id.asc()
    ).all()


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
    role: Literal["EMPLOYEE", "IT_AGENT", "ADMIN"],
    acting_admin_id: int | None = None
):
    if acting_admin_id is not None and user_id == acting_admin_id:
        raise HTTPException(
            status_code=400,
            detail="Administrators cannot change their own role"
        )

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


def _set_user_active_status(
    db: Session,
    user_id: int,
    is_active: bool,
    error_detail: str
):
    user = get_user_by_id(db, user_id)

    user.is_active = is_active

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=error_detail
        )

    return user


def deactivate_user(
    db: Session,
    user_id: int,
    acting_admin_id: int | None = None
):
    if acting_admin_id is not None and user_id == acting_admin_id:
        raise HTTPException(
            status_code=400,
            detail="Administrators cannot deactivate their own account"
        )

    return _set_user_active_status(
        db,
        user_id,
        False,
        "Failed to deactivate user"
    )


def activate_user(db: Session, user_id: int):
    return _set_user_active_status(
        db,
        user_id,
        True,
        "Failed to activate user"
    )


def get_or_create_firebase_user(db: Session, firebase_user: dict):
    firebase_uid = firebase_user["uid"]
    email = firebase_user.get("email")

    if not email:
        raise HTTPException(
            status_code=400,
            detail="Firebase account does not have an email address"
        )

    # Check whether the user already exists
    existing_user = get_user_by_firebase_uid(db, firebase_uid)

    if existing_user:
        if not existing_user.is_active:
            raise HTTPException(
                status_code=403,
                detail="Your account has been deactivated"
            )
        return existing_user

    # Get name from Firebase; fall back to email prefix
    full_name = firebase_user.get("name") or email.split("@")[0]

    new_user = UserModel(
        firebase_uid=firebase_uid,
        full_name=full_name,
        email=email,
        role="EMPLOYEE",
        is_active=True
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()

        # Handle a possible simultaneous profile creation
        existing_user = get_user_by_firebase_uid(db, firebase_uid)

        if existing_user:
            if not existing_user.is_active:
                raise HTTPException(
                    status_code=403,
                    detail="Your account has been deactivated"
                )
            return existing_user

        raise HTTPException(
            status_code=409,
            detail="Unable to create user profile"
        )

    return new_user
