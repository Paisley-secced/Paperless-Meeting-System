"""
人员管理路由
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

logger = logging.getLogger(__name__)

router = APIRouter(tags=["人员管理"])


# ---- Request/Response Models ----

class PersonAddRequest(BaseModel):
    account: str = Field(..., description="账号")
    name: str = Field(..., description="姓名")
    role: str = Field(default="出席人员", description="角色")
    group: Optional[str] = Field(default=None, description="分组")
    desk_card: Optional[str] = Field(default=None, description="桌牌")
    position: Optional[str] = Field(default=None, description="职务")
    unit: Optional[str] = Field(default=None, description="单位")
    person_id: Optional[int] = Field(default=None, description="关联人员账号ID")


class PersonUpdateRequest(BaseModel):
    account: Optional[str] = Field(default=None, description="账号")
    name: Optional[str] = Field(default=None, description="姓名")
    role: Optional[str] = Field(default=None, description="角色")
    group: Optional[str] = Field(default=None, description="分组")
    desk_card: Optional[str] = Field(default=None, description="桌牌")
    position: Optional[str] = Field(default=None, description="职务")
    unit: Optional[str] = Field(default=None, description="单位")
    status: Optional[str] = Field(default=None, description="状态")


class PersonBatchAddRequest(BaseModel):
    persons: list[PersonAddRequest] = Field(..., description="人员列表")


class PersonBatchDeleteRequest(BaseModel):
    ids: list[int] = Field(..., description="人员ID列表")


class PersonResponse(BaseModel):
    id: int
    meeting_id: int
    person_id: Optional[int] = None
    account: str
    name: str
    role: str
    group: Optional[str] = None
    status: str
    desk_card: Optional[str] = None
    position: Optional[str] = None
    unit: Optional[str] = None
    can_initiate_sync: bool = False


# ---- Helper ----

def row_to_dict(row) -> dict:
    """将数据库行转换为字典"""
    return {
        "id": row[0],
        "meeting_id": row[1],
        "person_id": row[2],
        "account": row[3],
        "name": row[4],
        "role": row[5],
        "group": row[6],
        "status": row[7],
        "desk_card": row[8],
        "position": row[9],
        "unit": row[10],
        "can_initiate_sync": bool(row[11]) if row[11] is not None else False,
    }


# ---- Endpoints ----

@router.get("/app/meetings/{meeting_id}/persons")
def list_persons(
    meeting_id: int,
    search: Optional[str] = Query(default=None, description="按账号或桌牌搜索"),
    role: Optional[str] = Query(default=None, description="角色筛选"),
    group: Optional[str] = Query(default=None, description="分组筛选"),
    status: Optional[str] = Query(default=None, description="状态筛选"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取会议人员列表"""
    # 校验会议是否存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    sql = "SELECT id, meeting_id, person_id, account, name, role, `group`, status, desk_card, position, unit, can_initiate_sync FROM meeting_persons WHERE meeting_id = :meeting_id"
    params = {"meeting_id": meeting_id}

    if search:
        sql += " AND (account LIKE :search OR desk_card LIKE :search2)"
        params["search"] = f"%{search}%"
        params["search2"] = f"%{search}%"
    if role:
        sql += " AND role = :role"
        params["role"] = role
    if group:
        sql += " AND `group` = :group"
        params["group"] = group
    if status:
        sql += " AND status = :status"
        params["status"] = status

    sql += " ORDER BY id ASC"

    result = db.execute(text(sql), params).fetchall()
    persons = [row_to_dict(r) for r in result]

    logger.info(f"查询会议 {meeting_id} 人员列表，共 {len(persons)} 条记录")
    return {"code": 0, "data": persons, "message": "查询成功"}


@router.post("/app/meetings/{meeting_id}/persons")
def add_person(
    meeting_id: int,
    req: PersonAddRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """添加人员到会议"""
    # 校验会议是否存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 检查账号是否已在会议中
    existing = db.execute(
        text("SELECT id FROM meeting_persons WHERE meeting_id = :meeting_id AND account = :account"),
        {"meeting_id": meeting_id, "account": req.account},
    ).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail=f"账号 {req.account} 已在该会议中")

    db.execute(
        text(
            "INSERT INTO meeting_persons (meeting_id, account, name, role, `group`, desk_card, position, unit, status, person_id) "
            "VALUES (:meeting_id, :account, :name, :role, :group, :desk_card, :position, :unit, '出席', :person_id)"
        ),
        {
            "meeting_id": meeting_id,
            "account": req.account,
            "name": req.name,
            "role": req.role,
            "group": req.group,
            "desk_card": req.desk_card,
            "position": req.position,
            "unit": req.unit,
            "person_id": req.person_id,
        },
    )
    db.commit()

    logger.info(f"添加人员 {req.account} 到会议 {meeting_id}")
    return {"code": 0, "message": "添加成功"}


