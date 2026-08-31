"""
会议管理路由
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

router = APIRouter(tags=["会议管理"])


# ========== Pydantic Models ==========

class MeetingCreate(BaseModel):
    name: str = Field(..., description="会议名称")
    date: str = Field(..., description="会议日期")
    time: str = Field(..., description="会议时间")
    location: Optional[str] = Field(None, description="会议地点")
    room: Optional[str] = Field(None, description="会议室")
    type: str = Field(..., description="会议类型: 常委会/办公会/评审会/专题会/培训会/其他")
    emblem: Optional[str] = Field(None, description="会徽图标")
    desk_card: Optional[str] = Field(None, description="桌牌信息")
    sign_in_enabled: Optional[int] = Field(0, description="是否启用签到 0关闭 1开启")
    file_export_enabled: Optional[int] = Field(0, description="是否启用文件导出 0关闭 1开启")
    preview_image: Optional[str] = Field(None, description="预览图URL")
    schedule: Optional[str] = Field(None, description="会议日程(JSON)")
    status: Optional[str] = Field(default="未开始", description="会议状态: 未开始/进行中/已结束")
    background_image: Optional[str] = Field(default=None, description="会议背景图片路径")


class MeetingUpdate(BaseModel):
    name: Optional[str] = Field(None, description="会议名称")
    date: Optional[str] = Field(None, description="会议日期")
    time: Optional[str] = Field(None, description="会议时间")
    location: Optional[str] = Field(None, description="会议地点")
    room: Optional[str] = Field(None, description="会议室")
    type: Optional[str] = Field(None, description="会议类型: 常委会/办公会/评审会/专题会/培训会/其他")
    status: Optional[str] = Field(None, description="会议状态: 未开始/进行中/已结束")
    emblem: Optional[str] = Field(None, description="会徽图标")
    desk_card: Optional[str] = Field(None, description="桌牌信息")
    sign_in_enabled: Optional[int] = Field(None, description="是否启用签到")
    file_export_enabled: Optional[int] = Field(None, description="是否启用文件导出")
    preview_image: Optional[str] = Field(None, description="预览图URL")
    schedule: Optional[str] = Field(None, description="会议日程(JSON)")


VALID_MEETING_TYPES = frozenset({"常委会", "办公会", "评审会", "专题会", "培训会", "其他"})
VALID_MEETING_STATUSES = frozenset({"未开始", "进行中", "已结束"})


def _meeting_row_to_dict(row) -> dict:
    """将数据库行对象转换为字典"""
    keys = [
        "id", "name", "date", "time", "location", "room", "type",
        "status", "emblem", "desk_card", "sign_in_enabled",
        "file_export_enabled", "preview_image", "schedule",
        "created_at", "updated_at", "signin_status",
    ]
    d = dict(zip(keys, row))
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    if d.get("updated_at") and isinstance(d["updated_at"], datetime):
        d["updated_at"] = d["updated_at"].isoformat()
    return d


# ========== Endpoints ==========

@router.get("/app/meetings", summary="获取会议列表")
def list_meetings(
    name: Optional[str] = Query(None, description="按会议名称模糊搜索"),
    type: Optional[str] = Query(None, description="按会议类型筛选"),
    status: Optional[str] = Query(None, description="按会议状态筛选"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    conditions = ["1=1"]
    params: dict = {}

    if name:
        conditions.append("name LIKE :name")
        params["name"] = f"%{name}%"
    if type:
        conditions.append("type = :type")
        params["type"] = type
    if status:
        conditions.append("status = :status")
        params["status"] = status

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, name, date, time, location, room, type, "
        "status, emblem, desk_card, sign_in_enabled, "
        "file_export_enabled, preview_image, schedule, "
        "created_at, updated_at, signin_status "
        "FROM meetings "
        f"WHERE {where} "
        "ORDER BY created_at DESC"
    )
    rows = db.execute(text(sql), params).fetchall()
    return {"code": 0, "data": [_meeting_row_to_dict(r) for r in rows]}


@router.post("/app/meetings", summary="创建会议")
def create_meeting(
    meeting: MeetingCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if meeting.type not in VALID_MEETING_TYPES:
        raise HTTPException(status_code=400, detail=f"无效的会议类型: {meeting.type}，可选值: {', '.join(sorted(VALID_MEETING_TYPES))}")

    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    # 创建时 signin_status 默认与 status 相同
    signin_status = meeting.status if meeting.status else "未开始"
    sql = (
        "INSERT INTO meetings (name, date, time, location, room, type, status, "
        "emblem, desk_card, sign_in_enabled, file_export_enabled, preview_image, schedule, "
        "created_at, updated_at, signin_status) "
        "VALUES (:name, :date, :time, :location, :room, :type, :status, "
        ":emblem, :desk_card, :sign_in_enabled, :file_export_enabled, :preview_image, :schedule, "
        ":created_at, :updated_at, :signin_status)"
    )
    params = {
        "name": meeting.name,
        "date": meeting.date,
        "time": meeting.time,
        "location": meeting.location,
        "room": meeting.room,
        "type": meeting.type,
        "status": meeting.status if meeting.status else "未开始",
        "emblem": meeting.emblem,
        "desk_card": meeting.desk_card,
        "sign_in_enabled": meeting.sign_in_enabled if meeting.sign_in_enabled is not None else 0,
        "file_export_enabled": meeting.file_export_enabled if meeting.file_export_enabled is not None else 0,
        "preview_image": meeting.preview_image,
        "schedule": meeting.schedule,
        "created_at": now,
        "updated_at": now,
        "signin_status": signin_status,
    }
    result = db.execute(text(sql), params)
    db.commit()
    meeting_id = result.lastrowid

    row = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at, signin_status "
            "FROM meetings WHERE id = :id"
        ),
        {"id": meeting_id},
    ).fetchone()
    return {"code": 0, "data": _meeting_row_to_dict(row)}


@router.get("/app/meetings/{meeting_id}", summary="获取会议详情")
def get_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
):
    row = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at, signin_status "
            "FROM meetings WHERE id = :id"
        ),
        {"id": meeting_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="会议不存在")
    return {"code": 0, "data": _meeting_row_to_dict(row)}


@router.put("/app/meetings/{meeting_id}", summary="更新会议")
def update_meeting(
    meeting_id: int,
    meeting: MeetingUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    # 检查会议是否存在
    existing = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"), {"id": meeting_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 校验类型
    if meeting.type is not None and meeting.type not in VALID_MEETING_TYPES:
        raise HTTPException(status_code=400, detail=f"无效的会议类型: {meeting.type}，可选值: {', '.join(sorted(VALID_MEETING_TYPES))}")

    # 校验状态
    if meeting.status is not None and meeting.status not in VALID_MEETING_STATUSES:
        raise HTTPException(status_code=400, detail=f"无效的会议状态: {meeting.status}，可选值: {', '.join(sorted(VALID_MEETING_STATUSES))}")

    # 构建动态 UPDATE 语句
    update_data = meeting.dict(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="没有需要更新的字段")

    set_clauses = []
    params: dict = {"id": meeting_id}
    for field, value in update_data.items():
        set_clauses.append(f"{field} = :{field}")
        params[field] = value

    # ========== 关键修改：同步更新 signin_status ==========
    # 如果会议状态更新为'进行中'，同步更新 signin_status
    if meeting.status == "进行中":
        set_clauses.append("signin_status = '进行中'")
    elif meeting.status == "已结束":
        set_clauses.append("signin_status = '已结束'")
    elif meeting.status == "未开始":
        set_clauses.append("signin_status = '未开始'")
    # 如果 status 没有变化，但其他字段变了，signin_status 保持不变

    set_clauses.append("updated_at = :updated_at")
    params["updated_at"] = datetime.now().isoformat(sep=" ", timespec="seconds")

    sql = f"UPDATE meetings SET {', '.join(set_clauses)} WHERE id = :id"
    db.execute(text(sql), params)
    db.commit()

    # 返回更新后的记录
    row = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at, signin_status "
            "FROM meetings WHERE id = :id"
        ),
        {"id": meeting_id},
    ).fetchone()
    return {"code": 0, "data": _meeting_row_to_dict(row)}


@router.delete("/app/meetings/{meeting_id}", summary="删除会议")
def delete_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    existing = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"), {"id": meeting_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="会议不存在")

    # CASCADE 会处理关联表的记录
    db.execute(text("DELETE FROM meetings WHERE id = :id"), {"id": meeting_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/app/meetings/{meeting_id}/copy", summary="复制会议")
def copy_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    row = db.execute(
        text(
            "SELECT name, date, time, location, room, type, "
            "emblem, desk_card, sign_in_enabled, file_export_enabled, "
            "preview_image, schedule FROM meetings WHERE id = :id"
        ),
        {"id": meeting_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="会议不存在")

    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    sql = (
        "INSERT INTO meetings (name, date, time, location, room, type, status, "
        "emblem, desk_card, sign_in_enabled, file_export_enabled, preview_image, schedule, "
        "created_at, updated_at, signin_status) "
        "VALUES (:name, :date, :time, :location, :room, :type, '未开始', "
        ":emblem, :desk_card, :sign_in_enabled, :file_export_enabled, :preview_image, :schedule, "
        ":created_at, :updated_at, '未开始')"
    )
    params = {
        "name": row[0],
        "date": row[1],
        "time": row[2],
        "location": row[3],
        "room": row[4],
        "type": row[5],
        "emblem": row[6],
        "desk_card": row[7],
        "sign_in_enabled": row[8],
        "file_export_enabled": row[9],
        "preview_image": row[10],
        "schedule": row[11],
        "created_at": now,
        "updated_at": now,
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    new_row = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at, signin_status "
            "FROM meetings WHERE id = :id"
        ),
        {"id": new_id},
    ).fetchone()
    return {"code": 0, "data": _meeting_row_to_dict(new_row)}


@router.post("/app/meetings/{meeting_id}/reset", summary="重置会议数据")
def reset_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    existing = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"), {"id": meeting_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 清除签到数据
    db.execute(text("DELETE FROM sign_records WHERE meeting_id = :id"), {"id": meeting_id})
    # 清除投票数据
    db.execute(text("DELETE FROM vote_results WHERE meeting_id = :id"), {"id": meeting_id})
    # 清除文件数据
    db.execute(text("DELETE FROM file_distributions WHERE meeting_id = :id"), {"id": meeting_id})
    db.execute(text("DELETE FROM file_annotations WHERE meeting_id = :id"), {"id": meeting_id})
    # 重置会议状态为未开始
    db.execute(
        text("UPDATE meetings SET status = '未开始', signin_status = '未开始', updated_at = :now WHERE id = :id"),
        {"id": meeting_id, "now": datetime.now().isoformat(sep=" ", timespec="seconds")},
    )
    db.commit()
    return {"code": 0, "message": "会议数据已重置"}