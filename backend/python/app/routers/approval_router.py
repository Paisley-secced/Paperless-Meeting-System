"""
签批管理路由
"""
from datetime import datetime
from typing import Optional, List
import json
import os
import uuid
import shutil

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

router = APIRouter(tags=["签批管理"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")

# 确保上传目录存在
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _approval_row_to_dict(row) -> dict:
    """将签批文档行转换为字典"""
    keys = [
        "id", "name", "file_path", "original_name", "size",
        "sender_id", "sender_name", "receiver_ids", "status",
        "annotations", "notes",
    ]
    d = dict(zip(keys, row))
    # 解析 JSON 字段
    if isinstance(d.get("annotations"), str):
        try:
            d["annotations"] = json.loads(d["annotations"])
        except (json.JSONDecodeError, TypeError):
            d["annotations"] = []
    if d.get("annotations") is None:
        d["annotations"] = []
    # 解析 receiver_ids
    if isinstance(d.get("receiver_ids"), str) and d["receiver_ids"]:
        d["receiver_ids"] = [int(x) for x in d["receiver_ids"].split(",") if x]
    else:
        d["receiver_ids"] = []
    return d


def _forward_row_to_dict(row) -> dict:
    """将转发记录行转换为字典"""
    keys = ["id", "approval_id", "from_person_id", "from_name", "to_person_ids", "to_names"]
    d = dict(zip(keys, row))
    if isinstance(d.get("to_person_ids"), str) and d["to_person_ids"]:
        d["to_person_ids"] = [int(x) for x in d["to_person_ids"].split(",") if x]
    else:
        d["to_person_ids"] = []
    return d


# ========== 签批列表 ==========

@router.get("/app/approval/received", summary="收到的签批")
def list_received_approvals(
    name: Optional[str] = Query(None, description="按文档名称搜索"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取当前用户收到的签批文档列表"""
    user_id = current_user["id"]

    rows = db.execute(
        text(
            "SELECT id, name, file_path, original_name, size, "
            "sender_id, sender_name, receiver_ids, status, "
            "annotations, notes "
            "FROM approval_docs "
            "ORDER BY id DESC"
        )
    ).fetchall()

    result = []
    for row in rows:
        doc = _approval_row_to_dict(row)
        # 过滤：receiver_ids 包含当前用户
        if user_id not in doc.get("receiver_ids", []):
            continue
        # 按名称搜索
        if name and name not in doc.get("name", "") and name not in (doc.get("original_name") or ""):
            continue
        result.append(doc)

    return {"code": 0, "data": result}


@router.get("/app/approval/sent", summary="发出的签批")
def list_sent_approvals(
    name: Optional[str] = Query(None, description="按文档名称搜索"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取当前用户发出的签批文档列表"""
    user_id = current_user["id"]

    conditions = ["sender_id = :sender_id"]
    params: dict = {"sender_id": user_id}

    if name:
        conditions.append("(name LIKE :name OR original_name LIKE :name)")
        params["name"] = f"%{name}%"

    where = " AND ".join(conditions)
    sql = (
        "SELECT id, name, file_path, original_name, size, "
        "sender_id, sender_name, receiver_ids, status, "
        "annotations, notes "
        "FROM approval_docs "
        f"WHERE {where} "
        "ORDER BY id DESC"
    )
    rows = db.execute(text(sql), params).fetchall()
    return {"code": 0, "data": [_approval_row_to_dict(r) for r in rows]}


# ========== 上传签批文档 ==========

@router.post("/app/approval/upload", summary="上传签批文档")
async def upload_approval(
    file: UploadFile = File(...),
    name: str = Form(..., description="文档名称"),
    receiver_ids: str = Form(..., description="接收人ID列表，逗号分隔"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """上传文件并创建签批文档"""
    # 生成唯一文件名，保存到 uploads/ 目录
    ext = os.path.splitext(file.filename)[1] if file.filename else ""
    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    # 写入文件到磁盘
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 获取文件大小
    file_size = os.path.getsize(file_path)

    # 解析接收人ID列表
    try:
        receiver_id_list = [int(x.strip()) for x in receiver_ids.split(",") if x.strip()]
    except ValueError:
        raise HTTPException(status_code=400, detail="接收人ID格式错误，应为逗号分隔的数字列表")

    sql = (
        "INSERT INTO approval_docs (name, file_path, original_name, size, "
        "sender_id, sender_name, receiver_ids, status, annotations, notes) "
        "VALUES (:name, :file_path, :original_name, :size, "
        ":sender_id, :sender_name, :receiver_ids, '待签批', :annotations, :notes)"
    )
    params = {
        "name": name,
        "file_path": file_path,
        "original_name": file.filename,
        "size": file_size,
        "sender_id": current_user["id"],
        "sender_name": current_user.get("name", ""),
        "receiver_ids": receiver_ids,
        "annotations": json.dumps([]),
        "notes": "",
    }
    result = db.execute(text(sql), params)
    db.commit()

    new_id = result.lastrowid
    row = db.execute(
        text(
            "SELECT id, name, file_path, original_name, size, "
            "sender_id, sender_name, receiver_ids, status, "
            "annotations, notes FROM approval_docs WHERE id = :id"
        ),
        {"id": new_id},
    ).fetchone()
    return {"code": 0, "data": _approval_row_to_dict(row)}


# ========== 签批详情 ==========

@router.get("/app/approval/{approval_id}", summary="获取签批详情")
def get_approval(
    approval_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取签批文档详情，包括所有批注和笔记"""
    row = db.execute(
        text(
            "SELECT id, name, file_path, original_name, size, "
            "sender_id, sender_name, receiver_ids, status, "
            "annotations, notes FROM approval_docs WHERE id = :id"
        ),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    return {"code": 0, "data": _approval_row_to_dict(row)}


# ========== 签批标注 ==========

@router.put("/app/approval/{approval_id}/annotate", summary="添加签批批注")
def annotate_approval(
    approval_id: int,
    annotations: Optional[str] = Form(None, description="批注JSON数据"),
    notes: Optional[str] = Form(None, description="文字批注内容"),
    status: Optional[str] = Form(None, description="签批状态: 待签批/已签批"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """为签批文档添加批注或笔记"""
    row = db.execute(
        text(
            "SELECT id, annotations, notes, status FROM approval_docs WHERE id = :id"
        ),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    # 更新 annotations
    new_annotations = annotations
    if annotations is None:
        new_annotations = row[1]  # 保持原有的 annotations

    # 更新 notes
    new_notes = notes
    if notes is None:
        new_notes = row[2] or ""

    # 更新 status
    new_status = status
    if status is None:
        new_status = row[3]

    if status is not None and status not in ("待签批", "已签批"):
        raise HTTPException(status_code=400, detail="无效的签批状态，可选值: 待签批/已签批")

    db.execute(
        text(
            "UPDATE approval_docs SET annotations = :annotations, notes = :notes, "
            "status = :status WHERE id = :id"
        ),
        {
            "annotations": new_annotations,
            "notes": new_notes,
            "status": new_status,
            "id": approval_id,
        },
    )
    db.commit()

    # 返回更新后的记录
    updated = db.execute(
        text(
            "SELECT id, name, file_path, original_name, size, "
            "sender_id, sender_name, receiver_ids, status, "
            "annotations, notes FROM approval_docs WHERE id = :id"
        ),
        {"id": approval_id},
    ).fetchone()
    return {"code": 0, "data": _approval_row_to_dict(updated)}


# ========== 签批转发 ==========

@router.post("/app/approval/{approval_id}/forward", summary="转发签批")
def forward_approval(
    approval_id: int,
    to_person_ids: str = Form(..., description="转发目标人员ID列表，逗号分隔"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """将签批文档转发给其他人员"""
    row = db.execute(
        text("SELECT id FROM approval_docs WHERE id = :id"),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    # 解析目标人员ID列表
    try:
        to_ids_list = [int(x.strip()) for x in to_person_ids.split(",") if x.strip()]
    except ValueError:
        raise HTTPException(status_code=400, detail="目标人员ID格式错误，应为逗号分隔的数字列表")

    if not to_ids_list:
        raise HTTPException(status_code=400, detail="目标人员ID列表不能为空")

    # 查询目标人员姓名
    placeholders = ",".join([f":pid_{i}" for i in range(len(to_ids_list))])
    person_params = {f"pid_{i}": to_ids_list[i] for i in range(len(to_ids_list))}
    person_rows = db.execute(
        text(f"SELECT id, name FROM person_accounts WHERE id IN ({placeholders})"),
        person_params,
    ).fetchall()
    person_names = {str(r[0]): r[1] for r in person_rows}
    to_names_list = [person_names.get(str(pid), "") for pid in to_ids_list]
    to_names = ",".join(to_names_list)

    # 创建转发记录
    db.execute(
        text(
            "INSERT INTO approval_forwards (approval_id, from_person_id, from_name, "
            "to_person_ids, to_names) "
            "VALUES (:approval_id, :from_person_id, :from_name, :to_person_ids, :to_names)"
        ),
        {
            "approval_id": approval_id,
            "from_person_id": current_user["id"],
            "from_name": current_user.get("name", ""),
            "to_person_ids": to_person_ids,
            "to_names": to_names,
        },
    )
    db.commit()
    return {"code": 0, "message": "转发成功"}


@router.get("/app/approval/{approval_id}/forwards", summary="获取转发记录")
def get_forwards(
    approval_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取签批文档的转发记录"""
    row = db.execute(
        text("SELECT id FROM approval_docs WHERE id = :id"),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    rows = db.execute(
        text(
            "SELECT id, approval_id, from_person_id, from_name, to_person_ids, to_names "
            "FROM approval_forwards WHERE approval_id = :approval_id "
            "ORDER BY id ASC"
        ),
        {"approval_id": approval_id},
    ).fetchall()

    return {"code": 0, "data": [_forward_row_to_dict(r) for r in rows]}


# ========== 删除签批 ==========

@router.delete("/app/approval/{approval_id}", summary="删除签批文档")
def delete_approval(
    approval_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """删除签批文档（仅发起人可删除）"""
    row = db.execute(
        text(
            "SELECT id, file_path, sender_id FROM approval_docs WHERE id = :id"
        ),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    # 仅发起人可删除
    if row[2] != current_user["id"]:
        raise HTTPException(status_code=403, detail="仅签批发起人可删除该文档")

    # 从磁盘删除文件
    file_path = row[1]
    if file_path and os.path.isfile(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass

    # 删除关联的转发记录
    db.execute(text("DELETE FROM approval_forwards WHERE approval_id = :id"), {"id": approval_id})
    # 删除签批文档
    db.execute(text("DELETE FROM approval_docs WHERE id = :id"), {"id": approval_id})
    db.commit()

    return {"code": 0, "message": "删除成功"}


# ========== 导出签批 ==========

@router.get("/app/approval/{approval_id}/export", summary="导出签批文档")
def export_approval(
    approval_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """导出签批文档及所有批注信息"""
    row = db.execute(
        text(
            "SELECT id, name, file_path, original_name, size, "
            "sender_id, sender_name, receiver_ids, status, "
            "annotations, notes FROM approval_docs WHERE id = :id"
        ),
        {"id": approval_id},
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="签批文档不存在")

    doc = _approval_row_to_dict(row)

    # 获取转发记录
    forwards = db.execute(
        text(
            "SELECT id, approval_id, from_person_id, from_name, to_person_ids, to_names "
            "FROM approval_forwards WHERE approval_id = :approval_id "
            "ORDER BY id ASC"
        ),
        {"approval_id": approval_id},
    ).fetchall()

    return {
        "code": 0,
        "data": {
            "doc": doc,
            "forwards": [_forward_row_to_dict(f) for f in forwards],
        },
    }
