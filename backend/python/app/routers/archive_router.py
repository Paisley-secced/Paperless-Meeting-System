"""
会后归档路由模块 - 审议摘录、数据归档、历史材料、打包下载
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

router = APIRouter(tags=["会后归档"])


# ============== 请求/响应模型 ==============

class MessageResponse(BaseModel):
    message: str


# ============== 1. 手写标记 ==============

@router.get("/archive/{meeting_id}/annotations/handwritten")
async def list_handwritten_marks(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取会议下的手写标记，按文件分组"""
    # 验证会议是否存在
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 查询手写标记，按文件分组
    annotations = db.execute(
        text(
            "SELECT fa.id, fa.file_id, fa.person_id, fa.person_name, fa.type, "
            "fa.content, fa.page, fa.position_data, fa.meeting_id "
            "FROM file_annotations fa "
            "WHERE fa.meeting_id = :meeting_id AND fa.type = '手写标记' "
            "ORDER BY fa.id DESC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    # 按文件分组
    file_groups: dict = {}
    for row in annotations:
        anno_id, file_id, person_id, person_name, anno_type, content, page, position_data, anno_meeting_id = row
        if file_id not in file_groups:
            # 查询文件名称
            file_info = db.execute(
                text("SELECT id, name, original_name FROM files WHERE id = :id"),
                {"id": file_id},
            ).fetchone()
            file_name = file_info[1] if file_info else "未知文件"
            file_original_name = file_info[2] if file_info else "未知文件"
            file_groups[file_id] = {
                "file_id": file_id,
                "file_name": file_name,
                "file_original_name": file_original_name,
                "annotation_count": 0,
                "annotations": [],
            }
        file_groups[file_id]["annotation_count"] += 1
        file_groups[file_id]["annotations"].append({
            "id": anno_id,
            "person_id": person_id,
            "person_name": person_name,
            "content": content,
            "page": page,
            "position_data": position_data,
        })

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "files": list(file_groups.values()),
        },
    }


# ============== 2. 审议备注 ==============

@router.get("/archive/{meeting_id}/annotations/notes")
async def list_deliberation_notes(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取会议下的审议备注，按文件分组"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    annotations = db.execute(
        text(
            "SELECT fa.id, fa.file_id, fa.person_id, fa.person_name, fa.type, "
            "fa.content, fa.page, fa.position_data, fa.meeting_id "
            "FROM file_annotations fa "
            "WHERE fa.meeting_id = :meeting_id AND fa.type = '审议备注' "
            "ORDER BY fa.id DESC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    file_groups: dict = {}
    for row in annotations:
        anno_id, file_id, person_id, person_name, anno_type, content, page, position_data, anno_meeting_id = row
        if file_id not in file_groups:
            file_info = db.execute(
                text("SELECT id, name, original_name FROM files WHERE id = :id"),
                {"id": file_id},
            ).fetchone()
            file_name = file_info[1] if file_info else "未知文件"
            file_original_name = file_info[2] if file_info else "未知文件"
            file_groups[file_id] = {
                "file_id": file_id,
                "file_name": file_name,
                "file_original_name": file_original_name,
                "annotation_count": 0,
                "annotations": [],
            }
        file_groups[file_id]["annotation_count"] += 1
        file_groups[file_id]["annotations"].append({
            "id": anno_id,
            "person_id": person_id,
            "person_name": person_name,
            "content": content,
            "page": page,
            "position_data": position_data,
        })

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "files": list(file_groups.values()),
        },
    }


# ============== 3. 导出批注 ==============

