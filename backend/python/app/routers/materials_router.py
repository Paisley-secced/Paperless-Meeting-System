"""
材料管理路由 - 议程、文件、日程等相关接口
"""
import os
import uuid
import shutil
import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy import text
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List

from app.database import get_db
from app.middleware import get_current_admin

logger = logging.getLogger(__name__)

router = APIRouter(tags=["材料管理"])

# 上传文件目录
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")


# ==================== Pydantic Models ====================

class AgendaCreate(BaseModel):
    type: str
    title: str
    order: int
    status: str = "未开始"
    config: Optional[dict] = None


class AgendaUpdate(BaseModel):
    type: Optional[str] = None
    title: Optional[str] = None
    order: Optional[int] = None
    status: Optional[str] = None
    config: Optional[dict] = None


class AgendaStatusUpdate(BaseModel):
    status: str


class BatchDistributeRequest(BaseModel):
    file_ids: List[str]
    person_ids: List[str]


class DestroyRequest(BaseModel):
    mode: str  # "files" or "all"


class ScheduleCreate(BaseModel):
    title: str
    time_range: str
    content: str


class ScheduleUpdate(BaseModel):
    title: Optional[str] = None
    time_range: Optional[str] = None
    content: Optional[str] = None


# ==================== 议程管理 ====================

