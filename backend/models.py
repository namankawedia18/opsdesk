from sqlalchemy import Column, Integer, String, Text
from database import Base

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="OPEN")
    priority = Column(String(30), nullable=False, default="MEDIUM")