@router.get("/archive/{meeting_id}/annotations/export")
async def export_annotations(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """导出会议所有批注数据（手写标记 + 审议备注）为 JSON"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    annotations = db.execute(
        text(
            "SELECT fa.id, fa.file_id, fa.person_id, fa.person_name, fa.type, "
            "fa.content, fa.page, fa.position_data, fa.meeting_id "
            "FROM file_annotations fa "
            "WHERE fa.meeting_id = :meeting_id "
            "ORDER BY fa.type, fa.id"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    file_map: dict = {}
    result_list = []
    for row in annotations:
        anno_id, file_id, person_id, person_name, anno_type, content, page, position_data, anno_meeting_id = row
        if file_id not in file_map:
            file_info = db.execute(
                text("SELECT id, name, original_name FROM files WHERE id = :id"),
                {"id": file_id},
            ).fetchone()
            file_map[file_id] = {
                "file_id": file_id,
                "file_name": file_info[1] if file_info else "未知文件",
                "file_original_name": file_info[2] if file_info else "未知文件",
            }
        result_list.append({
            "id": anno_id,
            "file_id": file_id,
            "file_name": file_map[file_id]["file_name"],
            "file_original_name": file_map[file_id]["file_original_name"],
            "person_id": person_id,
            "person_name": person_name,
            "type": anno_type,
            "content": content,
            "page": page,
            "position_data": position_data,
        })

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "export_time": datetime.now().isoformat(sep=" ", timespec="seconds"),
            "total_count": len(result_list),
            "annotations": result_list,
        },
    }


# ============== 4. 签到归档 ==============

@router.get("/archive/{meeting_id}/signin")
async def get_signin_archive(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取签到归档数据（汇总统计 + 签到记录列表）"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 查询签到记录
    sign_records = db.execute(
        text(
            "SELECT id, meeting_id, person_id, name, role, sign_time, method "
            "FROM sign_records "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY sign_time DESC"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    records = []
    role_stats: dict = {}
    for row in sign_records:
        rec_id, rec_meeting_id, person_id, name, role, sign_time, method = row
        records.append({
            "id": rec_id,
            "person_id": person_id,
            "name": name,
            "role": role,
            "sign_time": sign_time.isoformat() if isinstance(sign_time, datetime) else str(sign_time) if sign_time else None,
            "method": method,
        })
        if role not in role_stats:
            role_stats[role] = {"role": role, "signed_count": 0}
        role_stats[role]["signed_count"] += 1

    # 汇总统计
    total_signed = len(records)

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "summary": {
                "total_signed": total_signed,
                "role_stats": list(role_stats.values()),
                "sign_time_range": records[0]["sign_time"] if records else None,
            },
            "records": records,
        },
    }


# ============== 5. 签到板归档 ==============

@router.get("/archive/{meeting_id}/signin-board")
async def get_signin_board_archive(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取签到板归档数据，按角色统计应签到/实际签到/未签到"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 查询所有签到记录
    sign_records = db.execute(
        text(
            "SELECT person_id, name, role "
            "FROM sign_records "
            "WHERE meeting_id = :meeting_id"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    # 按角色统计已签到
    signed_by_role: dict = {}
    signed_person_ids = set()
    for row in sign_records:
        person_id, name, role = row
        signed_person_ids.add(person_id)
        if role not in signed_by_role:
            signed_by_role[role] = []
        signed_by_role[role].append({"person_id": person_id, "name": name})

    # 查询该会议所有参会人员（从 sign_records 中获取唯一角色，结合人员分配信息）
    # 尝试从 meeting_persons 表获取应签到人员
    should_sign_by_role: dict = {}
    try:
        meeting_persons = db.execute(
            text(
                "SELECT mp.person_id, pa.name, mp.role "
                "FROM meeting_persons mp "
                "LEFT JOIN person_accounts pa ON mp.person_id = pa.id "
                "WHERE mp.meeting_id = :meeting_id"
            ),
            {"meeting_id": meeting_id},
        ).fetchall()

        for row in meeting_persons:
            person_id, name, role = row
            if role not in should_sign_by_role:
                should_sign_by_role[role] = []
            should_sign_by_role[role].append({"person_id": person_id, "name": name})
    except Exception:
        # meeting_persons 表可能不存在，从 sign_records 中推导
        should_sign_by_role = {
            role: [{"person_id": p["person_id"], "name": p["name"]} for p in members]
            for role, members in signed_by_role.items()
        }

    # 构建签到板数据
    all_roles = set(list(should_sign_by_role.keys()) + list(signed_by_role.keys()))
    board_data = []
    for role in all_roles:
        should_list = should_sign_by_role.get(role, [])
        signed_list = signed_by_role.get(role, [])
        signed_ids = {p["person_id"] for p in signed_list}
        should_count = len(should_list)
        actual_count = len(signed_list)
        not_signed = [p for p in should_list if p["person_id"] not in signed_ids]

        board_data.append({
            "role": role,
            "应签到人数": should_count,
            "实际签到人数": actual_count,
            "未签到人数": len(not_signed),
            "should_sign": should_list,
            "actual_sign": signed_list,
            "not_signed": not_signed,
        })

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "board": board_data,
        },
    }


# ============== 6. 导出投票归档（必须在 /vote/{type} 之前定义，避免 export 被 path 参数捕获）==============

@router.get("/archive/{meeting_id}/vote/export")
async def export_vote_archive(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """导出会议所有投票/测评归档数据为 JSON"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    vote_results = db.execute(
        text(
            "SELECT id, meeting_id, agenda_id, title, type, should_count, "
            "actual_count, agree_count, disagree_count, abstain_count, details, status "
            "FROM vote_results "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY type, id"
        ),
        {"meeting_id": meeting_id},
    ).fetchall()

    results = []
    type_groups: dict = {}
    for row in vote_results:
        (
            vr_id, vr_meeting_id, agenda_id, title, vr_type,
            should_count, actual_count, agree_count, disagree_count, abstain_count,
            details, status,
        ) = row
        item = {
            "id": vr_id,
            "agenda_id": agenda_id,
            "title": title,
            "type": vr_type,
            "should_count": should_count,
            "actual_count": actual_count,
            "agree_count": agree_count,
            "disagree_count": disagree_count,
            "abstain_count": abstain_count,
            "details": details,
            "status": status,
        }
        results.append(item)
        if vr_type not in type_groups:
            type_groups[vr_type] = []
        type_groups[vr_type].append(item)

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "export_time": datetime.now().isoformat(sep=" ", timespec="seconds"),
            "total_count": len(results),
            "by_type": type_groups,
            "all": results,
        },
    }