@router.get("/meetings/{meeting_id}/agendas")
async def list_agendas(
    meeting_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取会议的所有议程项，按 order 排序"""
    logger.info(f"获取会议议程列表, meeting_id={meeting_id}, user={current_user.get('account')}")
    result = db.execute(
        text(
            "SELECT id, meeting_id, type, title, `order`, status, config "
            "FROM agenda_items WHERE meeting_id = :meeting_id ORDER BY `order` ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    agendas = []
    for row in result:
        agenda = {
            "id": row[0],
            "meeting_id": row[1],
            "type": row[2],
            "title": row[3],
            "order": row[4],
            "status": row[5],
            "config": json.loads(row[6]) if row[6] else None,
        }
        agendas.append(agenda)
    return {"code": 0, "data": agendas}


@router.post("/meetings/{meeting_id}/agendas")
async def create_agenda(
    meeting_id: str,
    agenda: AgendaCreate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """创建新议程项"""
    logger.info(f"创建议程项, meeting_id={meeting_id}, type={agenda.type}, title={agenda.title}")
    config_json = json.dumps(agenda.config) if agenda.config else None
    db.execute(
        text(
            "INSERT INTO agenda_items (meeting_id, type, title, `order`, status, config) "
            "VALUES (:meeting_id, :type, :title, :order, :status, :config)"
        ),
        {
            "meeting_id": meeting_id,
            "type": agenda.type,
            "title": agenda.title,
            "order": agenda.order,
            "status": agenda.status,
            "config": config_json,
        },
    )
    db.commit()
    # 获取刚刚插入的ID
    result = db.execute(text("SELECT LAST_INSERT_ID()")).fetchone()
    agenda_id = result[0]
    return {"code": 0, "data": {"id": agenda_id}, "message": "议程项创建成功"}


@router.put("/agendas/{agenda_id}")
async def update_agenda(
    agenda_id: str,
    agenda: AgendaUpdate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """更新议程项"""
    logger.info(f"更新议程项, agenda_id={agenda_id}")
    # 检查议程是否存在
    existing = db.execute(
        text("SELECT id FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="议程项不存在")

    # 构建更新字段
    updates = []
    params = {"id": agenda_id}
    if agenda.type is not None:
        updates.append("type = :type")
        params["type"] = agenda.type
    if agenda.title is not None:
        updates.append("title = :title")
        params["title"] = agenda.title
    if agenda.order is not None:
        updates.append("`order` = :order")
        params["order"] = agenda.order
    if agenda.status is not None:
        updates.append("status = :status")
        params["status"] = agenda.status
    if agenda.config is not None:
        updates.append("config = :config")
        params["config"] = json.dumps(agenda.config)

    if updates:
        sql = f"UPDATE agenda_items SET {', '.join(updates)} WHERE id = :id"
        db.execute(text(sql), params)
        db.commit()

    return {"code": 0, "message": "议程项更新成功"}


@router.delete("/agendas/{agenda_id}")
async def delete_agenda(
    agenda_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """删除议程项（CASCADE 删除关联的 agenda_files）"""
    logger.info(f"删除议程项, agenda_id={agenda_id}")
    existing = db.execute(
        text("SELECT id FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="议程项不存在")

    db.execute(text("DELETE FROM agenda_items WHERE id = :id"), {"id": agenda_id})
    db.commit()
    return {"code": 0, "message": "议程项删除成功"}


@router.put("/agendas/{agenda_id}/status")
async def update_agenda_status(
    agenda_id: str,
    body: AgendaStatusUpdate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """更新议程状态"""
    logger.info(f"更新议程状态, agenda_id={agenda_id}, status={body.status}")
    existing = db.execute(
        text("SELECT id FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="议程项不存在")

    db.execute(
        text("UPDATE agenda_items SET status = :status WHERE id = :id"),
        {"status": body.status, "id": agenda_id},
    )
    db.commit()
    return {"code": 0, "message": "议程状态更新成功"}


# ==================== 议程文件管理 ====================

@router.get("/agendas/{agenda_id}/files")
async def list_agenda_files(
    agenda_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取议程关联的文件列表"""
    logger.info(f"获取议程文件列表, agenda_id={agenda_id}")
    result = db.execute(
        text(
            "SELECT f.id, f.name, f.original_name, f.size, f.type, f.file_path, "
            "f.folder_id, f.meeting_id, f.category, f.uploader, f.upload_date, f.file_type "
            "FROM files f "
            "INNER JOIN agenda_files af ON f.id = af.file_id "
            "WHERE af.agenda_id = :agenda_id"
        ),
        {"agenda_id": agenda_id},
    ).fetchall()

    files = []
    for row in result:
        files.append({
            "id": row[0],
            "name": row[1],
            "original_name": row[2],
            "size": row[3],
            "type": row[4],
            "file_path": row[5],
            "folder_id": row[6],
            "meeting_id": row[7],
            "category": row[8],
            "uploader": row[9],
            "upload_date": str(row[10]) if row[10] else None,
            "file_type": row[11],
        })
    return {"code": 0, "data": files}


@router.post("/agendas/{agenda_id}/files")
async def upload_agenda_file(
    agenda_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """上传文件并关联到议程"""
    logger.info(f"上传议程文件, agenda_id={agenda_id}, filename={file.filename}")

    # 检查议程是否存在
    existing = db.execute(
        text("SELECT id, meeting_id FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="议程项不存在")

    meeting_id = existing[1]

    # 保存文件到磁盘
    file_ext = os.path.splitext(file.filename)[1] if file.filename else ""
    saved_name = f"{uuid.uuid4().hex}{file_ext}"
    file_save_path = os.path.join(UPLOAD_DIR, saved_name)
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    with open(file_save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = os.path.getsize(file_save_path)

    # 写入 files 表
    upload_date = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    db.execute(
        text(
            "INSERT INTO files (name, original_name, size, type, file_path, "
            "folder_id, meeting_id, category, uploader, upload_date, file_type) "
            "VALUES (:name, :original_name, :size, :type, :file_path, "
            ":folder_id, :meeting_id, :category, :uploader, :upload_date, :file_type)"
        ),
        {
            "name": saved_name,
            "original_name": file.filename,
            "size": file_size,
            "type": file.content_type or "application/octet-stream",
            "file_path": file_save_path,
            "folder_id": None,
            "meeting_id": meeting_id,
            "category": "议程文件",
            "uploader": current_user.get("name", current_user.get("account")),
            "upload_date": upload_date,
            "file_type": "agenda",
        },
    )
    result = db.execute(text("SELECT LAST_INSERT_ID()")).fetchone()
    file_id = result[0]

    # 写入 agenda_files 关联表
    db.execute(
        text("INSERT INTO agenda_files (agenda_id, file_id) VALUES (:agenda_id, :file_id)"),
        {"agenda_id": agenda_id, "file_id": file_id},
    )

    db.commit()
    return {
        "code": 0,
        "data": {
            "id": file_id,
            "name": saved_name,
            "original_name": file.filename,
            "size": file_size,
        },
        "message": "文件上传成功",
    }


@router.delete("/agendas/{agenda_id}/files/{file_id}")
async def remove_agenda_file(
    agenda_id: str,
    file_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """从议程中移除文件关联（不删除 files 表中的文件记录和磁盘文件）"""
    logger.info(f"移除议程文件关联, agenda_id={agenda_id}, file_id={file_id}")

    # 检查关联是否存在
    existing = db.execute(
        text("SELECT id FROM agenda_files WHERE agenda_id = :agenda_id AND file_id = :file_id"),
        {"agenda_id": agenda_id, "file_id": file_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="文件关联不存在")

    db.execute(
        text("DELETE FROM agenda_files WHERE agenda_id = :agenda_id AND file_id = :file_id"),
        {"agenda_id": agenda_id, "file_id": file_id},
    )
    db.commit()
    return {"code": 0, "message": "文件关联已移除"}


# ==================== 会议文件管理 ====================

@router.get("/meetings/{meeting_id}/files")
async def list_meeting_files(
    meeting_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取会议的所有文件（来自所有议程）"""
    logger.info(f"获取会议所有文件, meeting_id={meeting_id}")
    result = db.execute(
        text(
            "SELECT f.id, f.name, f.original_name, f.size, f.type, f.file_path, "
            "f.folder_id, f.meeting_id, f.category, f.uploader, f.upload_date, f.file_type, "
            "af.agenda_id, ai.title as agenda_title "
            "FROM files f "
            "INNER JOIN agenda_files af ON f.id = af.file_id "
            "INNER JOIN agenda_items ai ON af.agenda_id = ai.id "
            "WHERE f.meeting_id = :meeting_id ORDER BY f.upload_date DESC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    files = []
    for row in result:
        files.append({
            "id": row[0],
            "name": row[1],
            "original_name": row[2],
            "size": row[3],
            "type": row[4],
            "file_path": row[5],
            "folder_id": row[6],
            "meeting_id": row[7],
            "category": row[8],
            "uploader": row[9],
            "upload_date": str(row[10]) if row[10] else None,
            "file_type": row[11],
            "agenda_id": row[12],
            "agenda_title": row[13],
        })
    return {"code": 0, "data": files}


@router.post("/meetings/{meeting_id}/files/batch-distribute")
async def batch_distribute_files(
    meeting_id: str,
    body: BatchDistributeRequest,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """批量分发文件给指定人员"""
    logger.info(
        f"批量分发文件, meeting_id={meeting_id}, files={body.file_ids}, persons={body.person_ids}"
    )

    if not body.file_ids or not body.person_ids:
        raise HTTPException(status_code=400, detail="file_ids 和 person_ids 不能为空")

    # 验证文件是否属于该会议
    for file_id in body.file_ids:
        file_record = db.execute(
            text("SELECT id FROM files WHERE id = :file_id AND meeting_id = :meeting_id"),
            {"file_id": file_id, "meeting_id": meeting_id},
        ).fetchone()
        if not file_record:
            raise HTTPException(status_code=404, detail=f"文件 {file_id} 不存在或不属于该会议")

    # 创建分发记录
    count = 0
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for file_id in body.file_ids:
        for person_id in body.person_ids:
            # 检查是否已存在
            existing = db.execute(
                text(
                    "SELECT id FROM file_distributions "
                    "WHERE file_id = :file_id AND person_id = :person_id AND meeting_id = :meeting_id"
                ),
                {"file_id": file_id, "person_id": person_id, "meeting_id": meeting_id},
            ).fetchone()
            if not existing:
                db.execute(
                    text(
                        "INSERT INTO file_distributions (file_id, person_id, meeting_id, read_status) "
                        "VALUES (:file_id, :person_id, :meeting_id, :read_status)"
                    ),
                    {
                        "file_id": file_id,
                        "person_id": person_id,
                        "meeting_id": meeting_id,
                        "read_status": "未读",
                    },
                )
                count += 1

    db.commit()
    return {"code": 0, "message": f"成功分发 {count} 条文件记录", "data": {"count": count}}


@router.post("/meetings/{meeting_id}/files/destroy")
async def destroy_files(
    meeting_id: str,
    body: DestroyRequest,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """一键销毁文件"""
    logger.info(f"一键销毁, meeting_id={meeting_id}, mode={body.mode}")

    if body.mode == "files":
        # 仅删除文件分发记录
        result = db.execute(
            text("DELETE FROM file_distributions WHERE meeting_id = :meeting_id"),
            {"meeting_id": meeting_id},
        )
        db.commit()
        return {"code": 0, "message": "文件分发记录已清除", "data": {"deleted_count": result.rowcount}}

    elif body.mode == "all":
        # 删除议程关联文件和议程项
        # 获取该会议下所有议程的议程-文件关联
        agenda_file_ids = db.execute(
            text(
                "SELECT af.id FROM agenda_files af "
                "INNER JOIN agenda_items ai ON af.agenda_id = ai.id "
                "WHERE ai.meeting_id = :meeting_id"
            ),
            {"meeting_id": meeting_id},
        ).fetchall()

        # 删除 agenda_files
        db.execute(
            text(
                "DELETE af FROM agenda_files af "
                "INNER JOIN agenda_items ai ON af.agenda_id = ai.id "
                "WHERE ai.meeting_id = :meeting_id"
            ),
            {"meeting_id": meeting_id},
        )

        # 删除 file_distributions
        db.execute(
            text("DELETE FROM file_distributions WHERE meeting_id = :meeting_id"),
            {"meeting_id": meeting_id},
        )

        # 删除议程项
        result = db.execute(
            text("DELETE FROM agenda_items WHERE meeting_id = :meeting_id"),
            {"meeting_id": meeting_id},
        )

        db.commit()
        return {
            "code": 0,
            "message": "会议议程项及关联文件已全部销毁",
            "data": {"deleted_agendas": result.rowcount, "deleted_file_links": len(agenda_file_ids)},
        }

    else:
        raise HTTPException(status_code=400, detail="无效的 mode 参数，必须为 'files' 或 'all'")


# ==================== 会议日程管理 ====================

@router.get("/meetings/{meeting_id}/schedules")
async def list_schedules(
    meeting_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取会议日程列表"""
    logger.info(f"获取会议日程列表, meeting_id={meeting_id}")
    result = db.execute(
        text(
            "SELECT id, meeting_id, title, time_range, content, created_at, updated_at "
            "FROM meeting_schedules WHERE meeting_id = :meeting_id ORDER BY created_at ASC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    schedules = []
    for row in result:
        schedules.append({
            "id": row[0],
            "meeting_id": row[1],
            "title": row[2],
            "time_range": row[3],
            "content": row[4],
            "created_at": str(row[5]) if row[5] else None,
            "updated_at": str(row[6]) if row[6] else None,
        })
    return {"code": 0, "data": schedules}


@router.post("/meetings/{meeting_id}/schedules")
async def create_schedule(
    meeting_id: str,
    schedule: ScheduleCreate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """添加会议日程项"""
    logger.info(f"添加会议日程, meeting_id={meeting_id}, title={schedule.title}")
    db.execute(
        text(
            "INSERT INTO meeting_schedules (meeting_id, title, time_range, content) "
            "VALUES (:meeting_id, :title, :time_range, :content)"
        ),
        {
            "meeting_id": meeting_id,
            "title": schedule.title,
            "time_range": schedule.time_range,
            "content": schedule.content,
        },
    )
    db.commit()
    result = db.execute(text("SELECT LAST_INSERT_ID()")).fetchone()
    schedule_id = result[0]
    return {"code": 0, "data": {"id": schedule_id}, "message": "日程项创建成功"}


@router.put("/schedules/{schedule_id}")
async def update_schedule(
    schedule_id: str,
    schedule: ScheduleUpdate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """更新会议日程项"""
    logger.info(f"更新会议日程, schedule_id={schedule_id}")

    existing = db.execute(
        text("SELECT id FROM meeting_schedules WHERE id = :id"),
        {"id": schedule_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="日程项不存在")

    updates = []
    params = {"id": schedule_id}
    if schedule.title is not None:
        updates.append("title = :title")
        params["title"] = schedule.title
    if schedule.time_range is not None:
        updates.append("time_range = :time_range")
        params["time_range"] = schedule.time_range
    if schedule.content is not None:
        updates.append("content = :content")
        params["content"] = schedule.content

    if updates:
        updates.append("updated_at = :updated_at")
        params["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        sql = f"UPDATE meeting_schedules SET {', '.join(updates)} WHERE id = :id"
        db.execute(text(sql), params)
        db.commit()

    return {"code": 0, "message": "日程项更新成功"}


@router.delete("/schedules/{schedule_id}")
async def delete_schedule(
    schedule_id: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """删除会议日程项"""
    logger.info(f"删除会议日程, schedule_id={schedule_id}")

    existing = db.execute(
        text("SELECT id FROM meeting_schedules WHERE id = :id"),
        {"id": schedule_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="日程项不存在")

    db.execute(text("DELETE FROM meeting_schedules WHERE id = :id"), {"id": schedule_id})
    db.commit()
    return {"code": 0, "message": "日程项删除成功"}
