"""
通信监控路由
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

router = APIRouter(tags=["通信监控"])


# ========== Pydantic Models ==========

class CommunicationLogCreate(BaseModel):
    category: str = Field(..., description="分类")
    description: str = Field(..., description="描述")
    meeting_id: Optional[int] = Field(None, description="会议ID")


# ========== Helper ==========

def _log_row_to_dict(row) -> dict:
    """将数据库行对象转换为字典"""
    keys = ["id", "time", "category", "description", "meeting_id"]
    d = dict(zip(keys, row))
    if d.get("time") and isinstance(d["time"], datetime):
        d["time"] = d["time"].isoformat()
    return d


# ========== Endpoints ==========

@router.get("/app/communication/logs", summary="获取通信日志列表")
def list_communication_logs(
    category: Optional[str] = Query(None, description="按分类筛选"),
    search: Optional[str] = Query(None, description="按描述模糊搜索"),
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(10, ge=1, le=100, description="每页数量"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    conditions = ["1=1"]
    params: dict = {}

    if category:
        conditions.append("category = :category")
        params["category"] = category
    if search:
        conditions.append("description LIKE :search")
        params["search"] = f"%{search}%"

    where = " AND ".join(conditions)

    # 查询总数
    count_sql = f"SELECT COUNT(*) FROM communication_logs WHERE {where}"
    total = db.execute(text(count_sql), params).scalar()

    # 分页查询
    offset = (page - 1) * page_size
    data_sql = (
        "SELECT id, time, category, description, meeting_id "
        "FROM communication_logs "
        f"WHERE {where} "
        "ORDER BY time DESC "
        "LIMIT :limit OFFSET :offset"
    )
    params["limit"] = page_size
    params["offset"] = offset
    rows = db.execute(text(data_sql), params).fetchall()

    return {
        "code": 0,
        "data": {
            "list": [_log_row_to_dict(r) for r in rows],
            "total": total,
            "page": page,
            "page_size": page_size,
        },
    }


@router.post("/app/communication/logs", summary="添加通信日志")
def create_communication_log(
    log: CommunicationLogCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    sql = (
        "INSERT INTO communication_logs (time, category, description, meeting_id) "
        "VALUES (:time, :category, :description, :meeting_id)"
    )
    params = {
        "time": now,
        "category": log.category,
        "description": log.description,
        "meeting_id": log.meeting_id,
    }
    result = db.execute(text(sql), params)
    db.commit()

    log_id = result.lastrowid
    row = db.execute(
        text("SELECT id, time, category, description, meeting_id FROM communication_logs WHERE id = :id"),
        {"id": log_id},
    ).fetchone()
    return {"code": 0, "data": _log_row_to_dict(row)}


@router.delete("/app/communication/logs", summary="清除所有日志")
def clear_communication_logs(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    db.execute(text("DELETE FROM communication_logs"))
    db.commit()
    return {"code": 0, "message": "所有日志已清除"}


@router.get("/app/communication/logs/export", summary="导出所有日志")
def export_communication_logs(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    rows = db.execute(
        text("SELECT id, time, category, description, meeting_id FROM communication_logs ORDER BY time DESC")
    ).fetchall()
    return {"code": 0, "data": [_log_row_to_dict(r) for r in rows]}


@router.get("/app/communication/terminal-stats", summary="获取终端统计信息")
def get_terminal_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    total = db.execute(text("SELECT COUNT(*) FROM terminal_devices")).scalar()
    online = db.execute(text("SELECT COUNT(*) FROM terminal_devices WHERE status = '在线' OR online_status = '在线'")).scalar()
    offline = (total or 0) - (online or 0)

    return {
        "code": 0,
        "data": {
            "total": total or 0,
            "online": online or 0,
            "offline": max(offline, 0),
        },
    }