# ============== 7. 按类型投票/测评归档 ==============

VALID_VOTE_TYPES = frozenset({"逐项表决", "批量表决", "部门分组测评", "评审评分", "差额评选"})


@router.get("/archive/{meeting_id}/vote/{type}")
async def get_vote_archive_by_type(
    meeting_id: int,
    type: str,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """按类型获取投票/测评归档数据"""
    if type not in VALID_VOTE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"无效的投票类型: {type}，可选值: {', '.join(sorted(VALID_VOTE_TYPES))}",
        )

    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    # 查询符合条件的投票结果
    vote_results = db.execute(
        text(
            "SELECT id, meeting_id, agenda_id, title, type, should_count, "
            "actual_count, agree_count, disagree_count, abstain_count, details, status "
            "FROM vote_results "
            "WHERE meeting_id = :meeting_id AND type = :type "
            "ORDER BY id"
        ),
        {"meeting_id": meeting_id, "type": type},
    ).fetchall()

    results = []
    total_should = 0
    total_actual = 0
    for row in vote_results:
        (
            vr_id, vr_meeting_id, agenda_id, title, vr_type,
            should_count, actual_count, agree_count, disagree_count, abstain_count,
            details, status,
        ) = row
        total_should += (should_count or 0)
        total_actual += (actual_count or 0)
        results.append({
            "id": vr_id,
            "agenda_id": agenda_id,
            "title": title,
            "type": vr_type,
            "should_count": should_count,
            "actual_count": actual_count,
            "agree_count": agree_count,
            "disagree_count": disagree_count,
            "abstain_count": abstain_count,
            "details": details,
            "status": status,
        })

    return {
        "code": 0,
        "data": {
            "meeting_id": meeting_id,
            "meeting_name": meeting[1],
            "vote_type": type,
            "summary": {
                "total_items": len(results),
                "total_should_count": total_should,
                "total_actual_count": total_actual,
            },
            "results": results,
        },
    }


# ============== 8. 打包下载 ==============

