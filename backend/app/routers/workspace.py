import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.extra import ClientQuestion, Finding, RequirementItem
from app.models.models import Decision, Project, ProjectRequest, User
from app.security import hash_password, verify_password
from app.services import ai_extras

router = APIRouter(prefix="/projects", tags=["Workspace modules"])
account = APIRouter(prefix="/account", tags=["Account"])

CLASS = "^(confirmed|unclear|missing|conflicting)$"
QSTATUS = "^(pending|sent|answered|resolved)$"


def own(db, pid, user):
    p = db.query(Project).filter(Project.id == pid, Project.owner_id == user.id).first()
    if not p:
        raise HTTPException(404, "Project not found.")
    return p


def row(o):
    return {c.name: getattr(o, c.name) for c in o.__table__.columns}


def item(db, model, pid, rid, user):
    own(db, pid, user)
    o = db.query(model).filter(model.id == rid, model.project_id == pid).first()
    if not o:
        raise HTTPException(404, "Not found.")
    return o


def norm(s):
    return " ".join((s or "").lower().split())


def latest_text(db, pid):
    b = db.query(ProjectRequest).filter(ProjectRequest.project_id == pid).order_by(ProjectRequest.created_at.desc()).first()
    return b.original_text if b else ""


# ---------- requirements ----------
class ReqIn(BaseModel):
    text: str = Field(min_length=2)
    classification: str = Field(default="confirmed", pattern=CLASS)


class ReqPatch(BaseModel):
    text: Optional[str] = Field(default=None, min_length=2)
    classification: Optional[str] = Field(default=None, pattern=CLASS)
    reviewed: Optional[bool] = None


