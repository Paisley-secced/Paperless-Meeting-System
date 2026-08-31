"""
候会大屏路由 - 提供候会大厅展示所需的会议信息和配置
"""
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin, get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["候会大屏"])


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


# ========== Endpoints ==========

@router.get("/app/waiting/meetings", summary="获取今日会议列表")
def get_waiting_meetings(
    date: Optional[str] = Query(None, description="日期，格式YYYY-MM-DD，默认今天"),
    db: Session = Depends(get_db),
):
    """获取当天会议列表，用于候会大厅展示。按时间排序，包含类型、状态、地点、会议室信息。"""
    if date is None:
        date = datetime.now().strftime("%Y-%m-%d")

    rows = db.execute(
        text(
            "SELECT id, name, date, time, location, room, type, "
            "status, emblem, desk_card, sign_in_enabled, "
            "file_export_enabled, preview_image, schedule, "
            "created_at, updated_at "
            "FROM meetings "
            "WHERE date = :date "
            "ORDER BY "
            "  CASE status "
            "    WHEN '进行中' THEN 1 "
            "    WHEN '未开始' THEN 2 "
            "    WHEN '已结束' THEN 3 "
            "    ELSE 4 "
            "  END, "
            "  time ASC"
        ),
        {"date": date},
    ).fetchall()

    logger.info(f"候会大屏查询会议列表: date={date}, count={len(rows)}")
    return {"code": 0, "data": [_meeting_row_to_dict(r) for r in rows]}


@router.get("/app/waiting/config", summary="获取候会大屏配置")
def get_waiting_config(
    db: Session = Depends(get_db),
):
    """获取候会大厅显示配置，包括提示文字和样式设置"""
    rows = db.execute(
        text(
            "SELECT config_key, config_value FROM system_configs "
            "WHERE config_key LIKE :prefix"
        ),
        {"prefix": "waiting_%"},
    ).fetchall()

    config = {}
    for row in rows:
        config[row[0]] = row[1]

    # 提供默认值
    result = {
        "tips": config.get("waiting_tips", "请留意大屏幕上的会议安排，按时入场参会"),
        "show_clock": config.get("waiting_show_clock", "true"),
        "refresh_interval": config.get("waiting_refresh_interval", "30"),
        "title": config.get("waiting_title", "候会大厅"),
        "background_style": config.get("waiting_background_style", "default"),
    }

    logger.info("获取候会大屏配置")
    return {"code": 0, "data": result}