@router.get("/archive/{meeting_id}/package-download")
async def package_download(
    meeting_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """打包所有归档数据为 JSON（模拟）"""
    meeting = db.execute(
        text("SELECT id, name FROM meetings WHERE id = :id"),
        {"id": meeting_id},
    ).fetchone()
    if not meeting:
        raise HTTPException(status_code=404, detail="会议不存在")

    meeting_id_val = meeting[0]
    meeting_name = meeting[1]

    # 收集手写标记
    handwritten = db.execute(
        text(
            "SELECT fa.id, fa.file_id, fa.person_id, fa.person_name, fa.type, "
            "fa.content, fa.page, fa.position_data, fa.meeting_id "
            "FROM file_annotations fa "
            "WHERE fa.meeting_id = :meeting_id AND fa.type = '手写标记' "
            "ORDER BY fa.id"
        ),
        {"meeting_id": meeting_id_val},
    ).fetchall()

    # 收集审议备注
    notes = db.execute(
        text(
            "SELECT fa.id, fa.file_id, fa.person_id, fa.person_name, fa.type, "
            "fa.content, fa.page, fa.position_data, fa.meeting_id "
            "FROM file_annotations fa "
            "WHERE fa.meeting_id = :meeting_id AND fa.type = '审议备注' "
            "ORDER BY fa.id"
        ),
        {"meeting_id": meeting_id_val},
    ).fetchall()

    # 收集签到记录
    sign_records = db.execute(
        text(
            "SELECT id, meeting_id, person_id, name, role, sign_time, method "
            "FROM sign_records "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY sign_time DESC"
        ),
        {"meeting_id": meeting_id_val},
    ).fetchall()

    # 收集投票结果
    vote_results = db.execute(
        text(
            "SELECT id, meeting_id, agenda_id, title, type, should_count, "
            "actual_count, agree_count, disagree_count, abstain_count, details, status "
            "FROM vote_results "
            "WHERE meeting_id = :meeting_id "
            "ORDER BY type, id"
        ),
        {"meeting_id": meeting_id_val},
    ).fetchall()

    # 序列化
    def _serialize_annotations(rows):
        result = []
        for row in rows:
            anno_id, file_id, person_id, person_name, anno_type, content, page, position_data, anno_meeting_id = row
            result.append({
                "id": anno_id,
                "file_id": file_id,
                "person_id": person_id,
                "person_name": person_name,
                "type": anno_type,
                "content": content,
                "page": page,
                "position_data": position_data,
            })
        return result

    def _serialize_sign_records(rows):
        result = []
        for row in rows:
            rec_id, rec_meeting_id, person_id, name, role, sign_time, method = row
            result.append({
                "id": rec_id,
                "person_id": person_id,
                "name": name,
                "role": role,
                "sign_time": sign_time.isoformat() if isinstance(sign_time, datetime) else str(sign_time) if sign_time else None,
                "method": method,
            })
        return result

    def _serialize_vote_results(rows):
        result = []
        for row in rows:
            vr_id, vr_meeting_id, agenda_id, title, vr_type, should_count, actual_count, agree_count, disagree_count, abstain_count, details, status = row
            result.append({
                "id": vr_id,
                "agenda_id": agenda_id,
                "title": title,
                "type": vr_type,
                "should_count": should_count,
                "actual_count": actual_count,
                "agree_count": agree_count,
                "disagree_count": disagree_count,
                "abstain_count": abstain_count,
                "details": details,
                "status": status,
            })
        return result

    package = {
        "meeting_id": meeting_id_val,
        "meeting_name": meeting_name,
        "export_time": datetime.now().isoformat(sep=" ", timespec="seconds"),
        "annotations": {
            "handwritten": {
                "count": len(handwritten),
                "data": _serialize_annotations(handwritten),
            },
            "notes": {
                "count": len(notes),
                "data": _serialize_annotations(notes),
            },
        },
        "sign_in": {
            "count": len(sign_records),
            "data": _serialize_sign_records(sign_records),
        },
        "vote": {
            "count": len(vote_results),
            "data": _serialize_vote_results(vote_results),
        },
    }

    return {
        "code": 0,
        "data": package,
    }


# ============== 9. 历史材料 ==============

@router.get("/archive/history-materials")
async def list_history_materials(
    name: Optional[str] = Query(None, description="按文件名搜索"),
    upload_date_start: Optional[str] = Query(None, description="上传日期起始"),
    upload_date_end: Optional[str] = Query(None, description="上传日期结束"),
    meeting_id: Optional[int] = Query(None, description="按会议ID筛选"),
    file_type: Optional[str] = Query(None, description="按文件类型筛选"),
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """列出历史材料（不关联当前会议的文件）"""
    conditions = []
    params: dict = {}

    # 历史材料：files 表中没有关联到当前活跃会议的文件
    # 如果指定了 meeting_id，则查询该会议的文件；否则查询所有已完成会议的文件
    if meeting_id is not None:
        conditions.append("m.id = :meeting_id")
        params["meeting_id"] = meeting_id
    else:
        # 查询已结束或未开始会议的文件（即历史材料）
        conditions.append("m.status IN ('已结束', '未开始')")

    if name:
        conditions.append("(f.name LIKE :name OR f.original_name LIKE :name)")
        params["name"] = f"%{name}%"

    if upload_date_start:
        conditions.append("f.created_at >= :upload_date_start")
        params["upload_date_start"] = upload_date_start

    if upload_date_end:
        conditions.append("f.created_at <= :upload_date_end")
        params["upload_date_end"] = upload_date_end

    if file_type:
        conditions.append("f.name LIKE :file_type")
        params["file_type"] = f"%.{file_type}"

    where = " AND ".join(conditions) if conditions else "1=1"

    sql = (
        "SELECT f.id, f.name, f.original_name, f.created_at, "
        "m.id AS meeting_id, m.name AS meeting_name, m.type AS meeting_type, m.status AS meeting_status "
        "FROM files f "
        "LEFT JOIN meetings m ON f.meeting_id = m.id "
        f"WHERE {where} "
        "ORDER BY f.created_at DESC"
    )

    rows = db.execute(text(sql), params).fetchall()

    materials = []
    for row in rows:
        file_id, file_name, original_name, created_at, m_id, m_name, m_type, m_status = row
        materials.append({
            "id": file_id,
            "name": file_name,
            "original_name": original_name,
            "upload_date": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at) if created_at else None,
            "meeting_id": m_id,
            "meeting_name": m_name,
            "meeting_type": m_type,
            "meeting_status": m_status,
        })

    return {
        "code": 0,
        "data": {
            "total": len(materials),
            "materials": materials,
        },
    }
