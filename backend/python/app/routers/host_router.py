"""
主持平板路由 - 管理会议控制、议程切换、投票结果预览、签到统计和投影模式
"""
import json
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

router = APIRouter(tags=["主持平板"])


# ========== Pydantic Models ==========

class AgendaControlRequest(BaseModel):
    action: str = Field(..., description="控制动作: prev/start/show_result/end/next")


class ProjectionModeRequest(BaseModel):
    mode: str = Field(..., description="投影模式: welcome/signin/agenda/vote")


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

@router.get("/app/host/meetings", summary="获取主持平板会议列表")
def list_host_meetings(
    status: Optional[str] = Query(None, description="按状态筛选: 未开始/进行中/已结束"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """列出会议供主持平板选择"""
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
    logger.info(f"主持平板查询会议列表: status={status}, count={len(rows)}")
    return {"code": 0, "data": [_meeting_row_to_dict(r) for r in rows]}


@router.get("/app/host/meetings/{meeting_id}/info", summary="获取会议会话信息")
def get_meeting_session_info(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取会议会话信息：议程列表（含状态）、投票结果摘要、签到统计"""
    # 验证会议存在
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

    # 获取投票结果摘要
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

    # 获取签到统计
    total_persons = db.execute(
        text(
            "SELECT COUNT(*) FROM meeting_persons "
            "WHERE meeting_id = :meeting_id"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    signed_persons = db.execute(
        text(
            "SELECT COUNT(*) FROM sign_records "
            "WHERE meeting_id = :meeting_id"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    signin_stats = {
        "total": total_persons,
        "signed": signed_persons,
        "unsigned": total_persons - signed_persons,
    }

    logger.info(f"获取会议会话信息: meeting_id={meeting_id}, agendas={len(agenda_rows)}, votes={len(vote_rows)}")
    return {
        "code": 0,
        "data": {
            "meeting": _meeting_row_to_dict(meeting),
            "agendas": [_agenda_row_to_dict(r) for r in agenda_rows],
            "vote_summary": [_vote_row_to_dict(r) for r in vote_rows],
            "signin_stats": signin_stats,
        },
    }


@router.put("/app/host/agendas/{agenda_id}/control", summary="控制议程")
def control_agenda(
    agenda_id: int,
    req: AgendaControlRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """控制议程进度: prev(上一项), start(开始), show_result(展示结果), end(结束), next(下一项)"""
    valid_actions = {"prev", "start", "show_result", "end", "next"}
    if req.action not in valid_actions:
        raise HTTPException(
            status_code=400,
            detail=f"无效的操作: {req.action}，可选值: {', '.join(sorted(valid_actions))}"
        )

    # 获取当前议程
    agenda = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config, created_at, updated_at "
            "FROM agenda_items WHERE id = :id"
        ),
        {"id": agenda_id},
    ).fetchone()
    if not agenda:
        raise HTTPException(status_code=404, detail="议程不存在")

    meeting_id = agenda[1]
    agenda_order = agenda[4]
    updated_at = datetime.now().isoformat(sep=" ", timespec="seconds")

    if req.action == "start":
        # 将当前议程状态改为"进行中"
        db.execute(
            text("UPDATE agenda_items SET status = '进行中', updated_at = :updated_at WHERE id = :id"),
            {"updated_at": updated_at, "id": agenda_id},
        )

    elif req.action == "show_result":
        # 展示投票结果，状态改为"已展示结果"
        db.execute(
            text("UPDATE agenda_items SET status = '已展示结果', updated_at = :updated_at WHERE id = :id"),
            {"updated_at": updated_at, "id": agenda_id},
        )

    elif req.action == "end":
        # 结束当前议程
        db.execute(
            text("UPDATE agenda_items SET status = '已结束', updated_at = :updated_at WHERE id = :id"),
            {"updated_at": updated_at, "id": agenda_id},
        )

    elif req.action == "next":
        # 完成当前议程，切换到下一个
        db.execute(
            text("UPDATE agenda_items SET status = '已完成', updated_at = :updated_at WHERE id = :id"),
            {"updated_at": updated_at, "id": agenda_id},
        )
        # 查找下一个未开始的议程并将其设为"进行中"
        next_agenda = db.execute(
            text(
                "SELECT id FROM agenda_items "
                "WHERE meeting_id = :meeting_id AND `order` > :order AND status = '未开始' "
                "ORDER BY `order` ASC LIMIT 1"
            ),
            {"meeting_id": meeting_id, "order": agenda_order},
        ).fetchone()
        if next_agenda:
            db.execute(
                text("UPDATE agenda_items SET status = '进行中', updated_at = :updated_at WHERE id = :id"),
                {"updated_at": updated_at, "id": next_agenda[0]},
            )

    elif req.action == "prev":
        # 上一个议程：取消当前议程的状态，激活上一个议程
        db.execute(
            text("UPDATE agenda_items SET status = '未开始', updated_at = :updated_at WHERE id = :id"),
            {"updated_at": updated_at, "id": agenda_id},
        )
        # 查找上一个议程并将其设为"进行中"
        prev_agenda = db.execute(
            text(
                "SELECT id FROM agenda_items "
                "WHERE meeting_id = :meeting_id AND `order` < :order "
                "ORDER BY `order` DESC LIMIT 1"
            ),
            {"meeting_id": meeting_id, "order": agenda_order},
        ).fetchone()
        if prev_agenda:
            db.execute(
                text("UPDATE agenda_items SET status = '进行中', updated_at = :updated_at WHERE id = :id"),
                {"updated_at": updated_at, "id": prev_agenda[0]},
            )

    db.commit()

    # 返回更新后的议程
    updated_agenda = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config, created_at, updated_at "
            "FROM agenda_items WHERE id = :id"
        ),
        {"id": agenda_id},
    ).fetchone()
    logger.info(f"议程控制: agenda_id={agenda_id}, action={req.action}")
    return {"code": 0, "data": _agenda_row_to_dict(updated_agenda)}


@router.get("/app/host/vote-results/{agenda_id}", summary="获取议程投票结果预览")
def get_vote_results_preview(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取议程的投票结果预览"""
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

    logger.info(f"获取投票结果预览: agenda_id={agenda_id}, count={len(rows)}")
    return {"code": 0, "data": [_vote_row_to_dict(r) for r in rows]}


@router.get("/app/host/signin-stats", summary="获取签到统计摘要")
def get_signin_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取签到统计汇总，按会议进行统计"""
    rows = db.execute(
        text(
            "SELECT m.id, m.name, m.date, m.time, m.status, "
            "COUNT(DISTINCT mp.id) AS total, "
            "COUNT(DISTINCT sr.id) AS signed "
            "FROM meetings m "
            "LEFT JOIN meeting_persons mp ON m.id = mp.meeting_id "
            "LEFT JOIN sign_records sr ON m.id = sr.meeting_id "
            "GROUP BY m.id, m.name, m.date, m.time, m.status "
            "ORDER BY m.date DESC, m.time ASC"
        )
    ).fetchall()

    result = []
    for row in rows:
        result.append({
            "meeting_id": row[0],
            "meeting_name": row[1],
            "date": row[2],
            "time": row[3],
            "status": row[4],
            "total": row[5],
            "signed": row[6],
            "unsigned": row[5] - row[6] if row[5] > row[6] else 0,
        })

    logger.info(f"获取签到统计: meetings={len(result)}")
    return {"code": 0, "data": result}


@router.put("/app/host/projection-mode", summary="设置投影模式")
def set_projection_mode(
    req: ProjectionModeRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """设置投影模式: welcome/signin/agenda/vote"""
    valid_modes = {"welcome", "signin", "agenda", "vote"}
    if req.mode not in valid_modes:
        raise HTTPException(
            status_code=400,
            detail=f"无效的投影模式: {req.mode}，可选值: {', '.join(sorted(valid_modes))}"
        )

    now = datetime.now().isoformat(sep=" ", timespec="seconds")

    # 检查是否已有该配置
    existing = db.execute(
        text("SELECT id FROM system_configs WHERE config_key = :key"),
        {"key": "projection_mode"},
    ).fetchone()

    if existing:
        db.execute(
            text(
                "UPDATE system_configs SET config_value = :value, updated_at = :updated_at "
                "WHERE config_key = :key"
            ),
            {"value": req.mode, "updated_at": now, "key": "projection_mode"},
        )
    else:
        db.execute(
            text(
                "INSERT INTO system_configs (config_key, config_value, config_type, description, created_at, updated_at) "
                "VALUES (:key, :value, 'string', :desc, :created_at, :updated_at)"
            ),
            {
                "key": "projection_mode",
                "value": req.mode,
                "desc": "投影大屏当前显示模式",
                "created_at": now,
                "updated_at": now,
            },
        )

    db.commit()
    logger.info(f"设置投影模式: {req.mode}")
    return {"code": 0, "data": {"mode": req.mode}}
