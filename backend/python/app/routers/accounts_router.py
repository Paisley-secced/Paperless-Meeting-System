"""
账号管理路由 - 人员账号 & 管理员账号 & 分组管理
"""
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import get_db
from app.middleware import get_current_admin
from app.auth import hash_password
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Optional

router = APIRouter(tags=["账号管理"])


# ==================== Pydantic Models ====================

class PersonAdd(BaseModel):
    account: str
    name: str
    gender: str = ""
    phone: str = ""
    group: str = ""
    position: str = ""
    unit: str = ""
    remark: str = ""
    photo: str = ""
    visible_in_contacts: bool = True


class PersonUpdate(BaseModel):
    account: Optional[str] = None
    name: Optional[str] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    group: Optional[str] = None
    position: Optional[str] = None
    unit: Optional[str] = None
    remark: Optional[str] = None
    photo: Optional[str] = None
    visible_in_contacts: Optional[bool] = None
    allow_screen_sharing: Optional[bool] = None  # 新增


class BatchDeleteRequest(BaseModel):
    ids: list[int]


class BatchResetPasswordRequest(BaseModel):
    ids: list[int]


class BatchSetGroupRequest(BaseModel):
    group_id: int
    person_ids: list[int]


class AdminAdd(BaseModel):
    account: str
    name: str
    password: str


class ImportFromPersonsRequest(BaseModel):
    person_ids: list[int]


# ==================== 人员账号 ====================

