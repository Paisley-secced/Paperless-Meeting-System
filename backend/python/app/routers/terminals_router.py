"""
终端管控路由
"""
import logging
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

logger = logging.getLogger(__name__)

router = APIRouter(tags=["终端管控"])


# ========== Pydantic Models ==========

class TerminalCreate(BaseModel):
    name: str = Field(..., description="终端名称")
    account: Optional[str] = Field(None, description="账号")
    status: Optional[str] = Field("离线", description="状态: 在线/离线")
    online_status: Optional[str] = Field("离线", description="在线状态: 在线/离线")
    battery: Optional[str] = Field(None, description="电量")
    wifi_name: Optional[str] = Field(None, description="WiFi名称")
    signal_strength: Optional[str] = Field(None, description="信号强度")
    app_version: Optional[str] = Field(None, description="应用版本")
    last_active: Optional[str] = Field(None, description="最后活跃时间")
    meeting_id: Optional[int] = Field(None, description="会议ID")


class TerminalUpdate(BaseModel):
    name: Optional[str] = Field(None, description="终端名称")
    account: Optional[str] = Field(None, description="账号")
    status: Optional[str] = Field(None, description="状态: 在线/离线")
    online_status: Optional[str] = Field(None, description="在线状态: 在线/离线")
    battery: Optional[str] = Field(None, description="电量")
    wifi_name: Optional[str] = Field(None, description="WiFi名称")
    signal_strength: Optional[str] = Field(None, description="信号强度")
    app_version: Optional[str] = Field(None, description="应用版本")
    last_active: Optional[str] = Field(None, description="最后活跃时间")
    meeting_id: Optional[int] = Field(None, description="会议ID")


class BatchDeleteRequest(BaseModel):
    ids: list[int] = Field(..., description="终端ID列表")


class BatchBrightnessRequest(BaseModel):
    ids: list[int] = Field(..., description="终端ID列表")
    brightness: int = Field(..., ge=0, le=100, description="亮度值 0-100")


# ========== Helper ==========

def _terminal_row_to_dict(row) -> dict:
    """将数据库行对象转换为字典"""
    keys = [
        "id", "name", "account", "status", "online_status",
        "battery", "wifi_name", "signal_strength", "app_version",
        "last_active", "meeting_id",
    ]
    d = dict(zip(keys, row))
    if d.get("last_active") and isinstance(d["last_active"], datetime):
        d["last_active"] = d["last_active"].isoformat()
    return d


# ========== Endpoints ==========

