from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import backref, relationship

from app.database import Base


def now():
    return datetime.now(timezone.utc)


def owned_by(name):
    return relationship("Project", backref=backref(name, cascade="all, delete-orphan"))


class RequirementItem(Base):
    __tablename__ = "requirement_items"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    classification = Column(String(20), default="confirmed")
    evidence = Column(Text, default="")
    evidence_verified = Column(Boolean, default=False)
    reviewed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=now)
    project = owned_by("req_items")


class ClientQuestion(Base):
    __tablename__ = "client_questions"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    status = Column(String(20), default="pending")
    answer = Column(Text, default="")
    created_at = Column(DateTime, default=now)
    project = owned_by("client_qs")


class Finding(Base):
    """kind = 'conflict' (a, b = the two statements) or 'dependency' (a needs b)."""
    __tablename__ = "findings"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    kind = Column(String(20), nullable=False)
    title = Column(String(250), default="")
    detail = Column(Text, default="")
    a = Column(Text, default="")
    b = Column(Text, default="")
    status = Column(String(20), default="open")
    created_at = Column(DateTime, default=now)
    project = owned_by("findings")