@router.get("/{pid}/requirements")
def list_reqs(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    return [row(r) for r in db.query(RequirementItem).filter(RequirementItem.project_id == pid).order_by(RequirementItem.id)]


@router.post("/{pid}/requirements", status_code=201)
def add_req(pid: int, data: ReqIn, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    r = RequirementItem(project_id=pid, text=data.text.strip(), classification=data.classification)
    db.add(r); db.commit(); db.refresh(r)
    return row(r)


@router.patch("/{pid}/requirements/{rid}")
def edit_req(pid: int, rid: int, data: ReqPatch, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    r = item(db, RequirementItem, pid, rid, u)
    changes = data.model_dump(exclude_unset=True)
    if "text" in changes and norm(changes["text"]) != norm(r.text):
        r.evidence, r.evidence_verified = "", False   # old quote no longer proves the new wording
    for k, v in changes.items():
        setattr(r, k, v.strip() if isinstance(v, str) else v)
    db.commit(); db.refresh(r)
    return row(r)


@router.delete("/{pid}/requirements/{rid}", status_code=204)
def del_req(pid: int, rid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    db.delete(item(db, RequirementItem, pid, rid, u)); db.commit()
    return Response(status_code=204)


@router.post("/{pid}/requirements/sync")
def sync(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    """Import requirements and questions from the saved briefs (no duplicates)."""
    own(db, pid, u)
    have = {(norm(r.text), r.classification) for r in db.query(RequirementItem).filter(RequirementItem.project_id == pid)}
    haveq = {norm(q.text) for q in db.query(ClientQuestion).filter(ClientQuestion.project_id == pid)}
    nr = nq = 0
    briefs = db.query(ProjectRequest).filter(ProjectRequest.project_id == pid).order_by(ProjectRequest.created_at).all()
    for b in briefs:
        for key, cls in (("confirmed_requirements", "confirmed"), ("unclear_requirements", "unclear"), ("missing_requirements", "missing")):
            for t in json.loads(getattr(b, key) or "[]"):
                if (norm(t), cls) not in have:
                    db.add(RequirementItem(project_id=pid, text=t, classification=cls)); have.add((norm(t), cls)); nr += 1
        for t in json.loads(b.client_questions or "[]"):
            if norm(t) not in haveq:
                db.add(ClientQuestion(project_id=pid, text=t)); haveq.add(norm(t)); nq += 1
    db.commit()
    return {"added_requirements": nr, "added_questions": nq}


@router.post("/{pid}/requirements/evidence")
def evidence(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    original = latest_text(db, pid)
    reqs = db.query(RequirementItem).filter(RequirementItem.project_id == pid, RequirementItem.classification.in_(["confirmed", "unclear", "conflicting"]), RequirementItem.evidence_verified == False).all()  # noqa: E712
    if not original or not reqs:
        raise HTTPException(400, "Save a brief and import requirements first.")
    try:
        found = ai_extras.find_evidence(original, [{"id": r.id, "text": r.text} for r in reqs])
    except Exception as error:
        print("EVIDENCE ERROR:", repr(error))
        raise HTTPException(502, "AI evidence search failed. Check the backend console.")
    by_id = {r.id: r for r in reqs}
    text_n, ok = norm(original), 0
    for f in found:
        r = by_id.get(f.get("id"))
        quote = (f.get("quote") or "").strip()
        if r and quote:
            r.evidence = quote
            r.evidence_verified = norm(quote) in text_n   # the quote must really exist in the client's words
            ok += r.evidence_verified
    db.commit()
    return {"checked": len(reqs), "verified": ok}


# ---------- client questions ----------
class QIn(BaseModel):
    text: str = Field(min_length=3)


class QPatch(BaseModel):
    text: Optional[str] = Field(default=None, min_length=3)
    status: Optional[str] = Field(default=None, pattern=QSTATUS)
    answer: Optional[str] = None


@router.get("/{pid}/questions")
def list_q(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    return [row(q) for q in db.query(ClientQuestion).filter(ClientQuestion.project_id == pid).order_by(ClientQuestion.id)]


@router.post("/{pid}/questions", status_code=201)
def add_q(pid: int, data: QIn, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    q = ClientQuestion(project_id=pid, text=data.text.strip())
    db.add(q); db.commit(); db.refresh(q)
    return row(q)


@router.patch("/{pid}/questions/{qid}")
def edit_q(pid: int, qid: int, data: QPatch, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    q = item(db, ClientQuestion, pid, qid, u)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(q, k, v)
    if q.answer and q.answer.strip() and q.status in ("pending", "sent") and data.status is None:
        q.status = "answered"
    db.commit(); db.refresh(q)
    return row(q)


@router.delete("/{pid}/questions/{qid}", status_code=204)
def del_q(pid: int, qid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    db.delete(item(db, ClientQuestion, pid, qid, u)); db.commit()
    return Response(status_code=204)


# ---------- conflicts & dependencies ----------
class FPatch(BaseModel):
    status: str = Field(pattern="^(open|resolved)$")


@router.get("/{pid}/findings")
def list_f(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    return [row(f) for f in db.query(Finding).filter(Finding.project_id == pid).order_by(Finding.id)]


@router.post("/{pid}/findings/detect")
def detect(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    reqs = [r.text for r in db.query(RequirementItem).filter(RequirementItem.project_id == pid, RequirementItem.classification != "missing")]
    if len(reqs) < 2:
        raise HTTPException(400, "Import at least 2 requirements first.")
    try:
        res = ai_extras.find_findings(latest_text(db, pid), reqs)
    except Exception as error:
        print("FINDINGS ERROR:", repr(error))
        raise HTTPException(502, "Conflict analysis failed. Check the backend console.")
    db.query(Finding).filter(Finding.project_id == pid, Finding.status == "open").delete()
    for c in res.get("conflicts", []):
        db.add(Finding(project_id=pid, kind="conflict", title=c["title"], detail=c["detail"], a=c["statement_a"], b=c["statement_b"]))
    for d in res.get("dependencies", []):
        db.add(Finding(project_id=pid, kind="dependency", title="Dependency", detail=d["reason"], a=d["item"], b=d["depends_on"]))
    db.commit()
    return {"conflicts": len(res.get("conflicts", [])), "dependencies": len(res.get("dependencies", []))}


@router.patch("/{pid}/findings/{fid}")
def edit_f(pid: int, fid: int, data: FPatch, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    f = item(db, Finding, pid, fid, u)
    f.status = data.status
    db.commit(); db.refresh(f)
    return row(f)


@router.delete("/{pid}/findings/{fid}", status_code=204)
def del_f(pid: int, fid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    db.delete(item(db, Finding, pid, fid, u)); db.commit()
    return Response(status_code=204)


# ---------- readiness checklist (computed from real data) ----------
@router.get("/{pid}/checklist")
def checklist(pid: int, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    own(db, pid, u)
    reqs = db.query(RequirementItem).filter(RequirementItem.project_id == pid).all()
    qs = db.query(ClientQuestion).filter(ClientQuestion.project_id == pid).all()
    fs = db.query(Finding).filter(Finding.project_id == pid, Finding.kind == "conflict").all()
    n_dec = db.query(Decision).filter(Decision.project_id == pid).count()
    n_brief = db.query(ProjectRequest).filter(ProjectRequest.project_id == pid).count()
    conf = [r for r in reqs if r.classification == "confirmed"]
    unclear = [r for r in reqs if r.classification in ("unclear", "conflicting")]
    miss = [r for r in reqs if r.classification == "missing"]
    items = [
        ("A brief has been saved", n_brief > 0, f"{n_brief} saved"),
        ("Core features are specified", len(conf) > 0, f"{len(conf)} confirmed requirements"),
        ("All requirements reviewed by you", bool(reqs) and all(r.reviewed for r in reqs), f"{sum(r.reviewed for r in reqs)} of {len(reqs)} reviewed"),
        ("Confirmed requirements have verified evidence", bool(conf) and all(r.evidence_verified for r in conf), f"{sum(r.evidence_verified for r in conf)} of {len(conf)} verified"),
        ("Unclear items resolved or reviewed", bool(reqs) and all(r.reviewed for r in unclear), f"{sum(not r.reviewed for r in unclear)} still open"),
        ("Missing information addressed", bool(reqs) and all(r.reviewed for r in miss), f"{sum(not r.reviewed for r in miss)} still open"),
        ("Client questions resolved", bool(qs) and all(q.status in ("answered", "resolved") for q in qs), f"{sum(q.status in ('answered', 'resolved') for q in qs)} of {len(qs)} answered"),
        ("Conflicts reviewed", bool(fs) is False or all(f.status == "resolved" for f in fs), f"{sum(f.status == 'open' for f in fs)} open conflicts"),
        ("At least one decision recorded", n_dec > 0, f"{n_dec} decisions"),
    ]
    out = [{"label": l, "done": bool(d), "detail": t} for l, d, t in items]
    return {"items": out, "percent": round(100 * sum(i["done"] for i in out) / len(out))}


# ---------- account ----------
class NameIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class PasswordIn(BaseModel):
    current: str
    new: str = Field(min_length=8)


@account.get("/me")
def me(u: User = Depends(get_current_user)):
    return {"name": u.name, "email": u.email, "created_at": u.created_at}


@account.put("/me")
def rename(data: NameIn, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    u.name = data.name.strip()
    db.commit()
    return {"name": u.name, "email": u.email}


@account.post("/password")
def password(data: PasswordIn, db: Session = Depends(get_db), u: User = Depends(get_current_user)):
    if not verify_password(data.current, u.hashed_password):
        raise HTTPException(400, "Current password is incorrect.")
    u.hashed_password = hash_password(data.new)
    db.commit()
    return {"message": "Password changed."}
