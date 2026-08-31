"""
投影大屏路由 - 提供大屏投影所需的内容展示接口
"""
import json
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin, get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["投影大屏"])


# ========== Helper Functions ==========

def _meeting_row_to_dict(row) -> dict:
    """将meetings行转换为字典"""
    keys = [
        "id", "name", "date", "time", "location", "room", "type",
        "status", "emblem", "desk_card", "sign_in_enabled",
        "file_export_enabled", "preview_image", "schedule",
        "created_at", "updated_at",
    ]
    d = dict(zip(keys, row))
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    if d.get("updated_at") and isinstance(d["updated_at"], datetime):
        d["updated_at"] = d["updated_at"].isoformat()
    return d


def _agenda_row_to_dict(row) -> dict:
    """将agenda_items行转换为字典"""
    keys = ["id", "meeting_id", "type", "title", "order", "status", "config", "created_at", "updated_at"]
    d = dict(zip(keys, row))
    if d.get("config") and isinstance(d["config"], str):
        try:
            d["config"] = json.loads(d["config"])
        except (json.JSONDecodeError, TypeError):
            pass
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    if d.get("updated_at") and isinstance(d["updated_at"], datetime):
        d["updated_at"] = d["updated_at"].isoformat()
    return d


def _vote_row_to_dict(row) -> dict:
    """将vote_results行转换为字典"""
    keys = [
        "id", "meeting_id", "agenda_id", "title", "type",
        "should_count", "actual_count", "agree_count",
        "disagree_count", "abstain_count", "details", "status",
        "created_at", "updated_at",
    ]
    d = dict(zip(keys, row))
    if d.get("details") and isinstance(d["details"], str):
        try:
            d["details"] = json.loads(d["details"])
        except (json.JSONDecodeError, TypeError):
            pass
    if d.get("created_at") and isinstance(d["created_at"], datetime):
        d["created_at"] = d["created_at"].isoformat()
    if d.get("updated_at") and isinstance(d["updated_at"], datetime):
        d["updated_at"] = d["updated_at"].isoformat()
    return d


# ========== Endpoints ==========

@router.get("/app/projector/meetings", summary="获取投影大屏会议列表")
def list_projector_meetings(
    status: Optional[str] = Query(None, description="按状态筛选: 未开始/进行中/已结束"),
    db: Session = Depends(get_db),
):
    """列出会议供投影大屏选择"""
    conditions = ["1=1"]
    params: dict = {}

    if status:
        conditions.append("status = :status")
        params["status"] = status

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, name, date, time, location, room, type, "
        "status, emblem, desk_card, sign_in_enabled, "
        "file_export_enabled, preview_image, schedule, "
        "created_at, updated_at "
        "FROM meetings "
        f"WHERE {where} "
        "ORDER BY "
        "  CASE status "
        "    WHEN '进行中' THEN 1 "
        "    WHEN '未开始' THEN 2 "
        "    WHEN '已结束' THEN 3 "
        "    ELSE 4 "
        "  END, "
        "  date DESC, time ASC"
    )
    rows = db.execute(text(sql), params).fetchall()
    logger.info(f"投影大屏查询会议列表: status={status}, count={len(rows)}")
    return {"code": 0, "data": [_meeting_row_to_dict(r) for r in rows]}


