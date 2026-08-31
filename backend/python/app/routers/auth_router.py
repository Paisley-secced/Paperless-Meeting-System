"""
认证路由模块 - 处理登录、登出、修改密码
"""
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.database import get_db
from app.auth import hash_password, verify_password, create_access_token, decode_access_token
from app.middleware import get_current_admin

logger = logging.getLogger(__name__)

router = APIRouter(tags=["认证"])


# ============== 请求/响应模型 ==============

class LoginRequest(BaseModel):
    account: str = Field(..., description="账号")
    password: str = Field(..., description="密码")


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(..., description="旧密码")
    new_password: str = Field(..., description="新密码")


class UserInfo(BaseModel):
    id: int
    account: str
    name: str
    type: str  # "admin" 或 "person"
    role: str | None = None
    gender: str | None = None
    phone: str | None = None
    group: str | None = None
    position: str | None = None
    unit: str | None = None
    allow_screen_sharing: bool = False  # 新增


class LoginResponse(BaseModel):
    token: str
    user: UserInfo


class MessageResponse(BaseModel):
    message: str


# ============== 路由端点 ==============

@router.post("/auth/login")
async def login(request: LoginRequest, db: Session = Depends(get_db)):
    """用户登录 - 支持管理员账号和参会人员账号"""
    logger.info(f"用户登录请求: account={request.account}")

    # 第一步：查询管理员账号表
    result = db.execute(
        text("SELECT id, account, password, name, role, status FROM admin_accounts WHERE account = :account"),
        {"account": request.account}
    ).fetchone()

    if result:
        admin_id, admin_account, admin_password, admin_name, admin_role, admin_status = result

        if admin_status == "冻结":
            return {"code": 403, "message": "账号已被冻结，请联系管理员"}

        if not verify_password(request.password, admin_password):
            return {"code": 401, "message": "密码错误"}

        token = create_access_token(data={"user_id": admin_id, "user_type": "admin"})

        logger.info(f"管理员登录成功: account={request.account}, id={admin_id}")

        return {
            "code": 0,
            "data": {
                "token": token,
                "user": {
                    "id": admin_id,
                    "account": admin_account,
                    "name": admin_name,
                    "type": "admin",
                    "role": admin_role,
                },
            },
            "message": "登录成功",
        }

    # 第二步：查询参会人员账号表
    result = db.execute(
        text("SELECT id, account, password, name, status, gender, phone, `group`, position, unit ,allow_screen_sharing FROM person_accounts WHERE account = :account"),
        {"account": request.account}
    ).fetchone()

    if result:
        person_id, person_account, person_password, person_name, person_status, person_gender, person_phone, person_group, person_position, person_unit, person_allow_screen_sharing  = result

        if person_status == "冻结":
            return {"code": 403, "message": "账号已被冻结，请联系管理员"}

        if not verify_password(request.password, person_password):
            return {"code": 401, "message": "密码错误"}

        token = create_access_token(data={"user_id": person_id, "user_type": "person"})

        # 更新最后活跃时间
        db.execute(
            text("UPDATE person_accounts SET last_active = :now WHERE id = :id"),
            {"now": datetime.now(), "id": person_id}
        )
        db.commit()

        logger.info(f"参会人员登录成功: account={request.account}, id={person_id}")

        return {
            "code": 0,
            "data": {
                "token": token,
                "user": {
                    "id": person_id,
                    "account": person_account,
                    "name": person_name,
                    "type": "person",
                    "gender": person_gender,
                    "phone": person_phone,
                    "group": person_group,
                    "position": person_position,
                    "unit": person_unit,
                    "allow_screen_sharing": person_allow_screen_sharing,  # 新增
                },
            },
            "message": "登录成功",
        }

    # 账号不存在
    return {"code": 404, "message": "账号不存在"}


@router.post("/auth/logout")
async def logout():
    """用户登出 - 客户端清除 token 即可"""
    return MessageResponse(message="登出成功")


@router.post("/auth/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """修改密码 - 支持管理员和参会人员"""
    user_id = current_user["id"]
    user_type = current_user["type"]

    logger.info(f"修改密码请求: user_id={user_id}, type={user_type}")

    # 根据用户类型查询对应表
    if user_type == "admin":
        result = db.execute(
            text("SELECT password FROM admin_accounts WHERE id = :id"),
            {"id": user_id}
        ).fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="用户不存在")

        if not verify_password(request.old_password, result[0]):
            raise HTTPException(status_code=401, detail="旧密码错误")

        new_hashed = hash_password(request.new_password)
        db.execute(
            text("UPDATE admin_accounts SET password = :password WHERE id = :id"),
            {"password": new_hashed, "id": user_id}
        )
        db.commit()

        logger.info(f"管理员密码修改成功: user_id={user_id}")

    elif user_type == "person":
        result = db.execute(
            text("SELECT password FROM person_accounts WHERE id = :id"),
            {"id": user_id}
        ).fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="用户不存在")

        if not verify_password(request.old_password, result[0]):
            raise HTTPException(status_code=401, detail="旧密码错误")

        new_hashed = hash_password(request.new_password)
        db.execute(
            text("UPDATE person_accounts SET password = :password WHERE id = :id"),
            {"password": new_hashed, "id": user_id}
        )
        db.commit()

        logger.info(f"参会人员密码修改成功: user_id={user_id}")

    else:
        raise HTTPException(status_code=400, detail="无效的用户类型")

    return MessageResponse(message="密码修改成功")


@router.get("/auth/me")
async def get_me(
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """获取当前登录用户信息"""
    user_id = current_user["id"]
    user_type = current_user["type"]

    if user_type == "admin":
        result = db.execute(
            text("SELECT id, account, name, role FROM admin_accounts WHERE id = :id"),
            {"id": user_id}
        ).fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="用户不存在")

        return UserInfo(
            id=result[0],
            account=result[1],
            name=result[2],
            type="admin",
            role=result[3],
        )

    elif user_type == "person":
        result = db.execute(
            text("SELECT id, account, name, gender, phone, `group`, position, unit FROM person_accounts WHERE id = :id"),
            {"id": user_id}
        ).fetchone()
        if not result:
            raise HTTPException(status_code=404, detail="用户不存在")

        return UserInfo(
            id=result[0],
            account=result[1],
            name=result[2],
            type="person",
            gender=result[3],
            phone=result[4],
            group=result[5],
            position=result[6],
            unit=result[7],
        )

    raise HTTPException(status_code=400, detail="无效的用户类型")
