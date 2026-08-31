"""
服务人员功能路由 - 处理服务请求和便签消息
"""
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin, get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["服务人员"])


# ========== Pydantic Models ==========

class ServiceRequestCreate(BaseModel):
    type: str = Field(..., description="服务类型，如: 茶水/纸笔/技术支持/其他")
    content: str = Field(..., description="服务请求内容")
    meeting_id: int = Field(..., description="会议ID")


class ServiceRequestStatusUpdate(BaseModel):
    status: str = Field(..., description="请求状态: 待处理/处理中/已处理")


class NoteMessageCreate(BaseModel):
    content: str = Field(..., description="便签内容")
    meeting_id: int = Field(..., description="会议ID")


class NoteMessageResponse(BaseModel):
    id: int
    sender_id: int
    sender_name: str
    content: str
    meeting_id: int
    created_at: Optional[str] = None


# ========== Helper Functions ==========

def _service_row_to_dict(row) -> dict:
    """将service_requests行转换为字典"""
    keys = ["id", "type", "content", "requester_id", "requester_name",
            "meeting_id", "status", "created_at", "updated_at"]
    d = dict(zip(keys, row))
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    if d.get("updated_at") and isinstance(d["updated_at"], datetime):
        d["updated_at"] = d["updated_at"].isoformat()
    return d


def _note_row_to_dict(row) -> dict:
    """将note_messages行转换为字典"""
    keys = ["id", "sender_id", "sender_name", "content", "meeting_id", "created_at"]
    d = dict(zip(keys, row))
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    return d


# ========== Endpoints ==========

@router.get("/app/service/requests", summary="获取服务请求列表")
def list_service_requests(
    status: Optional[str] = Query(None, description="按状态筛选: 待处理/处理中/已处理"),
    meeting_id: Optional[int] = Query(None, description="按会议ID筛选"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取服务请求，支持按状态和会议筛选"""
    conditions = ["1=1"]
    params: dict = {}

    if status:
        conditions.append("status = :status")
        params["status"] = status
    if meeting_id is not None:
        conditions.append("meeting_id = :meeting_id")
        params["meeting_id"] = meeting_id

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, type, content, requester_id, requester_name, "
        "meeting_id, status, created_at, updated_at "
        "FROM service_requests "
        f"WHERE {where} "
        "ORDER BY "
        "  CASE status "
        "    WHEN '待处理' THEN 1 "
        "    WHEN '处理中' THEN 2 "
        "    WHEN '已处理' THEN 3 "
        "    ELSE 4 "
        "  END, "
        "  created_at DESC"
    )
    rows = db.execute(text(sql), params).fetchall()
    logger.info(f"查询服务请求: status={status}, meeting_id={meeting_id}, count={len(rows)}")
    return {"code": 0, "data": [_service_row_to_dict(r) for r in rows]}


@router.post("/app/service/requests", summary="创建服务请求")
def create_service_request(
    req: ServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """创建服务请求，请求人信息从当前登录用户获取"""
    # 验证会议存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": req.meeting_id}
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    sql = (
        "INSERT INTO service_requests "
        "(type, content, requester_id, requester_name, meeting_id, status, created_at, updated_at) "
        "VALUES (:type, :content, :requester_id, :requester_name, :meeting_id, '待处理', :created_at, :updated_at)"
    )
    params = {
        "type": req.type,
        "content": req.content,
        "requester_id": current_user["id"],
        "requester_name": current_user["name"],
        "meeting_id": req.meeting_id,
        "created_at": now,
        "updated_at": now,
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    row = db.execute(
        text(
            "SELECT id, type, content, requester_id, requester_name, "
            "meeting_id, status, created_at, updated_at "
            "FROM service_requests WHERE id = :id"
        ),
        {"id": new_id},
    ).fetchone()
    logger.info(f"创建服务请求: id={new_id}, type={req.type}, meeting_id={req.meeting_id}")
    return {"code": 0, "data": _service_row_to_dict(row)}


@router.put("/app/service/requests/{req_id}/status", summary="更新服务请求状态")
def update_service_request_status(
    req_id: int,
    status_req: ServiceRequestStatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """更新服务请求状态（标记为已处理）"""
    existing = db.execute(
        text("SELECT id FROM service_requests WHERE id = :id"),
        {"id": req_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="服务请求不存在")

    valid_statuses = {"待处理", "处理中", "已处理"}
    if status_req.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"无效的状态值: {status_req.status}，可选值: {', '.join(sorted(valid_statuses))}"
        )

    updated_at = datetime.now().isoformat(sep=" ", timespec="seconds")
    db.execute(
        text("UPDATE service_requests SET status = :status, updated_at = :updated_at WHERE id = :id"),
        {"status": status_req.status, "updated_at": updated_at, "id": req_id},
    )
    db.commit()

    row = db.execute(
        text(
            "SELECT id, type, content, requester_id, requester_name, "
            "meeting_id, status, created_at, updated_at "
            "FROM service_requests WHERE id = :id"
        ),
        {"id": req_id},
    ).fetchone()
    logger.info(f"更新服务请求状态: id={req_id}, status={status_req.status}")
    return {"code": 0, "data": _service_row_to_dict(row)}


@router.get("/app/service/notes", summary="获取便签消息列表")
def list_note_messages(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取指定会议的便签消息"""
    sql = (
        "SELECT id, sender_id, sender_name, content, meeting_id, created_at "
        "FROM note_messages "
        "WHERE meeting_id = :meeting_id "
        "ORDER BY created_at DESC"
    )
    rows = db.execute(text(sql), {"meeting_id": meeting_id}).fetchall()
    logger.info(f"查询便签消息: meeting_id={meeting_id}, count={len(rows)}")
    return {"code": 0, "data": [_note_row_to_dict(r) for r in rows]}


@router.post("/app/service/notes", summary="发送便签消息")
def send_note_message(
    note: NoteMessageCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """发送便签消息到主持平板，发送人信息从当前登录用户获取"""
    # 验证会议存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": note.meeting_id}
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    sql = (
        "INSERT INTO note_messages "
        "(sender_id, sender_name, content, meeting_id, created_at) "
        "VALUES (:sender_id, :sender_name, :content, :meeting_id, :created_at)"
    )
    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    params = {
        "sender_id": current_user["id"],
        "sender_name": current_user["name"],
        "content": note.content,
        "meeting_id": note.meeting_id,
        "created_at": now,
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    row = db.execute(
        text(
            "SELECT id, sender_id, sender_name, content, meeting_id, created_at "
            "FROM note_messages WHERE id = :id"
        ),
        {"id": new_id},
    ).fetchone()
    logger.info(f"发送便签消息: id={new_id}, meeting_id={note.meeting_id}")
    return {"code": 0, "data": _note_row_to_dict(row)}
