"""
APP端/桌面端路由 - 为参会人员终端提供接口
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

router = APIRouter(tags=["APP端"])


# ---- Request/Response Models ----

class SignInRequest(BaseModel):
    meeting_id: int = Field(..., description="会议ID")


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, description="姓名")
    phone: Optional[str] = Field(default=None, description="电话")
    gender: Optional[str] = Field(default=None, description="性别")


class AnnotationRequest(BaseModel):
    type: str = Field(..., description="批注类型，如 highlight/underline/note")
    content: Optional[str] = Field(default=None, description="批注内容")
    page: Optional[int] = Field(default=None, description="页码")
    position_data: Optional[str] = Field(default=None, description="位置数据(JSON)")


# ---- Helpers ----

def _get_current_person(db: Session, current_user: dict):
    """获取当前登录的参会人员信息，非person类型则报错"""
    if current_user["type"] != "person":
        return None

    result = db.execute(
        text("SELECT id, account, name FROM person_accounts WHERE account = :account AND status = '正常'"),
        {"account": current_user["account"]},
    ).fetchone()
    return result


def _get_person_id(db: Session, current_user: dict):
    """获取当前参会人员的 person_accounts.id"""
    if current_user["type"] != "person":
        return None

    result = db.execute(
        text("SELECT id FROM person_accounts WHERE account = :account AND status = '正常'"),
        {"account": current_user["account"]},
    ).fetchone()
    return result[0] if result else None


# ---- Endpoints ----

@router.get("/app/mobile/home")
def mobile_home(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """APP端首页数据：当前会议信息、今日议程及文件、签到状态"""
    person = _get_current_person(db, current_user)
    if not person:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    person_id = person[0]

    # 查找当前会议（通过 meeting_persons 关联，取状态为"进行中"的会议）
    current_meeting = db.execute(
        text(
            "SELECT m.id, m.name, m.date, m.time, m.status "
            "FROM meetings m "
            "JOIN meeting_persons mp ON mp.meeting_id = m.id "
            "WHERE mp.person_id = :person_id "
            "  AND m.status IN ('进行中', '未开始') "
            "ORDER BY m.date ASC, m.time ASC "
            "LIMIT 1"
        ),
        {"person_id": person_id},
    ).fetchone()

    meeting_data = None
    agendas_data = []
    signin_status = None

    if current_meeting:
        meeting_data = {
            "id": current_meeting[0],
            "name": current_meeting[1],
            "date": str(current_meeting[2]) if current_meeting[2] else None,
            "time": str(current_meeting[3]) if current_meeting[3] else None,
            "status": current_meeting[4],
            "background_image": current_meeting[5] if len(current_meeting) > 5 else None,  # 新增
        }
        meeting_id = current_meeting[0]

        # 检查签到状态
        sign_record = db.execute(
            text(
                "SELECT sr.id FROM sign_records sr "
                "WHERE sr.meeting_id = :meeting_id AND sr.person_id = :person_id "
                "LIMIT 1"
            ),
            {"meeting_id": meeting_id, "person_id": person_id},
        ).fetchone()
        signin_status = "已签到" if sign_record else "未签到"

        # 今日议程及关联文件
        agendas = db.execute(
            text(
                "SELECT id, title, type, status, config, `order` "
                "FROM agenda_items "
                "WHERE meeting_id = :meeting_id "
                "ORDER BY `order` ASC"
            ),
            {"meeting_id": meeting_id},
        ).fetchall()

        for agenda in agendas:
            files = db.execute(
                text(
                    "SELECT f.id, f.name, f.file_path, f.size, f.file_type "
                    "FROM agenda_files af "
                    "JOIN files f ON f.id = af.file_id "
                    "WHERE af.agenda_id = :agenda_id"
                ),
                {"agenda_id": agenda[0]},
            ).fetchall()

            agendas_data.append({
                "id": agenda[0],
                "title": agenda[1],
                "type": agenda[2],
                "status": agenda[3],
                "config": agenda[4],
                "order": agenda[5],
                "files": [
                    {
                        "id": f[0],
                        "name": f[1],
                        "file_path": f[2],
                        "size": f[3],
                        "file_type": f[4],
                    }
                    for f in files
                ],
            })

    # ========== 新增：收集所有议程文件并去重 ==========
    all_files = []
    seen_ids = set()
    for agenda in agendas_data:
        for f in agenda.get("files", []):
            if f["id"] not in seen_ids:
                seen_ids.add(f["id"])
                all_files.append(f)
    # ========== 新增结束 ==========

    logger.info(f"APP端首页查询: person_id={person_id}")
    return {
        "code": 0,
        "data": {
            "current_meeting": meeting_data,
            "agendas": agendas_data,
            "signin_status": signin_status,
            "files": all_files,  # 新增字段
        },
        "message": "查询成功",
    }


@router.post("/app/mobile/signin")
def mobile_signin(
    req: SignInRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """APP端签到"""
    person = _get_current_person(db, current_user)
    if not person:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    person_id = person[0]
    person_name = person[2]

    # meeting_persons 实际列: id, meeting_id, person_id, account, name, role, group,
    #   status, desk_card, position, unit, can_initiate_sync
    # (无 signin_status 列)
    mp = db.execute(
        text(
            "SELECT id, role FROM meeting_persons "
            "WHERE meeting_id = :meeting_id AND person_id = :person_id"
        ),
        {"meeting_id": req.meeting_id, "person_id": person_id},
    ).fetchone()

    if not mp:
        # 尝试通过 account 匹配
        mp = db.execute(
            text(
                "SELECT id, role FROM meeting_persons "
                "WHERE meeting_id = :meeting_id AND account = :account"
            ),
            {"meeting_id": req.meeting_id, "account": current_user["account"]},
        ).fetchone()

    if not mp:
        raise HTTPException(status_code=404, detail="未找到会议参与信息")

    mp_id = mp[0]
    mp_role = mp[1] if mp[1] else "出席人员"

    # 检查是否已签到
    existing_record = db.execute(
        text("SELECT id FROM sign_records WHERE meeting_id = :meeting_id AND person_id = :person_id"),
        {"meeting_id": req.meeting_id, "person_id": person_id},
    ).fetchone()

    if existing_record:
        return {"code": 0, "message": "已签到，无需重复签到", "data": {"signed": True}}

    # 创建签到记录
    now = datetime.now()
    db.execute(
        text(
            "INSERT INTO sign_records (meeting_id, person_id, name, role, method, sign_time) "
            "VALUES (:meeting_id, :person_id, :name, :role, :method, :sign_time)"
        ),
        {
            "meeting_id": req.meeting_id,
            "person_id": person_id,
            "name": person_name,
            "role": mp_role,
            "method": "按键签到",
            "sign_time": now,
        },
    )

    db.commit()

    logger.info(f"签到成功: person_id={person_id}, meeting_id={req.meeting_id}")
    return {
        "code": 0,
        "data": {
            "signed": True,
            "sign_time": now.isoformat(),
        },
        "message": "签到成功",
    }


@router.get("/app/mobile/meetings")
def mobile_meetings(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取分配给当前用户的会议列表"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # meetings 实际列: id, name, date, time, location, room, type, status, emblem, desk_card,
    #   sign_in_enabled, file_export_enabled, preview_image, schedule, created_at, updated_at
    # (无 meeting_date, start_time, end_time, description 列)
    meetings = db.execute(
        text(
            "SELECT m.id, m.name, m.date, m.time, "
            "       m.location, m.status, m.schedule "
            "FROM meetings m "
            "JOIN meeting_persons mp ON mp.meeting_id = m.id "
            "WHERE mp.person_id = :person_id "
            "ORDER BY m.date DESC, m.time DESC"
        ),
        {"person_id": person_id},
    ).fetchall()

    meeting_list = []
    for m in meetings:
        # agenda_items 实际列: id, meeting_id, type, title, order, status, config, created_at, updated_at
        # (无 start_time, end_time, speaker, sort_order 列)
        agendas = db.execute(
            text(
                "SELECT id, title, type, status, config, `order` "
                "FROM agenda_items WHERE meeting_id = :meeting_id "
                "ORDER BY `order` ASC"
            ),
            {"meeting_id": m[0]},
        ).fetchall()

        meeting_list.append({
            "id": m[0],
            "name": m[1],
            "date": str(m[2]) if m[2] else None,
            "time": str(m[3]) if m[3] else None,
            "location": m[4],
            "status": m[5],
            "schedule": m[6],
            "agendas": [
                {
                    "id": a[0],
                    "title": a[1],
                    "type": a[2],
                    "status": a[3],
                    "config": a[4],
                    "order": a[5],
                }
                for a in agendas
            ],
        })

    logger.info(f"查询用户会议列表: person_id={person_id}, 共{len(meeting_list)}个")
    return {"code": 0, "data": meeting_list, "message": "查询成功"}


@router.get("/app/mobile/agendas/{agenda_id}/files")
def mobile_agenda_files(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取议程项关联的文件"""
    _ = _get_person_id(db, current_user)

    # 检查议程是否存在
    agenda = db.execute(
        text("SELECT id, title FROM agenda_items WHERE id = :id"),
        {"id": agenda_id},
    ).fetchone()
    if not agenda:
        raise HTTPException(status_code=404, detail="议程不存在")

    # files 实际列: id, name, original_name, size, type, file_path, folder_id,
    #   meeting_id, category, uploader, upload_date, file_type, created_at
    # (无 file_name, file_size, upload_time 列; file_name->name, file_size->size, upload_time->upload_date)
    files = db.execute(
        text(
            "SELECT f.id, f.name, f.file_path, f.size, f.file_type, f.upload_date "
            "FROM agenda_files af "
            "JOIN files f ON f.id = af.file_id "
            "WHERE af.agenda_id = :agenda_id "
            "ORDER BY f.upload_date DESC"
        ),
        {"agenda_id": agenda_id},
    ).fetchall()

    file_list = [
        {
            "id": f[0],
            "name": f[1],
            "file_path": f[2],
            "size": f[3],
            "file_type": f[4],
            "upload_date": str(f[5]) if f[5] else None,
        }
        for f in files
    ]

    logger.info(f"查询议程文件: agenda_id={agenda_id}, 共{len(file_list)}个")
    return {"code": 0, "data": file_list, "message": "查询成功"}


