
from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    Boolean, ForeignKey, CheckConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database import Base


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)

    status = Column(String(30), nullable=False, default="OPEN")
    priority = Column(String(30), nullable=False, default="MEDIUM")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # User who created the incident
    created_by = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    creator = relationship(
        "User",
        back_populates="incidents",
        foreign_keys=[created_by]
    )

    # IT agent assigned to the incident
    assigned_to = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    assignee = relationship(
        "User",
        foreign_keys=[assigned_to]
    )
    
    comments = relationship(
        "IncidentComment",
        back_populates="incident",
        cascade="all, delete-orphan"
    )

class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        CheckConstraint(
            "role IN ('EMPLOYEE', 'IT_AGENT', 'ADMIN')",
            name="check_user_role"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    firebase_uid = Column(String(128), unique=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)

    role = Column(String(20), nullable=False, default="EMPLOYEE")
    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    incidents = relationship(
        "Incident",
        back_populates="creator",
        foreign_keys="Incident.created_by"
    )
    
    comments = relationship("IncidentComment", back_populates="user")

class IncidentComment(Base):
    __tablename__ = "incident_comments"

    id = Column(Integer, primary_key=True, index=True)

    incident_id = Column(
        Integer,
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    content = Column(Text, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    incident = relationship("Incident", back_populates="comments")
    user = relationship(
        "User",
        back_populates="comments"
    )

    @property
    def author_name(self) -> str | None:
        return self.user.full_name if self.user else None