@router.get("/persons")
def list_persons(
    search: str = Query("", description="按账号或姓名搜索"),
    group: str = Query("", description="按分组筛选"),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """列出人员账号，支持搜索和分组筛选"""
    sql = "SELECT id, account, password, name, gender, phone, `group`, position, unit, remark, photo, status, visible_in_contacts, last_active,allow_screen_sharing FROM person_accounts WHERE 1=1"
    params = {}
    if search:
        sql += " AND (account LIKE :search OR name LIKE :search)"
        params["search"] = f"%{search}%"
    if group:
        sql += " AND `group` = :group"
        params["group"] = group
    sql += " ORDER BY id DESC"
    result = db.execute(text(sql), params).fetchall()
    persons = []
    for row in result:
        persons.append({
            "id": row[0],
            "account": row[1],
            "password": row[2],
            "name": row[3],
            "gender": row[4],
            "phone": row[5],
            "group": row[6],
            "position": row[7],
            "unit": row[8],
            "remark": row[9],
            "photo": row[10],
            "status": row[11],
            "visible_in_contacts": bool(row[12]) if row[12] is not None else True,
            "last_active": row[13].isoformat() if row[13] else None,
            "allow_screen_sharing": row[14] if row[14] is not None else 0, 
        })
    return {"code": 0, "data": persons}


@router.post("/persons")
def add_person(
    body: PersonAdd,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """添加人员账号"""
    # 检查账号是否已存在
    existing = db.execute(text("SELECT id FROM person_accounts WHERE account = :account"), {"account": body.account}).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail="账号已存在")

    hashed_pwd = hash_password("123456")
    db.execute(
        text("INSERT INTO person_accounts (account, password, name, gender, phone, `group`, position, unit, remark, photo, status, visible_in_contacts) VALUES (:account, :password, :name, :gender, :phone, :group, :position, :unit, :remark, :photo, :status, :visible_in_contacts)"),
        {
            "account": body.account,
            "password": hashed_pwd,
            "name": body.name,
            "gender": body.gender,
            "phone": body.phone,
            "group": body.group,
            "position": body.position,
            "unit": body.unit,
            "remark": body.remark,
            "photo": body.photo,
            "status": "正常",
            "visible_in_contacts": body.visible_in_contacts,
        },
    )
    db.commit()
    return {"code": 0, "message": "添加成功"}


@router.put("/persons/{person_id}")
def update_person(
    person_id: int,
    body: PersonUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """更新人员账号"""
    existing = db.execute(text("SELECT id FROM person_accounts WHERE id = :id"), {"id": person_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="账号不存在")

    # 构建动态更新 SQL
    fields = []
    params = {"id": person_id}
    for field, value in body.dict(exclude_none=True).items():
        fields.append(f"`{field}` = :{field}")
        params[field] = value
    if fields:
        sql = f"UPDATE person_accounts SET {', '.join(fields)} WHERE id = :id"
        db.execute(text(sql), params)
        db.commit()
    return {"code": 0, "message": "更新成功"}


@router.delete("/persons/{person_id}")
def delete_person(
    person_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """删除人员账号"""
    existing = db.execute(text("SELECT id FROM person_accounts WHERE id = :id"), {"id": person_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="账号不存在")
    db.execute(text("DELETE FROM person_accounts WHERE id = :id"), {"id": person_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/persons/batch-delete")
def batch_delete_persons(
    body: BatchDeleteRequest,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """批量删除人员账号"""
    if not body.ids:
        raise HTTPException(status_code=400, detail="请提供要删除的账号ID列表")
    db.execute(text("DELETE FROM person_accounts WHERE id IN :ids"), {"ids": tuple(body.ids)})
    db.commit()
    return {"code": 0, "message": f"已删除 {len(body.ids)} 个账号"}


@router.post("/persons/batch-reset-password")
def batch_reset_password(
    body: BatchResetPasswordRequest,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """批量重置密码"""
    if not body.ids:
        raise HTTPException(status_code=400, detail="请提供要重置密码的账号ID列表")
    hashed_pwd = hash_password("123456")
    db.execute(
        text("UPDATE person_accounts SET password = :password WHERE id IN :ids"),
        {"password": hashed_pwd, "ids": tuple(body.ids)},
    )
    db.commit()
    return {"code": 0, "message": f"已重置 {len(body.ids)} 个账号的密码"}


@router.post("/persons/import")
def import_persons(
    data: list[dict],
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """批量导入人员账号（account存在则更新，否则插入）"""
    updated_count = 0
    inserted_count = 0
    default_password = hash_password("123456")

    for item in data:
        account = item.get("account")
        if not account:
            continue

        existing = db.execute(text("SELECT id FROM person_accounts WHERE account = :account"), {"account": account}).fetchone()
        if existing:
            # 更新
            fields = []
            params = {"id": existing[0]}
            updatable_fields = ["name", "gender", "phone", "group", "position", "unit", "remark", "photo", "visible_in_contacts"]
            for f in updatable_fields:
                if f in item:
                    fields.append(f"`{f}` = :{f}")
                    params[f] = item[f]
            if fields:
                sql = f"UPDATE person_accounts SET {', '.join(fields)} WHERE id = :id"
                db.execute(text(sql), params)
                updated_count += 1
        else:
            # 插入
            db.execute(
                text("INSERT INTO person_accounts (account, password, name, gender, phone, `group`, position, unit, remark, photo, status, visible_in_contacts) VALUES (:account, :password, :name, :gender, :phone, :group, :position, :unit, :remark, :photo, :status, :visible_in_contacts)"),
                {
                    "account": account,
                    "password": default_password,
                    "name": item.get("name", ""),
                    "gender": item.get("gender", ""),
                    "phone": item.get("phone", ""),
                    "group": item.get("group", ""),
                    "position": item.get("position", ""),
                    "unit": item.get("unit", ""),
                    "remark": item.get("remark", ""),
                    "photo": item.get("photo", ""),
                    "status": "正常",
                    "visible_in_contacts": item.get("visible_in_contacts", True),
                },
            )
            inserted_count += 1
    db.commit()
    return {"code": 0, "message": f"导入完成，更新 {updated_count} 条，新增 {inserted_count} 条"}


@router.get("/persons/template")
def download_template():
    """下载导入模板（返回示例 JSON 结构）"""
    template = {
        "description": "人员账号导入模板，每条记录包含以下字段",
        "fields": ["account(必填)", "name", "gender", "phone", "group", "position", "unit", "remark", "photo", "visible_in_contacts"],
        "example": [
            {
                "account": "zhangsan",
                "name": "张三",
                "gender": "男",
                "phone": "13800138000",
                "group": "技术部",
                "position": "工程师",
                "unit": "研发中心",
                "remark": "",
                "photo": "",
                "visible_in_contacts": True,
            },
            {
                "account": "lisi",
                "name": "李四",
                "gender": "女",
                "phone": "13900139000",
                "group": "市场部",
                "position": "经理",
                "unit": "市场中心",
                "remark": "",
                "photo": "",
                "visible_in_contacts": True,
            },
        ],
    }
    return {"code": 0, "data": template}


@router.put("/persons/{person_id}/unlock")
def unlock_person(
    person_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """解锁账号（设置状态为正常）"""
    existing = db.execute(text("SELECT id FROM person_accounts WHERE id = :id"), {"id": person_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="账号不存在")
    db.execute(text("UPDATE person_accounts SET status = '正常' WHERE id = :id"), {"id": person_id})
    db.commit()
    return {"code": 0, "message": "解锁成功"}


@router.post("/persons/generate-qrcode/{person_id}")
def generate_qrcode(
    person_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """生成登录二维码（返回 mock URL）"""
    existing = db.execute(text("SELECT id, account, name FROM person_accounts WHERE id = :id"), {"id": person_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="账号不存在")
    qrcode_url = f"https://meeting.example.com/qr-login?account={existing[1]}&name={existing[2]}&timestamp=qr_{person_id}"
    return {"code": 0, "data": {"qrcode_url": qrcode_url}}


# ==================== 分组管理 ====================

@router.get("/groups")
def list_groups(db: Session = Depends(get_db), _=Depends(get_current_admin)):
    """列出所有分组"""
    result = db.execute(text("SELECT id, name FROM person_groups ORDER BY id DESC")).fetchall()
    groups = [{"id": row[0], "name": row[1]} for row in result]
    return {"code": 0, "data": groups}


@router.post("/groups")
def add_group(
    name: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """添加分组"""
    db.execute(text("INSERT INTO person_groups (name) VALUES (:name)"), {"name": name})
    db.commit()
    return {"code": 0, "message": "添加成功"}


@router.put("/groups/{group_id}")
def update_group(
    group_id: int,
    name: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """编辑分组名称"""
    existing = db.execute(text("SELECT id FROM person_groups WHERE id = :id"), {"id": group_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="分组不存在")
    db.execute(text("UPDATE person_groups SET name = :name WHERE id = :id"), {"name": name, "id": group_id})
    db.commit()
    return {"code": 0, "message": "更新成功"}


@router.delete("/groups/{group_id}")
def delete_group(
    group_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """删除分组"""
    existing = db.execute(text("SELECT id FROM person_groups WHERE id = :id"), {"id": group_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="分组不存在")
    db.execute(text("DELETE FROM person_groups WHERE id = :id"), {"id": group_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.put("/persons/batch-set-group")
def batch_set_group(
    body: BatchSetGroupRequest,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """批量设置人员分组"""
    if not body.person_ids:
        raise HTTPException(status_code=400, detail="请提供要设置的人员ID列表")
    # 验证分组是否存在
    group_row = db.execute(text("SELECT id, name FROM person_groups WHERE id = :id"), {"id": body.group_id}).fetchone()
    if not group_row:
        raise HTTPException(status_code=404, detail="分组不存在")
    db.execute(
        text("UPDATE person_accounts SET `group` = :group_name WHERE id IN :ids"),
        {"group_name": group_row[1], "ids": tuple(body.person_ids)},
    )
    db.commit()
    return {"code": 0, "message": f"已将 {len(body.person_ids)} 个人员设置为分组「{group_row[1]}」"}


# ==================== 管理员账号 ====================

@router.get("/admins")
def list_admins(
    search: str = Query("", description="按姓名搜索"),
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """列出管理员账号"""
    sql = "SELECT id, account, name, role, status FROM admin_accounts WHERE 1=1"
    params = {}
    if search:
        sql += " AND name LIKE :search"
        params["search"] = f"%{search}%"
    sql += " ORDER BY id DESC"
    result = db.execute(text(sql), params).fetchall()
    admins = []
    for row in result:
        admins.append({
            "id": row[0],
            "account": row[1],
            "name": row[2],
            "role": row[3],
            "status": row[4],
        })
    return {"code": 0, "data": admins}


@router.post("/admins")
def add_admin(
    body: AdminAdd,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """添加管理员账号"""
    existing = db.execute(text("SELECT id FROM admin_accounts WHERE account = :account"), {"account": body.account}).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail="管理员账号已存在")

    hashed_pwd = hash_password(body.password)
    db.execute(
        text("INSERT INTO admin_accounts (account, password, name, role, status) VALUES (:account, :password, :name, :role, :status)"),
        {"account": body.account, "password": hashed_pwd, "name": body.name, "role": "admin", "status": "正常"},
    )
    db.commit()
    return {"code": 0, "message": "添加成功"}


@router.delete("/admins/{admin_id}")
def delete_admin(
    admin_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """删除管理员账号（不能删除自己）"""
    if current_admin["id"] == admin_id:
        raise HTTPException(status_code=400, detail="不能删除自己的账号")
    existing = db.execute(text("SELECT id FROM admin_accounts WHERE id = :id"), {"id": admin_id}).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="管理员账号不存在")
    db.execute(text("DELETE FROM admin_accounts WHERE id = :id"), {"id": admin_id})
    db.commit()
    return {"code": 0, "message": "删除成功"}


@router.post("/admins/batch-delete")
def batch_delete_admins(
    body: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """批量删除管理员账号"""
    if not body.ids:
        raise HTTPException(status_code=400, detail="请提供要删除的管理员ID列表")
    # 过滤掉当前管理员自己的ID
    ids_to_delete = [i for i in body.ids if i != current_admin["id"]]
    if ids_to_delete:
        db.execute(text("DELETE FROM admin_accounts WHERE id IN :ids"), {"ids": tuple(ids_to_delete)})
        db.commit()
    return {"code": 0, "message": f"已删除 {len(ids_to_delete)} 个管理员账号"}


@router.post("/admins/import-from-persons")
def import_admins_from_persons(
    body: ImportFromPersonsRequest,
    db: Session = Depends(get_db),
    _=Depends(get_current_admin),
):
    """从人员账号导入管理员"""
    if not body.person_ids:
        raise HTTPException(status_code=400, detail="请提供要导入的人员ID列表")

    default_password = hash_password("admin123")
    imported_count = 0

    for person_id in body.person_ids:
        person = db.execute(
            text("SELECT account, name FROM person_accounts WHERE id = :id"),
            {"id": person_id},
        ).fetchone()
        if not person:
            continue
        # 检查是否已是管理员
        existing = db.execute(text("SELECT id FROM admin_accounts WHERE account = :account"), {"account": person[0]}).fetchone()
        if existing:
            continue
        db.execute(
            text("INSERT INTO admin_accounts (account, password, name, role, status) VALUES (:account, :password, :name, :role, :status)"),
            {"account": person[0], "password": default_password, "name": person[1], "role": "admin", "status": "正常"},
        )
        imported_count += 1

    db.commit()
    return {"code": 0, "message": f"已从 {len(body.person_ids)} 个人员中导入 {imported_count} 个管理员"}