@router.get("/app/mobile/library/folders")
def mobile_library_folders(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取资料库文件夹列表"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # folders 实际列: id, name, parent_id, year, created_at, updated_at
    # (无 description, is_public, sort_order 列)
    # file_distributions 实际列: id, file_id, person_id, meeting_id, read_status, read_time, created_at
    # (无 folder_id 列)
    # 通过 file_distributions 关联到 files, 再通过 files.folder_id 关联到 folders
    folders = db.execute(
        text(
            "SELECT DISTINCT fol.id, fol.name, fol.parent_id "
            "FROM folders fol "
            "WHERE fol.id IN ("
            "  SELECT f.folder_id FROM file_distributions fd "
            "  JOIN files f ON f.id = fd.file_id "
            "  WHERE fd.person_id = :person_id "
            ") "
            "ORDER BY fol.id ASC"
        ),
        {"person_id": person_id},
    ).fetchall()

    folder_list = [
        {
            "id": f[0],
            "name": f[1],
            "parent_id": f[2],
        }
        for f in folders
    ]

    logger.info(f"查询资料库文件夹: person_id={person_id}, 共{len(folder_list)}个")
    return {"code": 0, "data": folder_list, "message": "查询成功"}


@router.get("/app/mobile/library/folders/{folder_id}/files")
def mobile_library_folder_files(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取资料库文件夹中分发给当前用户的文件"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # 检查文件夹是否存在
    folder = db.execute(
        text("SELECT id, name FROM folders WHERE id = :id"),
        {"id": folder_id},
    ).fetchone()
    if not folder:
        raise HTTPException(status_code=404, detail="文件夹不存在")

    # file_distributions 无 folder_id 列，通过 files.folder_id 关联文件夹
    # files 实际列: id, name, original_name, size, type, file_path, folder_id,
    #   meeting_id, category, uploader, upload_date, file_type, created_at
    files = db.execute(
        text(
            "SELECT f.id, f.name, f.file_path, f.size, f.file_type, f.upload_date "
            "FROM file_distributions fd "
            "JOIN files f ON f.id = fd.file_id "
            "WHERE f.folder_id = :folder_id AND fd.person_id = :person_id "
            "ORDER BY f.upload_date DESC"
        ),
        {"folder_id": folder_id, "person_id": person_id},
    ).fetchall()

    file_list = [
        {
            "id": f[0],
            "name": f[1],
            "file_path": f[2],
            "size": f[3],
            "file_type": f[4],
            "upload_date": str(f[5]) if f[5] else None,
        }
        for f in files
    ]

    logger.info(f"查询文件夹文件: folder_id={folder_id}, 共{len(file_list)}个")
    return {"code": 0, "data": file_list, "message": "查询成功"}


@router.get("/app/mobile/favorites")
def mobile_favorites(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取当前用户的收藏夹"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # files 实际列: id, name, original_name, size, type, file_path, folder_id,
    #   meeting_id, category, uploader, upload_date, file_type, created_at
    # (无 file_name, file_size 列; file_name->name, file_size->size)
    favorites = db.execute(
        text(
            "SELECT fav.id, fav.file_id, fav.created_at, "
            "       f.name, f.file_path, f.size, f.file_type "
            "FROM favorites fav "
            "JOIN files f ON f.id = fav.file_id "
            "WHERE fav.person_id = :person_id "
            "ORDER BY fav.created_at DESC"
        ),
        {"person_id": person_id},
    ).fetchall()

    fav_list = [
        {
            "id": f[0],
            "file_id": f[1],
            "created_at": str(f[2]) if f[2] else None,
            "name": f[3],
            "file_path": f[4],
            "size": f[5],
            "file_type": f[6],
        }
        for f in favorites
    ]

    logger.info(f"查询收藏夹: person_id={person_id}, 共{len(fav_list)}条")
    return {"code": 0, "data": fav_list, "message": "查询成功"}


@router.post("/app/mobile/favorites/{file_id}")
def mobile_add_favorite(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """添加文件到收藏夹"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # 检查文件是否存在
    file = db.execute(
        text("SELECT id FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file:
        raise HTTPException(status_code=404, detail="文件不存在")

    # 检查是否已收藏
    existing = db.execute(
        text("SELECT id FROM favorites WHERE person_id = :person_id AND file_id = :file_id"),
        {"person_id": person_id, "file_id": file_id},
    ).fetchone()
    if existing:
        return {"code": 0, "message": "已收藏，无需重复添加"}

    db.execute(
        text(
            "INSERT INTO favorites (person_id, file_id, created_at) "
            "VALUES (:person_id, :file_id, :created_at)"
        ),
        {"person_id": person_id, "file_id": file_id, "created_at": datetime.now()},
    )
    db.commit()

    logger.info(f"添加收藏: person_id={person_id}, file_id={file_id}")
    return {"code": 0, "message": "收藏成功"}


@router.delete("/app/mobile/favorites/{file_id}")
def mobile_remove_favorite(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """取消收藏"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    db.execute(
        text("DELETE FROM favorites WHERE person_id = :person_id AND file_id = :file_id"),
        {"person_id": person_id, "file_id": file_id},
    )
    db.commit()

    logger.info(f"取消收藏: person_id={person_id}, file_id={file_id}")
    return {"code": 0, "message": "取消收藏成功"}


@router.get("/app/mobile/profile")
def mobile_profile(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取当前用户个人信息"""
    person = _get_current_person(db, current_user)
    if not person:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    person_id = person[0]

    result = db.execute(
        text(
            "SELECT id, account, name, gender, phone, `group`, position, unit, "
            "       photo, last_active, status "
            "FROM person_accounts WHERE id = :id"
        ),
        {"id": person_id},
    ).fetchone()

    if not result:
        raise HTTPException(status_code=404, detail="用户不存在")

    logger.info(f"查询个人信息: person_id={person_id}")
    return {
        "code": 0,
        "data": {
            "id": result[0],
            "account": result[1],
            "name": result[2],
            "gender": result[3],
            "phone": result[4],
            "group": result[5],
            "position": result[6],
            "unit": result[7],
            "photo": result[8],
            "last_active": str(result[9]) if result[9] else None,
            "status": result[10],
        },
        "message": "查询成功",
    }


@router.put("/app/mobile/profile")
def mobile_update_profile(
    req: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """更新个人信息"""
    person = _get_current_person(db, current_user)
    if not person:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    person_id = person[0]

    updates = []
    params = {"person_id": person_id}

    if req.name is not None:
        updates.append("name = :name")
        params["name"] = req.name
    if req.phone is not None:
        updates.append("phone = :phone")
        params["phone"] = req.phone
    if req.gender is not None:
        updates.append("gender = :gender")
        params["gender"] = req.gender

    if not updates:
        raise HTTPException(status_code=400, detail="没有需要更新的字段")

    db.execute(
        text(f"UPDATE person_accounts SET {', '.join(updates)} WHERE id = :person_id"),
        params,
    )
    db.commit()

    logger.info(f"更新个人信息: person_id={person_id}")
    return {"code": 0, "message": "更新成功"}


@router.get("/app/mobile/contacts")
def mobile_contacts(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取通讯录（visible_in_contacts=1 的人员，按分组归类）"""
    _ = _get_person_id(db, current_user)

    contacts = db.execute(
        text(
            "SELECT id, account, name, gender, phone, `group`, position, unit "
            "FROM person_accounts "
            "WHERE visible_in_contacts = 1 AND status = '正常' "
            "ORDER BY `group` ASC, name ASC"
        ),
    ).fetchall()

    # 按 group 分组
    grouped = {}
    for c in contacts:
        group_name = c[5] or "未分组"
        if group_name not in grouped:
            grouped[group_name] = []
        grouped[group_name].append({
            "id": c[0],
            "account": c[1],
            "name": c[2],
            "gender": c[3],
            "phone": c[4],
            "group": c[5],
            "position": c[6],
            "unit": c[7],
        })

    logger.info(f"查询通讯录，共{len(contacts)}人，{len(grouped)}个分组")
    return {"code": 0, "data": grouped, "message": "查询成功"}


@router.get("/app/mobile/files/{file_id}")
def mobile_file_detail(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取文件详情（用于文件阅读器）"""
    _ = _get_person_id(db, current_user)

    # files 实际列: id, name, original_name, size, type, file_path, folder_id,
    #   meeting_id, category, uploader, upload_date, file_type, created_at
    # (无 file_name, upload_time, uploader_id, description 列)
    file = db.execute(
        text(
            "SELECT id, name, file_path, size, file_type, "
            "       upload_date, uploader, category "
            "FROM files WHERE id = :id"
        ),
        {"id": file_id},
    ).fetchone()
    if not file:
        raise HTTPException(status_code=404, detail="文件不存在")

    logger.info(f"查询文件详情: file_id={file_id}")
    return {
        "code": 0,
        "data": {
            "id": file[0],
            "name": file[1],
            "file_path": file[2],
            "size": file[3],
            "file_type": file[4],
            "upload_date": str(file[5]) if file[5] else None,
            "uploader": file[6],
            "category": file[7],
        },
        "message": "查询成功",
    }


@router.post("/app/mobile/files/{file_id}/annotations")
def mobile_add_annotation(
    file_id: int,
    req: AnnotationRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """添加文件批注"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    # 检查文件是否存在
    file = db.execute(
        text("SELECT id FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file:
        raise HTTPException(status_code=404, detail="文件不存在")

    # 获取当前人员姓名
    person = db.execute(
        text("SELECT name FROM person_accounts WHERE id = :id"),
        {"id": person_id},
    ).fetchone()
    if not person:
        raise HTTPException(status_code=404, detail="人员不存在")
    person_name = person[0]

    now = datetime.now()

    # 将 position_data 转换为 JSON 对象（如果存在）
    position_json = None
    if req.position_data:
        # 前端传入的是 JSON 字符串，直接用 JSON 函数解析
        # 但也可以直接传入字符串，MySQL 会自动转换
        position_json = req.position_data  # 保持字符串即可

    db.execute(
        text(
            "INSERT INTO file_annotations (file_id, person_id, person_name, type, content, page, position_data, created_at) "
            "VALUES (:file_id, :person_id, :person_name, :type, :content, :page, :position_data, :created_at)"
        ),
        {
            "file_id": file_id,
            "person_id": person_id,
            "person_name": person_name,
            "type": req.type,
            "content": req.content,
            "page": req.page,
            "position_data": position_json,
            "created_at": now,
        },
    )
    db.commit()

    logger.info(f"添加文件批注: file_id={file_id}, person_id={person_id}")
    return {"code": 0, "message": "批注添加成功"}

@router.delete("/app/mobile/annotations/{annotation_id}")
def mobile_delete_annotation_by_id(
    annotation_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """删除文件批注（通过批注ID）"""
    person_id = _get_person_id(db, current_user)
    if not person_id:
        raise HTTPException(status_code=403, detail="仅参会人员可访问")

    annotation = db.execute(
        text("SELECT id, file_id, person_id FROM file_annotations WHERE id = :id"),
        {"id": annotation_id},
    ).fetchone()
    if not annotation:
        raise HTTPException(status_code=404, detail="批注不存在")

    if annotation[2] != person_id:
        raise HTTPException(status_code=403, detail="无权限删除此批注")

    db.execute(
        text("DELETE FROM file_annotations WHERE id = :id"),
        {"id": annotation_id},
    )
    db.commit()

    logger.info(f"删除批注: annotation_id={annotation_id}, person_id={person_id}")
    return {"code": 0, "message": "批注已删除"}

@router.get("/app/mobile/files/{file_id}/annotations")
def mobile_file_annotations(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取文件批注列表

    管理员可见所有人批注，普通人员仅可见自己的批注。
    """
    user_type = current_user["type"]
    person_id = _get_person_id(db, current_user) if user_type == "person" else None

    # 检查文件是否存在
    file = db.execute(
        text("SELECT id FROM files WHERE id = :id"),
        {"id": file_id},
    ).fetchone()
    if not file:
        raise HTTPException(status_code=404, detail="文件不存在")

    if user_type == "admin":
        rows = db.execute(
            text(
                "SELECT fa.id, fa.file_id, fa.person_id, fa.type, fa.content, "
                "       fa.page, fa.position_data, fa.created_at, "
                "       pa.name AS person_name "
                "FROM file_annotations fa "
                "LEFT JOIN person_accounts pa ON pa.id = fa.person_id "
                "WHERE fa.file_id = :file_id "
                "ORDER BY fa.created_at DESC"
            ),
            {"file_id": file_id},
        ).fetchall()
    else:
        rows = db.execute(
            text(
                "SELECT fa.id, fa.file_id, fa.person_id, fa.type, fa.content, "
                "       fa.page, fa.position_data, fa.created_at, "
                "       pa.name AS person_name "
                "FROM file_annotations fa "
                "LEFT JOIN person_accounts pa ON pa.id = fa.person_id "
                "WHERE fa.file_id = :file_id AND fa.person_id = :person_id "
                "ORDER BY fa.created_at DESC"
            ),
            {"file_id": file_id, "person_id": person_id},
        ).fetchall()

    annotations = [
        {
            "id": r[0],
            "file_id": r[1],
            "person_id": r[2],
            "type": r[3],
            "content": r[4],
            "page": r[5],
            "position_data": r[6],
            "created_at": str(r[7]) if r[7] else None,
            "person_name": r[8],
        }
        for r in rows
    ]

    logger.info(f"查询文件批注: file_id={file_id}, 共{len(annotations)}条")
    return {"code": 0, "data": annotations, "message": "查询成功"}
