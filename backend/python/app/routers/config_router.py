"""
系统参数配置路由
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin

logger = logging.getLogger(__name__)

router = APIRouter(tags=["参数配置"])


# ---- Request/Response Models ----

class ConfigUpdateRequest(BaseModel):
    """批量更新配置的请求体 {config_key: config_value}"""
    configs: dict[str, str]


class SingleConfigResponse(BaseModel):
    config_key: str
    config_value: str
    config_type: Optional[str] = None
    description: Optional[str] = None


# ---- Endpoints ----

@router.get("/app/config")
def get_all_configs(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取所有系统配置，返回 key-value 字典"""
    result = db.execute(
        text("SELECT config_key, config_value FROM system_configs")
    ).fetchall()

    configs = {}
    for row in result:
        configs[row[0]] = row[1]

    logger.info(f"查询全部系统配置，共 {len(configs)} 项")
    return {"code": 0, "data": configs, "message": "查询成功"}


@router.put("/app/config")
def update_configs(
    req: ConfigUpdateRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """批量更新系统配置，逐条 upsert"""
    if not req.configs:
        raise HTTPException(status_code=400, detail="请提供要更新的配置项")

    for key, value in req.configs.items():
        existing = db.execute(
            text("SELECT id FROM system_configs WHERE config_key = :key"),
            {"key": key},
        ).fetchone()

        if existing:
            db.execute(
                text("UPDATE system_configs SET config_value = :value WHERE config_key = :key"),
                {"value": value, "key": key},
            )
        else:
            db.execute(
                text(
                    "INSERT INTO system_configs (config_key, config_value) "
                    "VALUES (:key, :value)"
                ),
                {"key": key, "value": value},
            )

    db.commit()

    logger.info(f"更新了 {len(req.configs)} 项系统配置")
    return {"code": 0, "message": "配置更新成功"}


@router.get("/app/config/{key}")
def get_single_config(
    key: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin),
):
    """获取单个系统配置值"""
    result = db.execute(
        text(
            "SELECT config_key, config_value, config_type, description "
            "FROM system_configs WHERE config_key = :key"
        ),
        {"key": key},
    ).fetchone()

    if not result:
        raise HTTPException(status_code=404, detail=f"配置项 '{key}' 不存在")

    logger.info(f"查询配置项: {key}")
    return {
        "code": 0,
        "data": {
            "config_key": result[0],
            "config_value": result[1],
            "config_type": result[2],
            "description": result[3],
        },
        "message": "查询成功",
    }