@router.get("/app/projector/meetings/{meeting_id}/display", summary="获取投影展示内容")
def get_display_content(
    meeting_id: int,
    db: Session = Depends(get_db),
):
    """获取投影展示内容：欢迎页信息、签到统计、议程列表（含状态）、投票结果、当前投影模式"""
    # 获取会议信息
    meeting = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at "
            "FROM meetings WHERE id = :id"
        ),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 获取签到统计
    total_persons = db.execute(
        text("SELECT COUNT(*) FROM meeting_persons WHERE meeting_id = :meeting_id"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    signed_persons = db.execute(
        text("SELECT COUNT(*) FROM sign_records WHERE meeting_id = :meeting_id"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    signin_stats = {
        "total": total_persons,
        "signed": signed_persons,
        "unsigned": total_persons - signed_persons,
    }

    # 获取议程列表
    agenda_rows = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config, created_at, updated_at "
            "FROM agenda_items "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY `order` ASC, id ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    # 获取投票结果
    vote_rows = db.execute(
        text(
            "SELECT id, meeting_id, agenda_id, title, type, "
            "should_count, actual_count, agree_count, "
            "disagree_count, abstain_count, details, status, "
            "created_at, updated_at "
            "FROM vote_results "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY created_at ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    # 获取当前投影模式
    mode_row = db.execute(
        text("SELECT config_value FROM system_configs WHERE config_key = :key"),
        {"key": "projection_mode"},
    ).fetchone()
    current_mode = mode_row[0] if mode_row else "welcome"

    logger.info(
        f"获取投影展示内容: meeting_id={meeting_id}, mode={current_mode}, "
        f"agendas={len(agenda_rows)}, votes={len(vote_rows)}"
    )
    return {
        "code": 0,
        "data": {
            "meeting": _meeting_row_to_dict(meeting),
            "signin_stats": signin_stats,
            "agendas": [_agenda_row_to_dict(r) for r in agenda_rows],
            "vote_results": [_vote_row_to_dict(r) for r in vote_rows],
            "current_mode": current_mode,
        },
    }


@router.get("/app/projector/meetings/{meeting_id}/signin-stats", summary="获取签到统计")
def get_signin_stats(
    meeting_id: int,
    db: Session = Depends(get_db),
):
    """获取指定会议的签到统计数据"""
    # 验证会议存在
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 获取应到人数
    total_persons = db.execute(
        text("SELECT COUNT(*) FROM meeting_persons WHERE meeting_id = :meeting_id"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    # 获取已签到人数
    signed_persons = db.execute(
        text("SELECT COUNT(*) FROM sign_records WHERE meeting_id = :meeting_id"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    # 获取签到详情（签到人员列表含签到时间）
    sign_details = db.execute(
        text(
            "SELECT sr.id, sr.person_id, sr.name, sr.role, sr.sign_time, sr.method "
            "FROM sign_records sr "
            "WHERE sr.meeting_id = :meeting_id "
            "ORDER BY sr.sign_time ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    details_list = []
    for row in sign_details:
        d = {
            "id": row[0],
            "person_id": row[1],
            "name": row[2],
            "role": row[3],
            "sign_time": row[4].isoformat() if isinstance(row[4], datetime) else row[4],
            "method": row[5],
        }
        details_list.append(d)

    logger.info(f"获取签到统计: meeting_id={meeting_id}, total={total_persons}, signed={signed_persons}")
    return {
        "code": 0,
        "data": {
            "total": total_persons,
            "signed": signed_persons,
            "unsigned": total_persons - signed_persons,
            "details": details_list,
        },
    }


@router.get("/app/projector/vote-results/{agenda_id}", summary="获取议程投票结果展示")
def get_vote_result_display(
    agenda_id: int,
    db: Session = Depends(get_db),
):
    """获取指定议程的投票结果用于大屏展示"""
    # 获取议程信息
    agenda = db.execute(
        text("SELECT id, meeting_id FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not agenda:
        raise HTTPException(status_code=404, detail="议程不存在")

    rows = db.execute(
        text(
            "SELECT id, meeting_id, agenda_id, title, type, "
            "should_count, actual_count, agree_count, "
            "disagree_count, abstain_count, details, status, "
            "created_at, updated_at "
            "FROM vote_results "
            "WHERE agenda_id = :agenda_id "
            "ORDER BY created_at ASC"
        ),
        {"agenda_id": agenda_id},
    ).fetchall()

    logger.info(f"获取投票结果展示: agenda_id={agenda_id}, count={len(rows)}")
    return {"code": 0, "data": [_vote_row_to_dict(r) for r in rows]}
