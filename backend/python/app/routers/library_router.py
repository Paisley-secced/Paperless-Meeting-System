"""
文库管理路由
"""
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin
import os
import uuid
import shutil

router = APIRouter(tags=["文库管理"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")

# 确保上传目录存在
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _folder_row_to_dict(row) -> dict:
    """将文件夹行转换为字典"""
    keys = ["id", "name", "parent_id", "year"]
    d = dict(zip(keys, row))
    return d


def _file_row_to_dict(row) -> dict:
    """将文件行转换为字典"""
    keys = [
        "id", "name", "original_name", "size", "type",
        "file_path", "folder_id", "uploader", "upload_date", "file_type",
    ]
    d = dict(zip(keys, row))
    if d.get("upload_date") and isinstance(d["upload_date"], datetime):
        d["upload_date"] = d["upload_date"].isoformat()
    return d


# ========== 文件夹管理 ==========

@router.get("/app/library/folders", summary="获取文件夹列表")
def list_folders(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取所有文件夹，返回扁平列表，包含每个文件夹下的文件数量"""
    folders_sql = "SELECT id, name, parent_id, year FROM folders ORDER BY id ASC"
    folders = db.execute(text(folders_sql)).fetchall()

    result = []
    for f in folders:
        folder_dict = _folder_row_to_dict(f)
        # 统计该文件夹下的文件数量
        count_row = db.execute(
            text("SELECT COUNT(*) FROM files WHERE folder_id = :folder_id"),
            {"folder_id": f[0]},
        ).fetchone()
        folder_dict["file_count"] = count_row[0] if count_row else 0
        result.append(folder_dict)

    return {"code": 0, "data": result}


@router.post("/app/library/folders", summary="创建文件夹")
def create_folder(
    name: str = Form(..., description="文件夹名称"),
    parent_id: Optional[int] = Form(None, description="父文件夹ID"),
    year: Optional[int] = Form(None, description="年份"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """创建文件夹"""
    # 如果指定了父文件夹，检查父文件夹是否存在
    if parent_id is not None:
        parent = db.execute(
            text("SELECT id FROM folders WHERE id = :id"),
            {"id": parent_id},
        ).fetchone()
        if not parent:
            raise HTTPException(status_code=404, detail="父文件夹不存在")

    sql = (
        "INSERT INTO folders (name, parent_id, year) "
        "VALUES (:name, :parent_id, :year)"
    )
    params = {
        "name": name,
        "parent_id": parent_id,
        "year": year,
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    row = db.execute(
        text("SELECT id, name, parent_id, year FROM folders WHERE id = :id"),
        {"id": new_id},
    ).fetchone()
    return {"code": 0, "data": _folder_row_to_dict(row)}


@router.put("/app/library/folders/{folder_id}", summary="更新文件夹")
def update_folder(
    folder_id: int,
    name: str = Form(..., description="文件夹名称"),
    parent_id: Optional[int] = Form(None, description="父文件夹ID"),
    year: Optional[int] = Form(None, description="年份"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """更新文件夹"""
    existing = db.execute(
        text("SELECT id FROM folders WHERE id = :id"),
        {"id": folder_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="文件夹不存在")

    # 如果指定了父文件夹，检查父文件夹是否存在
    if parent_id is not None:
        parent = db.execute(
            text("SELECT id FROM folders WHERE id = :id"),
            {"id": parent_id},
        ).fetchone()
        if not parent:
            raise HTTPException(status_code=404, detail="父文件夹不存在")

    sql = (
        "UPDATE folders SET name = :name, parent_id = :parent_id, year = :year "
        "WHERE id = :id"
    )
    params = {
        "name": name,
        "parent_id": parent_id,
        "year": year,
        "id": folder_id,
    }
    db.execute(text(sql), params)
    db.commit()

    row = db.execute(
        text("SELECT id, name, parent_id, year FROM folders WHERE id = :id"),
        {"id": folder_id},
    ).fetchone()
    return {"code": 0, "data": _folder_row_to_dict(row)}


@router.delete("/app/library/folders/{folder_id}", summary="删除文件夹")
def delete_folder(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """删除文件夹及所有子文件"""
    existing = db.execute(
        text("SELECT id FROM folders WHERE id = :id"),
        {"id": folder_id},
    ).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="文件夹不存在")

    # 查询该文件夹下所有文件，从磁盘删除
    files = db.execute(
        text("SELECT id, file_path FROM files WHERE folder_id = :folder_id"),
        {"folder_id": folder_id},
    ).fetchall()

    for f in files:
        file_path = f[1]
        if file_path and os.path.isfile(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass  # 删除文件失败不阻塞流程

    # 删除文件分发记录
    if files:
        file_ids = [f[0] for f in files]
        placeholders = ",".join([f":fid_{i}" for i in range(len(file_ids))])
        params = {f"fid_{i}": file_ids[i] for i in range(len(file_ids))}
        db.execute(text(f"DELETE FROM file_annotations WHERE file_id IN ({placeholders})"), params)
        db.execute(text(f"DELETE FROM file_distributions WHERE file_id IN ({placeholders})"), params)

    # 删除文件记录
    db.execute(text("DELETE FROM files WHERE folder_id = :folder_id"), {"folder_id": folder_id})
    # 删除文件夹
    db.execute(text("DELETE FROM folders WHERE id = :id"), {"id": folder_id})
    db.commit()

    return {"code": 0, "message": "删除成功"}


# ========== 文件管理 ==========

@router.get("/app/library/files", summary="获取文件列表")
def list_files(
    folder_id: Optional[int] = Query(None, description="按文件夹ID筛选"),
    name: Optional[str] = Query(None, description="按文件名搜索"),
    year: Optional[int] = Query(None, description="按年份筛选"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取文件列表，支持按文件夹、文件名、年份筛选"""
    conditions = ["1=1"]
    params: dict = {}

    if folder_id is not None:
        conditions.append("folder_id = :folder_id")
        params["folder_id"] = folder_id
    if name:
        conditions.append("name LIKE :name")
        params["name"] = f"%{name}%"
    if year is not None:
        conditions.append("YEAR(upload_date) = :year")
        params["year"] = year

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, name, original_name, size, type, file_path, folder_id, "
        "uploader, upload_date, file_type "
        "FROM files "
        f"WHERE {where} "
        "ORDER BY upload_date DESC"
    )
    rows = db.execute(text(sql), params).fetchall()
    return {"code": 0, "data": [_file_row_to_dict(r) for r in rows]}


@router.post("/app/library/files", summary="上传文库文件")
async def upload_file(
    file: UploadFile = File(...),
    folder_id: Optional[int] = Form(None, description="所属文件夹ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """上传文件到文库"""
    # 检查文件夹是否存在
    if folder_id is not None:
        folder = db.execute(
            text("SELECT id FROM folders WHERE id = :id"),
            {"id": folder_id},
        ).fetchone()
        if not folder:
            raise HTTPException(status_code=404, detail="文件夹不存在")

    # 生成唯一文件名，保存到 uploads/ 目录
    ext = os.path.splitext(file.filename)[1] if file.filename else ""
    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    # 写入文件到磁盘
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 获取文件信息
    file_size = os.path.getsize(file_path)
    file_type = os.path.splitext(file.filename)[1].lstrip(".") if file.filename else ""
    now = datetime.now()

    sql = (
        "INSERT INTO files (name, original_name, size, type, file_path, "
        "folder_id, uploader, upload_date, file_type) "
        "VALUES (:name, :original_name, :size, :type, :file_path, "
        ":folder_id, :uploader, :upload_date, :file_type)"
    )
    params = {
        "name": file.filename,
        "original_name": file.filename,
        "size": file_size,
        "type": file_type,
        "file_path": file_path,
        "folder_id": folder_id,
        "uploader": current_user.get("name", ""),
        "upload_date": now,
        "file_type": "文库文件",
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    row = db.execute(
        text(
            "SELECT id, name, original_name, size, type, file_path, folder_id, "
            "uploader, upload_date, file_type FROM files WHERE id = :id"
        ),
        {"id": new_id},
    ).fetchone()
    return {"code": 0, "data": _file_row_to_dict(row)}


@router.delete("/app/library/files/{file_id}", summary="删除文库文件")
def delete_file(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """删除文件，从磁盘和数据库移除"""
    row = db.execute(
        text("SELECT id, file_path FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="文件不存在")

    # 从磁盘删除
    file_path = row[1]
    if file_path and os.path.isfile(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    # 删除关联的分发记录和批注
    db.execute(text("DELETE FROM file_annotations WHERE file_id = :id"), {"id": file_id})
    db.execute(text("DELETE FROM file_distributions WHERE file_id = :id"), {"id": file_id})
    # 删除文件记录
    db.execute(text("DELETE FROM files WHERE id = :id"), {"id": file_id})
    db.commit()

    return {"code": 0, "message": "删除成功"}


# ========== 文件分发 ==========

@router.post("/app/library/files/{file_id}/distribute", summary="分发文件")
def distribute_file(
    file_id: int,
    person_ids: List[int] = Form(..., description="分发人员ID列表"),
    meeting_id: Optional[int] = Form(None, description="关联会议ID"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """将文件分发给指定人员"""
    # 检查文件是否存在
    file_row = db.execute(
        text("SELECT id FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file_row:
        raise HTTPException(status_code=404, detail="文件不存在")

    # 为每个人员创建分发记录
    now = datetime.now().isoformat(sep=" ", timespec="seconds")
    created_count = 0
    for person_id in person_ids:
        # 检查是否已存在分发记录
        existing = db.execute(
            text(
                "SELECT id FROM file_distributions "
                "WHERE file_id = :file_id AND person_id = :person_id "
                "AND (meeting_id = :meeting_id OR (:meeting_id IS NULL AND meeting_id IS NULL))"
            ),
            {"file_id": file_id, "person_id": person_id, "meeting_id": meeting_id},
        ).fetchone()
        if existing:
            continue  # 已分发则跳过

        db.execute(
            text(
                "INSERT INTO file_distributions (file_id, person_id, meeting_id, read_status) "
                "VALUES (:file_id, :person_id, :meeting_id, '未读')"
            ),
            {"file_id": file_id, "person_id": person_id, "meeting_id": meeting_id},
        )
        created_count += 1

    db.commit()
    return {"code": 0, "message": f"分发成功，共分发 {created_count} 人"}


# ========== 文件批注 ==========

@router.get("/app/library/files/{file_id}/annotations", summary="获取文件批注")
def get_annotations(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取文件的批注列表（手写标记与笔记）"""
    # 检查文件是否存在
    file_row = db.execute(
        text("SELECT id FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file_row:
        raise HTTPException(status_code=404, detail="文件不存在")

    rows = db.execute(
        text(
            "SELECT id, file_id, person_id, person_name, type, content, page, position_data "
            "FROM file_annotations WHERE file_id = :file_id "
            "ORDER BY id ASC"
        ),
        {"file_id": file_id},
    ).fetchall()

    keys = ["id", "file_id", "person_id", "person_name", "type", "content", "page", "position_data"]
    annotations = [dict(zip(keys, row)) for row in rows]
    return {"code": 0, "data": annotations}


@router.get("/app/library/files/{file_id}/annotations/export", summary="导出文件批注")
def export_annotations(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """导出文件的所有批注"""
    # 检查文件是否存在
    file_row = db.execute(
        text("SELECT id, name, original_name FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file_row:
        raise HTTPException(status_code=404, detail="文件不存在")

    rows = db.execute(
        text(
            "SELECT id, file_id, person_id, person_name, type, content, page, position_data "
            "FROM file_annotations WHERE file_id = :file_id "
            "ORDER BY id ASC"
        ),
        {"file_id": file_id},
    ).fetchall()

    keys = ["id", "file_id", "person_id", "person_name", "type", "content", "page", "position_data"]
    annotations = [dict(zip(keys, row)) for row in rows]

    return {
        "code": 0,
        "data": {
            "file_name": file_row[1],
            "original_name": file_row[2],
            "annotations": annotations,
            "total": len(annotations),
        },
    }
