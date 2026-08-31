"""
进程控制路由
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

router = APIRouter(tags=["进程控制"])


# ========== Response Models ==========

class MeetingBrief(BaseModel):
    id: int
    name: str
    status: str


class SeatStatusItem(BaseModel):
    person_id: int
    account: str
    name: str
    role: str
    desk_card: Optional[str] = None
    attendance_status: str  # 已按/未按/未到/请假
    online_status: Optional[str] = None
    battery: Optional[int] = None
    last_active: Optional[str] = None


class SigninStatsItem(BaseModel):
    role: str
    should_count: int
    actual_count: int


class AgendaItem(BaseModel):
    id: int
    meeting_id: int
    type: str
    title: str
    order: int
    status: str
    can_start: bool
    can_show_result: bool
    can_end: bool
    can_exit: bool
    config: Optional[dict] = None


class ProjectionInfo(BaseModel):
    meeting_id: int
    meeting_name: str
    meeting_status: str
    current_agenda: Optional[dict] = None
    vote_result: Optional[dict] = None


# ========== Helpers ==========

def _agenda_status_controls(status: str) -> dict:
    """根据议程状态返回各操作按钮的可用性"""
    if status == "未开始":
        return {"can_start": True, "can_show_result": False, "can_end": False, "can_exit": False}
    elif status == "进行中":
        return {"can_start": False, "can_show_result": True, "can_end": True, "can_exit": False}
    elif status == "已结束":
        return {"can_start": False, "can_show_result": True, "can_end": False, "can_exit": True}
    else:
        return {"can_start": True, "can_show_result": False, "can_end": False, "can_exit": False}


def _agenda_row_to_dict(row) -> dict:
    keys = ["id", "meeting_id", "type", "title", "order", "status", "config", "created_at", "updated_at"]
    d = dict(zip(keys, row))
    # Add control flags
    controls = _agenda_status_controls(d["status"] or "未开始")
    d.update(controls)
    # Handle JSON config
    if d.get("config") and not isinstance(d["config"], dict):
        import json
        try:
            d["config"] = json.loads(d["config"]) if isinstance(d["config"], str) else d["config"]
        except (json.JSONDecodeError, TypeError):
            d["config"] = None
    return d


# ========== 签到控制 ==========

@router.put("/app/process/signin/{meeting_id}/start", summary="开始签到")
def start_signin(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """开始签到：只更新签到状态为进行中，不修改会议状态"""
    logger.info(f"===== 开始签到请求: meeting_id={meeting_id} =====")
    
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")
    
    # 只更新 signin_status 为 '进行中'
    db.execute(
        text("UPDATE meetings SET signin_status = '进行中' WHERE id = :id"),
        {"id": meeting_id},
    )
    db.commit()
    
    logger.info(f"签到已开始: meeting_id={meeting_id}")
    return {"code": 0, "message": "签到已开始"}


@router.put("/app/process/signin/{meeting_id}/end", summary="结束签到")
def end_signin(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """结束签到：只将签到状态设为已结束"""
    logger.info(f"===== 结束签到请求: meeting_id={meeting_id} =====")
    
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")
    
    # 只更新 signin_status 为 '已结束'
    db.execute(
        text("UPDATE meetings SET signin_status = '已结束' WHERE id = :id"),
        {"id": meeting_id},
    )
    db.commit()
    
    logger.info(f"签到已结束: meeting_id={meeting_id}")
    return {"code": 0, "message": "签到已结束"}


@router.put("/app/process/signin/{meeting_id}/show-result", summary="显示签到结果")
def show_signin_result(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """显示签到结果"""
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")
    
    total = db.execute(
        text("SELECT COUNT(*) FROM meeting_persons WHERE meeting_id = :meeting_id AND (status = '出席' OR status = 'active' OR status IS NULL)"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]
    
    signed = db.execute(
        text("SELECT COUNT(*) FROM sign_records WHERE meeting_id = :meeting_id"),
        {"meeting_id": meeting_id},
    ).fetchone()[0]
    
    logger.info(f"显示签到结果: meeting_id={meeting_id}, total={total}, signed={signed}")
    return {
        "code": 0,
        "data": {
            "total": total,
            "signed": signed,
            "unsigned": total - signed,
        },
        "message": "签到结果已显示"
    }


@router.put("/app/process/signin/{meeting_id}/exit", summary="退出签到")
def exit_signin(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """退出签到：重置签到状态为未开始"""
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")
    
    db.execute(
        text("UPDATE meetings SET signin_status = '未开始' WHERE id = :id"),
        {"id": meeting_id},
    )
    db.commit()
    
    logger.info(f"签到已退出: meeting_id={meeting_id}")
    return {"code": 0, "message": "签到已退出"}


# ========== Endpoints ==========

@router.get("/app/process/meetings", summary="获取会议列表用于进程控制")
def list_meetings_for_process(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """会议列表，返回 id、name、status，方便切换控制"""
    rows = db.execute(
        text("SELECT id, name, status FROM meetings ORDER BY created_at DESC")
    ).fetchall()

    meetings = [{"id": r[0], "name": r[1], "status": r[2]} for r in rows]
    logger.info(f"进程控制-查询会议列表，共 {len(meetings)} 条")
    return {"code": 0, "data": meetings}


@router.get("/app/process/seat-status", summary="获取坐席监测状态")
def get_seat_status(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """返回会议人员列表及其坐席状态与终端在线状态"""
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"), {"id": meeting_id}
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 查询会议人员，包括 person_id
    persons = db.execute(
        text(
            "SELECT id, person_id, account, name, role, desk_card, status "
            "FROM meeting_persons WHERE meeting_id = :meeting_id ORDER BY id ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    # 查询签到记录
    signed_person_ids = set()
    rows = db.execute(
        text("SELECT DISTINCT person_id FROM sign_records WHERE meeting_id = :meeting_id AND person_id IS NOT NULL"),
        {"meeting_id": meeting_id},
    ).fetchall()
    for r in rows:
        signed_person_ids.add(r[0])

    # 查询终端设备，构建 account -> terminal 映射
    terminals = {}
    term_rows = db.execute(
        text(
            "SELECT account, online_status, battery, last_active "
            "FROM terminal_devices WHERE meeting_id = :meeting_id OR meeting_id IS NULL"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()
    for r in term_rows:
        terminals[r[0]] = {
            "online_status": r[1] if r[1] else "离线",
            "battery": r[2] if r[2] else 0,
            "last_active": r[3].isoformat() if r[3] and isinstance(r[3], datetime) else (str(r[3]) if r[3] else None),
        }

    result = []
    for p in persons:
        pid, person_id, account, name, role, desk_card, mp_status = p[0], p[1], p[2], p[3], p[4], p[5], p[6]

        # 确定坐席状态：请假 > 已按 > 未按 > 未到
        if mp_status == "请假":
            attendance_status = "请假"
        elif person_id is not None and person_id in signed_person_ids:
            attendance_status = "已按"
        elif mp_status == "出席" or mp_status == "active" or mp_status is None:
            attendance_status = "未按"
        else:
            attendance_status = "未到"

        # 获取终端状态 - 通过 account 匹配
        term = terminals.get(account, {})
        online_status = term.get("online_status", "离线")
        
        # 如果 meeting_persons 中有 person_id，也可以尝试通过 person_id 匹配
        if person_id is not None:
            # 查询 person_accounts 的 account
            pa = db.execute(
                text("SELECT account FROM person_accounts WHERE id = :id"),
                {"id": person_id},
            ).fetchone()
            if pa and pa[0] in terminals:
                term = terminals.get(pa[0], {})
                online_status = term.get("online_status", "离线")

        result.append({
            "person_id": person_id,
            "account": account,
            "name": name,
            "role": role,
            "desk_card": desk_card,
            "attendance_status": attendance_status,
            "online_status": online_status,
            "battery": term.get("battery", 0),
            "last_active": term.get("last_active"),
            "status": "online" if online_status == "在线" else "offline",  # 前端用 status 字段
        })

    logger.info(f"进程控制-坐席监测，会议 {meeting_id}，共 {len(result)} 人")
    return {"code": 0, "data": result}


@router.get("/app/process/signin-stats", summary="获取签到统计")
def get_signin_stats(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """统计签到数据：应到/实到/请假/未按"""
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 应到人数：所有 meeting_persons 中状态为'出席'或'active'的人员
    should_count = db.execute(
        text(
            "SELECT COUNT(*) FROM meeting_persons "
            "WHERE meeting_id = :meeting_id AND (status = '出席' OR status = 'active' OR status IS NULL)"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    # 实到人数：sign_records 中已签到的人员
    actual_count = db.execute(
        text(
            "SELECT COUNT(*) FROM sign_records "
            "WHERE meeting_id = :meeting_id"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    # 请假人数：meeting_persons 中状态为'请假'的人员
    leave_count = db.execute(
        text(
            "SELECT COUNT(*) FROM meeting_persons "
            "WHERE meeting_id = :meeting_id AND status = '请假'"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()[0]

    # 未按人数：应到 - 实到 - 请假
    not_arrived_count = should_count - actual_count - leave_count
    if not_arrived_count < 0:
        not_arrived_count = 0

    logger.info(f"签到统计: meeting_id={meeting_id}, 应到={should_count}, 实到={actual_count}, 请假={leave_count}, 未按={not_arrived_count}")
    
    return {
        "code": 0,
        "data": {
            "should_count": should_count,
            "actual_count": actual_count,
            "leave_count": leave_count,
            "not_arrived_count": not_arrived_count,
        },
        "message": "查询成功"
    }


@router.get("/app/process/projection-mode", summary="获取当前投影模式")
def get_projection_mode(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_optional_user),
):
    """获取当前会议的投影模式 - 工作人员端使用"""
    meeting = db.execute(
        text("SELECT signin_status FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        return {"code": 0, "data": {"mode": "default"}}
    
    # 只有签到状态为“进行中”才返回签到模式，否则返回默认（首页）
    if meeting[0] == "进行中":
        return {"code": 0, "data": {"mode": "signin"}}
    else:
        return {"code": 0, "data": {"mode": "default"}}

@router.get("/app/process/agenda-mode", summary="获取当前议程投影模式")
def get_agenda_mode(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_optional_user),
):
    """获取当前会议的议程投影模式 - 直接从议程状态查询"""
    # 查询是否有状态为"进行中"的议程
    agenda = db.execute(
        text("SELECT id FROM agenda_items WHERE meeting_id = :meeting_id AND status = '进行中' LIMIT 1"),
        {"meeting_id": meeting_id},
    ).fetchone()
    
    if agenda:
        return {"code": 0, "data": {"mode": "agenda"}}
    else:
        return {"code": 0, "data": {"mode": "default"}}

@router.put("/app/process/projection-mode", summary="设置投影模式")
def set_projection_mode(
    meeting_id: int = Query(..., description="会议ID"),
    mode: str = Query(..., description="投影模式: signin/agenda/vote/info"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """设置投影模式，工作人员端会自动同步"""
    valid_modes = ["signin", "agenda", "vote", "info"]
    if mode not in valid_modes:
        raise HTTPException(status_code=400, detail=f"无效的投影模式，可选值: {', '.join(valid_modes)}")
    
    existing = db.execute(
        text("SELECT id FROM system_configs WHERE config_key = :key"),
        {"key": f"projection_mode_{meeting_id}"},
    ).fetchone()
    
    if existing:
        db.execute(
            text("UPDATE system_configs SET config_value = :mode WHERE config_key = :key"),
            {"mode": mode, "key": f"projection_mode_{meeting_id}"},
        )
    else:
        db.execute(
            text("INSERT INTO system_configs (config_key, config_value) VALUES (:key, :mode)"),
            {"key": f"projection_mode_{meeting_id}", "mode": mode},
        )
    db.commit()
    
    logger.info(f"设置投影模式: meeting_id={meeting_id}, mode={mode}")
    return {"code": 0, "message": f"投影模式已切换为: {mode}"}


@router.get("/app/process/agendas", summary="获取会议议程列表")
def list_agendas(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """列出会议的所有议程，包含议程状态和各控制按钮的可用性"""
    # 校验会议
    meeting = db.execute(
        text("SELECT id FROM meetings WHERE id = :id"), {"id": meeting_id}
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    rows = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config, created_at, updated_at "
            "FROM agenda_items WHERE meeting_id = :meeting_id ORDER BY `order` ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    agendas = [_agenda_row_to_dict(r) for r in rows]
    logger.info(f"进程控制-议程列表，会议 {meeting_id}，共 {len(agendas)} 条")
    return {"code": 0, "data": agendas}


@router.put("/app/process/agendas/{agenda_id}/start", summary="开始议程")
def start_agenda(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """将议程状态设置为进行中"""
    row = db.execute(
        text("SELECT id, meeting_id, status FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="议程不存在")

    if row[2] != "未开始":
        raise HTTPException(status_code=400, detail=f"当前议程状态为'{row[2]}'，无法开始")

    db.execute(
        text("UPDATE agenda_items SET status = '进行中', updated_at = NOW() WHERE id = :id"),
        {"id": agenda_id},
    )
    db.commit()

    logger.info(f"进程控制-开始议程 {agenda_id}")
    return {"code": 0, "message": "议程已开始"}


@router.put("/app/process/agendas/{agenda_id}/show-result", summary="显示议程结果")
def show_agenda_result(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """显示议程结果（表决/测评等结果）"""
    row = db.execute(
        text("SELECT id, meeting_id, status, type FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="议程不存在")

    if row[2] != "进行中":
        raise HTTPException(status_code=400, detail=f"当前议程状态为'{row[2]}'，无法显示结果")

    # 查询表决结果
    vote_result = db.execute(
        text(
            "SELECT id, title, type, should_count, actual_count, "
            "agree_count, disagree_count, abstain_count, details, status "
            "FROM vote_results WHERE agenda_id = :agenda_id AND meeting_id = :meeting_id"
        ),
        {"agenda_id": agenda_id, "meeting_id": row[1]},
    ).fetchone()

    result_data = None
    if vote_result:
        import json
        keys = ["id", "title", "type", "should_count", "actual_count",
                "agree_count", "disagree_count", "abstain_count", "details", "status"]
        result_data = dict(zip(keys, vote_result))
        if result_data.get("details") and isinstance(result_data["details"], str):
            try:
                result_data["details"] = json.loads(result_data["details"])
            except (json.JSONDecodeError, TypeError):
                pass

    logger.info(f"进程控制-显示结果，议程 {agenda_id}")
    return {"code": 0, "data": result_data, "message": "显示结果"}


@router.put("/app/process/agendas/{agenda_id}/end", summary="结束议程")
def end_agenda(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """将议程状态设置为已结束"""
    row = db.execute(
        text("SELECT id, meeting_id, status FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="议程不存在")

    if row[2] != "进行中":
        raise HTTPException(status_code=400, detail=f"当前议程状态为'{row[2]}'，无法结束")

    db.execute(
        text("UPDATE agenda_items SET status = '已结束', updated_at = NOW() WHERE id = :id"),
        {"id": agenda_id},
    )
    db.commit()

    logger.info(f"进程控制-结束议程 {agenda_id}")
    return {"code": 0, "message": "议程已结束"}


@router.put("/app/process/agendas/{agenda_id}/exit", summary="退出议程")
def exit_agenda(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """将议程状态恢复为未开始"""
    row = db.execute(
        text("SELECT id, meeting_id, status FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="议程不存在")

    if row[2] != "已结束":
        raise HTTPException(status_code=400, detail=f"当前议程状态为'{row[2]}'，无法退出")

    db.execute(
        text("UPDATE agenda_items SET status = '未开始', updated_at = NOW() WHERE id = :id"),
        {"id": agenda_id},
    )
    db.commit()

    logger.info(f"进程控制-退出议程 {agenda_id}")
    return {"code": 0, "message": "议程已退出，恢复为未开始"}


@router.get("/app/process/projection", summary="获取大屏投影内容")
def get_projection(
    meeting_id: int = Query(..., description="会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """返回大屏投影所需内容：会议信息、当前议程详情、表决结果"""
    # 查询会议
    meeting = db.execute(
        text("SELECT id, name, status FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    meeting_info = {"id": meeting[0], "name": meeting[1], "status": meeting[2]}

    # 查询当前进行中的议程
    current_agenda = None
    agenda_row = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config "
            "FROM agenda_items "
            "WHERE meeting_id = :meeting_id AND status = '进行中' "
            "ORDER BY `order` ASC LIMIT 1"
        ),
        {"meeting_id": meeting_id},
    ).fetchone()

    if agenda_row:
        keys = ["id", "meeting_id", "type", "title", "order", "status", "config"]
        current_agenda = dict(zip(keys, agenda_row))
        if current_agenda.get("config") and isinstance(current_agenda["config"], str):
            import json
            try:
                current_agenda["config"] = json.loads(current_agenda["config"])
            except (json.JSONDecodeError, TypeError):
                pass

    # 查询当前议程的表决结果
    vote_result = None
    if current_agenda:
        vote_row = db.execute(
            text(
                "SELECT id, title, type, should_count, actual_count, "
                "agree_count, disagree_count, abstain_count, details, status "
                "FROM vote_results "
                "WHERE agenda_id = :agenda_id AND meeting_id = :meeting_id"
            ),
            {"agenda_id": current_agenda["id"], "meeting_id": meeting_id},
        ).fetchone()

        if vote_row:
            import json
            vk = ["id", "title", "type", "should_count", "actual_count",
                  "agree_count", "disagree_count", "abstain_count", "details", "status"]
            vote_result = dict(zip(vk, vote_row))
            if vote_result.get("details") and isinstance(vote_result["details"], str):
                try:
                    vote_result["details"] = json.loads(vote_result["details"])
                except (json.JSONDecodeError, TypeError):
                    pass

    logger.info(f"进程控制-大屏投影，会议 {meeting_id}")

    return {
        "code": 0,
        "data": {
            "meeting": meeting_info,
            "current_agenda": current_agenda,
            "vote_result": vote_result,
        },
    }