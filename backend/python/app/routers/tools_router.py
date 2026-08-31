"""
工具管理路由 - 应用工具 & 白板工具
"""
import os
import uuid
import shutil
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import get_db
from app.middleware import get_current_admin
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form

router = APIRouter(tags=["工具管理"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


# ==================== 应用工具 ====================

@router.get("/apps")
def list_apps(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    """列出所有应用工具"""
    result = db.execute(text("SELECT id, name, icon, package_name, download_url FROM app_tools ORDER BY id DESC")).fetchall()
    apps = []
    for row in result:
        apps.append({
            "id": row[0],
            "name": row[1],
            "icon": row[2],
            "package_name": row[3],
            "download_url": row[4],
        })
    return {"code": 0, "data": apps}


@router.post("/apps")
def add_app(
    name: str = Form(...),
    icon: str = Form(""),
    package_name: str = Form(...),
    download_url: str = Form(""),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """添加应用工具"""
    db.execute(
        text("INSERT INTO app_tools (name, icon, package_name, download_url) VALUES (:name, :icon, :package_name, :download_url)"),
        {"name": name, "icon": icon, "package_name": package_name, "download_url": download_url},
    )
    db.commit()
    return {"code": 0, "message": "添加成功"}


@router.put("/apps/{tool_id}")
def update_app(
    tool_id: int,
    name: str = Form(...),
    icon: str = Form(""),
    package_name: str = Form(...),
    download_url: str = Form(""),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """更新应用工具"""
    existing = db.execute(text("SELECT id FROM app_tools WHERE id = :id"), {"id": tool_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="应用工具不存在")
    db.execute(
        text("UPDATE app_tools SET name=:name, icon=:icon, package_name=:package_name, download_url=:download_url WHERE id=:id"),
        {"name": name, "icon": icon, "package_name": package_name, "download_url": download_url, "id": tool_id},
    )
    db.commit()
    return {"code": 0, "message": "更新成功"}


@router.delete("/apps/{tool_id}")
def delete_app(tool_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    """删除单个应用工具"""
    existing = db.execute(text("SELECT id FROM app_tools WHERE id = :id"), {"id": tool_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="应用工具不存在")
    db.execute(text("DELETE FROM app_tools WHERE id = :id"), {"id": tool_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/apps/batch-delete")
def batch_delete_apps(ids: list[int], db: Session = Depends(get_db), _=Depends(get_current_admin)):
    """批量删除应用工具"""
    if not ids:
        raise HTTPException(status_code=400, detail="请提供要删除的应用ID列表")
    db.execute(text("DELETE FROM app_tools WHERE id IN :ids"), {"ids": tuple(ids)})
    db.commit()
    return {"code": 0, "message": f"已删除 {len(ids)} 个应用"}


# ==================== 白板工具 ====================

@router.get("/whiteboards")
def list_whiteboards(
    search: str = Query("", description="按标题搜索"),
    year: str = Query("", description="按年份筛选"),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """列出白板列表，支持搜索和年份筛选"""
    sql = "SELECT id, title, file_path, original_name, size, icon, year, collaborators FROM whiteboards WHERE 1=1"
    params = {}
    if search:
        sql += " AND title LIKE :search"
        params["search"] = f"%{search}%"
    if year:
        sql += " AND year = :year"
        params["year"] = year
    sql += " ORDER BY id DESC"
    result = db.execute(text(sql), params).fetchall()
    whiteboards = []
    for row in result:
        whiteboards.append({
            "id": row[0],
            "title": row[1],
            "file_path": row[2],
            "original_name": row[3],
            "size": row[4],
            "icon": row[5],
            "year": row[6],
            "collaborators": row[7],
        })
    return {"code": 0, "data": whiteboards}


@router.post("/whiteboards")
async def upload_whiteboard(
    title: str = Form(...),
    icon: str = Form(""),
    year: str = Form(...),
    file: UploadFile = File(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """上传白板文件"""
    file_path = ""
    original_name = ""
    size = 0
    if file and file.filename:
        original_name = file.filename
        ext = os.path.splitext(original_name)[1] or ""
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        file_path = os.path.join(UPLOAD_DIR, safe_filename)
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)
        size = len(content)
        # 同步写入 files 表
        db.execute(
            text("INSERT INTO files (name, file_path, size, type, created_at) VALUES (:name, :path, :size, :type, NOW())"),
            {"name": safe_filename, "path": file_path, "size": size, "type": ext.lstrip(".")},
        )

    db.execute(
        text("INSERT INTO whiteboards (title, file_path, original_name, size, icon, year, collaborators) VALUES (:title, :file_path, :original_name, :size, :icon, :year, :collaborators)"),
        {"title": title, "file_path": file_path, "original_name": original_name, "size": size, "icon": icon, "year": year, "collaborators": ""},
    )
    db.commit()
    return {"code": 0, "message": "上传成功"}


@router.put("/whiteboards/{wb_id}")
async def update_whiteboard(
    wb_id: int,
    title: str = Form(...),
    icon: str = Form(""),
    year: str = Form(...),
    file: UploadFile = File(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """更新白板信息"""
    existing = db.execute(text("SELECT id, file_path FROM whiteboards WHERE id = :id"), {"id": wb_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="白板不存在")

    file_path = existing[1]
    original_name = None
    size = None

    if file and file.filename:
        # 删除旧文件
        old_path = existing[1]
        if old_path and os.path.exists(old_path):
            os.remove(old_path)
        original_name = file.filename
        ext = os.path.splitext(original_name)[1] or ""
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        file_path = os.path.join(UPLOAD_DIR, safe_filename)
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)
        size = len(content)
        # 同步写入 files 表
        db.execute(
            text("INSERT INTO files (name, file_path, size, type, created_at) VALUES (:name, :path, :size, :type, NOW())"),
            {"name": safe_filename, "path": file_path, "size": size, "type": ext.lstrip(".")},
        )

    if original_name is not None and size is not None:
        db.execute(
            text("UPDATE whiteboards SET title=:title, file_path=:file_path, original_name=:original_name, size=:size, icon=:icon, year=:year WHERE id=:id"),
            {"title": title, "file_path": file_path, "original_name": original_name, "size": size, "icon": icon, "year": year, "id": wb_id},
        )
    else:
        db.execute(
            text("UPDATE whiteboards SET title=:title, icon=:icon, year=:year WHERE id=:id"),
            {"title": title, "icon": icon, "year": year, "id": wb_id},
        )
    db.commit()
    return {"code": 0, "message": "更新成功"}


@router.delete("/whiteboards/{wb_id}")
def delete_whiteboard(wb_id: int, db: Session = Depends(get_db), _=Depends(get_current_admin)):
    """删除白板"""
    existing = db.execute(text("SELECT id, file_path FROM whiteboards WHERE id = :id"), {"id": wb_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="白板不存在")
    # 删除文件
    old_path = existing[1]
    if old_path and os.path.exists(old_path):
        os.remove(old_path)
    db.execute(text("DELETE FROM whiteboards WHERE id = :id"), {"id": wb_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/whiteboards/{wb_id}/invite")
def invite_collaborators(
    wb_id: int,
    person_ids: list[int],
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """邀请协作人员"""
    existing = db.execute(text("SELECT id, collaborators FROM whiteboards WHERE id = :id"), {"id": wb_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="白板不存在")

    current_collaborators_str = existing[1] or ""
    current_ids = set()
    if current_collaborators_str:
        current_ids = set(current_collaborators_str.split(","))
    current_ids.update(str(pid) for pid in person_ids)
    new_collaborators = ",".join(current_ids)

    db.execute(
        text("UPDATE whiteboards SET collaborators=:collaborators WHERE id=:id"),
        {"collaborators": new_collaborators, "id": wb_id},
    )
    db.commit()
    return {"code": 0, "message": "邀请成功"}
