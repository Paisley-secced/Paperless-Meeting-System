"""
认证中间件
"""
from fastapi import Request, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import decode_access_token

security = HTTPBearer(auto_error=False)


async def get_current_admin(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """获取当前管理员身份"""
    if not credentials:
        raise HTTPException(status_code=401, detail="未提供认证凭证")

    payload = decode_access_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="认证已过期，请重新登录")

    user_id = payload.get("user_id")
    user_type = payload.get("user_type")

    if user_type == "admin":
        from sqlalchemy import text
        result = db.execute(text("SELECT id, account, name FROM admin_accounts WHERE id = :id"), {"id": user_id}).fetchone()
        if not result:
            raise HTTPException(status_code=401, detail="管理员账号不存在")
        return {"id": result[0], "account": result[1], "name": result[2], "type": "admin"}
    elif user_type == "person":
        from sqlalchemy import text
        result = db.execute(text("SELECT id, account, name FROM person_accounts WHERE id = :id AND status = '正常'"), {"id": user_id}).fetchone()
        if not result:
            raise HTTPException(status_code=401, detail="账号不存在或已冻结")
        return {"id": result[0], "account": result[1], "name": result[2], "type": "person"}
    else:
        raise HTTPException(status_code=401, detail="无效的用户类型")


async def get_optional_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """获取当前用户（可选，不强制认证）"""
    if not credentials:
        return None

    payload = decode_access_token(credentials.credentials)
    if not payload:
        return None

    user_id = payload.get("user_id")
    user_type = payload.get("user_type")

    if user_type == "admin":
        from sqlalchemy import text
        result = db.execute(text("SELECT id, account, name FROM admin_accounts WHERE id = :id"), {"id": user_id}).fetchone()
        if result:
            return {"id": result[0], "account": result[1], "name": result[2], "type": "admin"}
    elif user_type == "person":
        from sqlalchemy import text
        result = db.execute(text("SELECT id, account, name FROM person_accounts WHERE id = :id AND status = '正常'"), {"id": user_id}).fetchone()
        if result:
            return {"id": result[0], "account": result[1], "name": result[2], "type": "person"}
    return None