@router.post("/app/meetings/{meeting_id}/persons/batch")
def batch_add_persons(
    meeting_id: int,
    req: PersonBatchAddRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """批量添加人员"""
    # 校验会议是否存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    added = 0
    skipped = 0
    for p in req.persons:
        existing = db.execute(
            text("SELECT id FROM meeting_persons WHERE meeting_id = :meeting_id AND account = :account"),
            {"meeting_id": meeting_id, "account": p.account},
        ).fetchone()
        if existing:
            skipped += 1
            continue
        db.execute(
            text(
                "INSERT INTO meeting_persons (meeting_id, account, name, role, `group`, desk_card, position, unit, status, person_id) "
                "VALUES (:meeting_id, :account, :name, :role, :group, :desk_card, :position, :unit, '出席', :person_id)"
            ),
            {
                "meeting_id": meeting_id,
                "account": p.account,
                "name": p.name,
                "role": p.role,
                "group": p.group,
                "desk_card": p.desk_card,
                "position": p.position,
                "unit": p.unit,
                "person_id": p.person_id,
            },
        )
        added += 1

    db.commit()

    logger.info(f"批量添加人员到会议 {meeting_id}，成功 {added} 条，跳过 {skipped} 条")
    return {"code": 0, "data": {"added": added, "skipped": skipped}, "message": f"批量添加完成，成功 {added} 条，跳过 {skipped} 条"}


@router.put("/app/meetings/{meeting_id}/persons/{person_id}")
def update_person(
    meeting_id: int,
    person_id: int,
    req: PersonUpdateRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """更新人员信息"""
    person = db.execute(
        text("SELECT id FROM meeting_persons WHERE id = :id AND meeting_id = :meeting_id"),
        {"id": person_id, "meeting_id": meeting_id},
    ).fetchone()
    if not person:
        raise HTTPException(status_code=404, detail="人员不存在")

    updates = []
    params = {"person_id": person_id}
    field_map = {
        "account": "account",
        "name": "name",
        "role": "role",
        "group": "group",
        "desk_card": "desk_card",
        "position": "position",
        "unit": "unit",
        "status": "status",
    }
    for req_field, db_field in field_map.items():
        val = getattr(req, req_field)
        if val is not None:
            if db_field == "group":
                updates.append("`group` = :group")
                params["group"] = val
            else:
                updates.append(f"{db_field} = :{db_field}")
                params[db_field] = val

    if not updates:
        raise HTTPException(status_code=400, detail="没有需要更新的字段")

    sql = f"UPDATE meeting_persons SET {', '.join(updates)} WHERE id = :person_id AND meeting_id = :meeting_id"
    params["meeting_id"] = meeting_id
    db.execute(text(sql), params)
    db.commit()

    logger.info(f"更新人员 {person_id} 信息")
    return {"code": 0, "message": "更新成功"}


@router.delete("/app/meetings/{meeting_id}/persons/{person_id}")
def delete_person(
    meeting_id: int,
    person_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """删除单个人员"""
    person = db.execute(
        text("SELECT id FROM meeting_persons WHERE id = :id AND meeting_id = :meeting_id"),
        {"id": person_id, "meeting_id": meeting_id},
    ).fetchone()
    if not person:
        raise HTTPException(status_code=404, detail="人员不存在")

    db.execute(
        text("DELETE FROM meeting_persons WHERE id = :id AND meeting_id = :meeting_id"),
        {"id": person_id, "meeting_id": meeting_id},
    )
    db.commit()

    logger.info(f"删除人员 {person_id} 从会议 {meeting_id}")
    return {"code": 0, "message": "删除成功"}


@router.post("/app/meetings/{meeting_id}/persons/batch-delete")
def batch_delete_persons(
    meeting_id: int,
    req: PersonBatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """批量删除人员"""
    if not req.ids:
        raise HTTPException(status_code=400, detail="请提供要删除的人员ID列表")

    placeholders = ",".join([f":id_{i}" for i in range(len(req.ids))])
    params = {f"id_{i}": pid for i, pid in enumerate(req.ids)}
    params["meeting_id"] = meeting_id

    db.execute(
        text(
            f"DELETE FROM meeting_persons WHERE id IN ({placeholders}) AND meeting_id = :meeting_id"
        ),
        params,
    )
    db.commit()

    logger.info(f"批量删除人员从会议 {meeting_id}，IDs: {req.ids}")
    return {"code": 0, "message": "批量删除成功"}


@router.put("/app/meetings/{meeting_id}/persons/{person_id}/status")
def toggle_person_status(
    meeting_id: int,
    person_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """切换人员状态（出席/请假）"""
    person = db.execute(
        text("SELECT id, status FROM meeting_persons WHERE id = :id AND meeting_id = :meeting_id"),
        {"id": person_id, "meeting_id": meeting_id},
    ).fetchone()
    if not person:
        raise HTTPException(status_code=404, detail="人员不存在")

    current_status = person[1]
    new_status = "请假" if current_status == "出席" else "出席"

    db.execute(
        text("UPDATE meeting_persons SET status = :status WHERE id = :id"),
        {"status": new_status, "id": person_id},
    )
    db.commit()

    logger.info(f"切换人员 {person_id} 状态: {current_status} -> {new_status}")
    return {"code": 0, "data": {"status": new_status}, "message": f"状态已切换为{new_status}"}


@router.get("/app/meetings/{meeting_id}/persons/export")
def export_persons(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """导出人员列表（返回 CSV 结构 JSON）"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    result = db.execute(
        text(
            "SELECT account, name, role, `group`, desk_card, position, unit, status "
            "FROM meeting_persons WHERE meeting_id = :meeting_id ORDER BY id ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    headers = ["账号", "姓名", "角色", "分组", "桌牌", "职务", "单位", "状态"]
    rows = []
    for r in result:
        rows.append(list(r))

    logger.info(f"导出会议 {meeting_id} 人员列表，共 {len(rows)} 条")
    return {
        "code": 0,
        "data": {
            "headers": headers,
            "rows": rows,
            "meeting_name": meeting[1],
        },
        "message": "导出成功",
    }