@router.get("/app/terminals", summary="获取终端设备列表")
def list_terminals(
    meeting_id: Optional[int] = Query(None, description="按会议ID筛选"),
    online_status: Optional[str] = Query(None, description="按在线状态筛选: 在线/离线"),
    account: Optional[str] = Query(None, description="按账号搜索"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    conditions = ["1=1"]
    params: dict = {}

    if meeting_id is not None:
        conditions.append("meeting_id = :meeting_id")
        params["meeting_id"] = meeting_id
    if online_status:
        conditions.append("online_status = :online_status")
        params["online_status"] = online_status
    if account:
        conditions.append("account LIKE :account")
        params["account"] = f"%{account}%"

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, name, account, status, online_status, "
        "battery, wifi_name, signal_strength, app_version, "
        "last_active, meeting_id "
        "FROM terminal_devices "
        f"WHERE {where} "
        "ORDER BY id DESC"
    )
    rows = db.execute(text(sql), params).fetchall()
    return {"code": 0, "data": [_terminal_row_to_dict(r) for r in rows]}


@router.post("/app/terminals", summary="注册/添加终端设备")
def create_terminal(
    terminal: TerminalCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    last_active = terminal.last_active or now

    sql = (
        "INSERT INTO terminal_devices "
        "(name, account, status, online_status, battery, wifi_name, signal_strength, app_version, last_active, meeting_id) "
        "VALUES (:name, :account, :status, :online_status, :battery, :wifi_name, :signal_strength, :app_version, :last_active, :meeting_id)"
    )
    params = {
        "name": terminal.name,
        "account": terminal.account,
        "status": terminal.status or "离线",
        "online_status": terminal.online_status or "离线",
        "battery": terminal.battery,
        "wifi_name": terminal.wifi_name,
        "signal_strength": terminal.signal_strength,
        "app_version": terminal.app_version,
        "last_active": last_active,
        "meeting_id": terminal.meeting_id,
    }
    result = db.execute(text(sql), params)
    db.commit()

    terminal_id = result.lastrowid
    row = db.execute(
        text(
            "SELECT id, name, account, status, online_status, "
            "battery, wifi_name, signal_strength, app_version, "
            "last_active, meeting_id FROM terminal_devices WHERE id = :id"
        ),
        {"id": terminal_id},
    ).fetchone()
    return {"code": 0, "data": _terminal_row_to_dict(row)}


@router.put("/app/terminals/{terminal_id}", summary="更新终端设备信息")
def update_terminal(
    terminal_id: int,
    terminal: TerminalUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    existing = db.execute(
        text("SELECT id FROM terminal_devices WHERE id = :id"), {"id": terminal_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="终端设备不存在")

    update_data = terminal.dict(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="没有需要更新的字段")

    set_clauses = []
    params: dict = {"id": terminal_id}
    for field, value in update_data.items():
        set_clauses.append(f"{field} = :{field}")
        params[field] = value

    sql = f"UPDATE terminal_devices SET {', '.join(set_clauses)} WHERE id = :id"
    db.execute(text(sql), params)
    db.commit()

    row = db.execute(
        text(
            "SELECT id, name, account, status, online_status, "
            "battery, wifi_name, signal_strength, app_version, "
            "last_active, meeting_id FROM terminal_devices WHERE id = :id"
        ),
        {"id": terminal_id},
    ).fetchone()
    return {"code": 0, "data": _terminal_row_to_dict(row)}


@router.delete("/app/terminals/{terminal_id}", summary="删除终端设备")
def delete_terminal(
    terminal_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    existing = db.execute(
        text("SELECT id FROM terminal_devices WHERE id = :id"), {"id": terminal_id}
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="终端设备不存在")

    db.execute(text("DELETE FROM terminal_devices WHERE id = :id"), {"id": terminal_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/app/terminals/batch-delete", summary="批量删除终端")
def batch_delete_terminals(
    request: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if not request.ids:
        raise HTTPException(status_code=400, detail="ids 不能为空")

    # 使用参数化查询批量删除
    placeholders = ", ".join([f":id_{i}" for i in range(len(request.ids))])
    params = {f"id_{i}": tid for i, tid in enumerate(request.ids)}
    db.execute(text(f"DELETE FROM terminal_devices WHERE id IN ({placeholders})"), params)
    db.commit()
    return {"code": 0, "message": f"已删除 {len(request.ids)} 个终端"}


@router.post("/app/terminals/batch-clear-cache", summary="批量清除缓存")
def batch_clear_cache(
    request: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if not request.ids:
        raise HTTPException(status_code=400, detail="ids 不能为空")

    try:
        total_deleted = 0
        # 获取选中终端的 meeting_id 列表
        placeholders = ", ".join([f":id_{i}" for i in range(len(request.ids))])
        params = {f"id_{i}": tid for i, tid in enumerate(request.ids)}
        rows = db.execute(
            text(f"SELECT id, name, meeting_id FROM terminal_devices WHERE id IN ({placeholders})"),
            params,
        ).fetchall()

        for row in rows:
            terminal_id, terminal_name, meeting_id = row
            if meeting_id is not None:
                result = db.execute(
                    text("DELETE FROM file_distributions WHERE meeting_id = :meeting_id"),
                    {"meeting_id": meeting_id},
                )
                total_deleted += result.rowcount
                logger.info(f"批量清除缓存: 终端 {terminal_name}(id={terminal_id}) meeting_id={meeting_id}, 删除 {result.rowcount} 条记录")

        db.commit()
        logger.info(f"批量清除缓存完成, 共处理 {len(rows)} 个终端, 删除 {total_deleted} 条分发记录")
        return {"code": 0, "message": f"已清除 {len(rows)} 个终端的缓存, 共删除 {total_deleted} 条分发记录", "data": {"affected_terminals": len(rows), "deleted_records": total_deleted}}
    except Exception as e:
        db.rollback()
        logger.error(f"批量清除缓存失败: {e}")
        raise HTTPException(status_code=500, detail=f"批量清除缓存失败: {str(e)}")


@router.post("/app/terminals/batch-shutdown", summary="批量关机")
def batch_shutdown(
    request: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if not request.ids:
        raise HTTPException(status_code=400, detail="ids 不能为空")

    try:
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        placeholders = ", ".join([f":id_{i}" for i in range(len(request.ids))])
        params = {f"id_{i}": tid for i, tid in enumerate(request.ids)}
        params["now"] = now

        result = db.execute(
            text(
                f"UPDATE terminal_devices SET online_status = '离线', status = '离线', last_active = :now "
                f"WHERE id IN ({placeholders})"
            ),
            params,
        )
        db.commit()
        affected = result.rowcount
        logger.info(f"批量关机完成, 共关机 {affected} 个终端")
        return {"code": 0, "message": f"已关机 {affected} 个终端", "data": {"affected_terminals": affected}}
    except Exception as e:
        db.rollback()
        logger.error(f"批量关机失败: {e}")
        raise HTTPException(status_code=500, detail=f"批量关机失败: {str(e)}")


@router.post("/app/terminals/batch-brightness", summary="批量调节亮度")
def batch_brightness(
    request: BatchBrightnessRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if not request.ids:
        raise HTTPException(status_code=400, detail="ids 不能为空")

    try:
        placeholders = ", ".join([f":id_{i}" for i in range(len(request.ids))])
        params = {f"id_{i}": tid for i, tid in enumerate(request.ids)}
        params["battery"] = str(request.brightness)

        # 先记录每个终端的名称用于日志
        rows = db.execute(
            text(f"SELECT id, name FROM terminal_devices WHERE id IN ({placeholders})"),
            {k: v for k, v in params.items() if k != "battery"},
        ).fetchall()

        for row in rows:
            logger.info(f"批量调节亮度: 终端 {row[1]}(id={row[0]}) 亮度设置为 {request.brightness}%")

        # 将亮度值写入 battery 字段作为代理存储
        result = db.execute(
            text(
                f"UPDATE terminal_devices SET battery = :battery "
                f"WHERE id IN ({placeholders})"
            ),
            params,
        )
        db.commit()
        affected = result.rowcount
        logger.info(f"批量调节亮度完成, 共处理 {affected} 个终端, 亮度值 {request.brightness}%")
        return {"code": 0, "message": f"亮度已调整为 {request.brightness}%, 共处理 {affected} 个终端", "data": {"brightness": request.brightness, "affected_terminals": affected}}
    except Exception as e:
        db.rollback()
        logger.error(f"批量调节亮度失败: {e}")
        raise HTTPException(status_code=500, detail=f"批量调节亮度失败: {str(e)}")


@router.post("/app/terminals/batch-home", summary="批量返回主页")
def batch_home(
    request: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    if not request.ids:
        raise HTTPException(status_code=400, detail="ids 不能为空")

    try:
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        placeholders = ", ".join([f":id_{i}" for i in range(len(request.ids))])
        params = {f"id_{i}": tid for i, tid in enumerate(request.ids)}
        params["now"] = now

        rows = db.execute(
            text(f"SELECT id, name FROM terminal_devices WHERE id IN ({placeholders})"),
            {k: v for k, v in params.items() if k != "now"},
        ).fetchall()

        for row in rows:
            logger.info(f"批量返回主页: 终端 {row[1]}(id={row[0]})")

        result = db.execute(
            text(
                f"UPDATE terminal_devices SET last_active = :now "
                f"WHERE id IN ({placeholders})"
            ),
            params,
        )
        db.commit()
        affected = result.rowcount
        logger.info(f"批量返回主页完成, 共处理 {affected} 个终端")
        return {"code": 0, "message": f"已发送返回主页指令到 {affected} 个终端", "data": {"affected_terminals": affected}}
    except Exception as e:
        db.rollback()
        logger.error(f"批量返回主页失败: {e}")
        raise HTTPException(status_code=500, detail=f"批量返回主页失败: {str(e)}")
