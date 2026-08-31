"""
投票路由 - 关联议程的投票功能
"""
import json
import logging
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware import get_current_admin, get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["投票"])


# ========== Pydantic 模型 ==========

class VoteSubmitRequest(BaseModel):
    agenda_id: int = Field(..., description="议程ID")
    choices: list[str] = Field(default=None, description="选择的选项列表（单/多选）")
    score: Optional[int] = Field(None, description="评分值（评分投票时使用）")
    # ========== 新增：表格投票 ==========
    votes: Optional[List[dict]] = Field(default=None, description="表格投票数据，格式: [{\"target\": \"科室A\", \"choice\": \"优秀\"}]")


class VoteResultResponse(BaseModel):
    agenda_id: int
    agenda_title: str
    agenda_type: str
    total_participants: int
    options: list[str]
    results: list[dict]
    has_voted: bool = False


# ========== Helper 函数 ==========

def get_vote_type_config(agenda_type: str, config: dict = None) -> dict:
    """
    根据议程类型返回投票配置
    """
    vote_type_map = {
        "逐项表决": {
            "options": ["同意", "不同意"],
            "vote_type": "single",
            "max_choices": 1
        },
        "批量表决": {
            "options": ["同意", "不同意"],
            "vote_type": "multiple",
            "max_choices": 99
        },
        "部门分组测评": {   # ← 修改这里
            "options": [],
            "vote_type": "table",
            "max_choices": 1,
            "default_rows": ["部门A", "部门B", "部门C"],
            "default_columns": ["优秀", "一般", "差"],
            "default_max_excellent": 1
        },
        "评审评分": {
            "options": ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
            "vote_type": "score",
            "max_choices": 1
        },
        "差额评选": {
            "options": [],
            "vote_type": "single",
            "max_choices": 1
        }
    }
    
    base_config = vote_type_map.get(agenda_type, {
        "options": [],
        "vote_type": "single",
        "max_choices": 1
    })

    if agenda_type == "部门分组测评" and config:
        if config.get("rows"):
            base_config["rows"] = config.get("rows")
        if config.get("columns"):
            base_config["columns"] = config.get("columns")
        if config.get("max_excellent") is not None:
            base_config["max_excellent"] = config.get("max_excellent")

    
    # 差额评选从 config 中读取候选人列表
    if agenda_type == "差额评选" and config:
        candidates = config.get("candidates", [])
        if candidates:
            base_config["options"] = candidates
    
    return base_config


# ========== API 接口 ==========

@router.get("/app/agendas/{agenda_id}/vote-config", summary="获取议程投票配置")
def get_agenda_vote_config(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_optional_user),
):
    """获取议程的投票配置"""
    agenda = db.execute(
        text("SELECT id, meeting_id, type, title, status, config FROM agenda_items WHERE id = :id"),
        {"id": agenda_id}
    ).fetchone()
    if not agenda:
        raise HTTPException(status_code=404, detail="议程不存在")
    
    # 解析 config
    config = {}
    if agenda[5]:
        try:
            config = json.loads(agenda[5]) if isinstance(agenda[5], str) else agenda[5]
        except:
            pass
    
    # 获取投票配置
    vote_config = get_vote_type_config(agenda[2], config)
    
    # 检查当前用户是否已投票
    person_id = current_user.get("id") if current_user else None
    has_voted = False
    if person_id:
        record = db.execute(
            text("SELECT id FROM vote_records WHERE agenda_id = :agenda_id AND person_id = :person_id LIMIT 1"),
            {"agenda_id": agenda_id, "person_id": person_id}
        ).fetchone()
        has_voted = record is not None
    
    return {
        "code": 0,
        "data": {
            "agenda_id": agenda[0],
            "agenda_title": agenda[3],
            "agenda_type": agenda[2],
            "agenda_status": agenda[4],
            "vote_config": vote_config,
            "has_voted": has_voted,
        }
    }


@router.post("/app/vote/submit", summary="提交投票")
def submit_vote(
    req: VoteSubmitRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_optional_user),
):
    """提交投票"""
    import traceback
    try:
        person_id = current_user.get("id") if current_user else None
        if not person_id:
            raise HTTPException(status_code=401, detail="请先登录")
        
        # 检查议程是否存在且状态为进行中
        agenda = db.execute(
            text("SELECT id, type, status, config FROM agenda_items WHERE id = :id"),
            {"id": req.agenda_id}
        ).fetchone()
        if not agenda:
            raise HTTPException(status_code=404, detail="议程不存在")
        
        if agenda[2] != "进行中":
            raise HTTPException(status_code=400, detail="议程未开始或已结束，无法投票")
        
        # 获取投票配置
        config = {}
        if agenda[3]:
            try:
                config = json.loads(agenda[3]) if isinstance(agenda[3], str) else agenda[3]
            except:
                pass
        
        vote_config = get_vote_type_config(agenda[1], config)
        vote_type = vote_config.get("vote_type", "single")
        
        # ========== 表格投票（述职测评打分） ==========
        if vote_type == "table" and req.votes:
            # 获取配置
            rows = vote_config.get("rows", [])
            columns = vote_config.get("columns", ["优秀", "一般", "差"])
            max_excellent = vote_config.get("max_excellent", 1)
            
            # 校验 rows 是否为空
            if not rows:
                raise HTTPException(status_code=400, detail="投票配置错误：未设置评价对象（rows）")
            
            # 验证：每个评委对每个对象只能投一次
            target_choice_map = {}
            for vote in req.votes:
                target = vote.get("target")
                choice = vote.get("choice")
                if not target or not choice:
                    raise HTTPException(status_code=400, detail="投票数据格式错误")
                if target not in rows:
                    raise HTTPException(status_code=400, detail=f"无效的评价对象: {target}")
                if choice not in columns:
                    raise HTTPException(status_code=400, detail=f"无效的选项: {choice}")
                if target in target_choice_map:
                    raise HTTPException(status_code=400, detail=f"重复评价同一对象: {target}")
                target_choice_map[target] = choice
            
            # 校验优秀人数是否超过上限
            excellent_count = sum(1 for c in target_choice_map.values() if c == "优秀")
            if excellent_count > max_excellent:
                raise HTTPException(
                    status_code=400, 
                    detail=f"优秀人数不能超过 {max_excellent} 人，当前已选 {excellent_count} 人"
                )
            
            # 先删除该评委的所有旧投票记录
            db.execute(
                text("DELETE FROM vote_records WHERE agenda_id = :agenda_id AND person_id = :person_id"),
                {"agenda_id": req.agenda_id, "person_id": person_id}
            )
            
            # 插入新记录（每行一条）
            for target, choice in target_choice_map.items():
                db.execute(
                    text("""
                        INSERT INTO vote_records (agenda_id, person_id, choice, target)
                        VALUES (:agenda_id, :person_id, :choice, :target)
                    """),
                    {"agenda_id": req.agenda_id, "person_id": person_id, "choice": choice, "target": target}
                )
            
            db.commit()
            logger.info(f"表格投票提交成功: agenda_id={req.agenda_id}, person_id={person_id}, 共{len(req.votes)}项")
            return {"code": 0, "message": "投票成功"}
        
        # ========== 原有投票逻辑（单选/多选/评分） ==========
        options = vote_config.get("options", [])
        
        if req.choices:
            for choice in req.choices:
                if choice not in options and agenda[1] != "差额评选":
                    raise HTTPException(status_code=400, detail=f"选项 '{choice}' 无效")
        
        # 检查是否已投票
        existing = db.execute(
            text("SELECT id FROM vote_records WHERE agenda_id = :agenda_id AND person_id = :person_id LIMIT 1"),
            {"agenda_id": req.agenda_id, "person_id": person_id}
        ).fetchone()
        if existing:
            db.execute(
                text("DELETE FROM vote_records WHERE agenda_id = :agenda_id AND person_id = :person_id"),
                {"agenda_id": req.agenda_id, "person_id": person_id}
            )
        
        if req.choices:
            for choice in req.choices:
                db.execute(
                    text("""
                        INSERT INTO vote_records (agenda_id, person_id, choice)
                        VALUES (:agenda_id, :person_id, :choice)
                    """),
                    {"agenda_id": req.agenda_id, "person_id": person_id, "choice": choice}
                )
        elif req.score is not None:
            db.execute(
                text("""
                    INSERT INTO vote_records (agenda_id, person_id, choice, score)
                    VALUES (:agenda_id, :person_id, :choice, :score)
                """),
                {"agenda_id": req.agenda_id, "person_id": person_id, "choice": str(req.score), "score": req.score}
            )
        
        db.commit()
        logger.info(f"投票提交成功: agenda_id={req.agenda_id}, person_id={person_id}")
        return {"code": 0, "message": "投票成功"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"投票异常: {e}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"服务器内部错误: {str(e)}")


@router.get("/app/agendas/{agenda_id}/vote-result", summary="获取投票结果")
def get_vote_result(
    agenda_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_optional_user),
):
    """获取议程投票结果"""
    agenda = db.execute(
        text("SELECT id, type, title, status, config FROM agenda_items WHERE id = :id"),
        {"id": agenda_id}
    ).fetchone()
    if not agenda:
        raise HTTPException(status_code=404, detail="议程不存在")
    
    config = {}
    if agenda[4]:
        try:
            config = json.loads(agenda[4]) if isinstance(agenda[4], str) else agenda[4]
        except:
            pass
    
    vote_config = get_vote_type_config(agenda[1], config)
    vote_type = vote_config.get("vote_type", "single")
    
    person_id = current_user.get("id") if current_user else None
    has_voted = False
    if person_id:
        record = db.execute(
            text("SELECT id FROM vote_records WHERE agenda_id = :agenda_id AND person_id = :person_id LIMIT 1"),
            {"agenda_id": agenda_id, "person_id": person_id}
        ).fetchone()
        has_voted = record is not None
    
    # ========== 表格投票结果 ==========
    if vote_type == "table":
        rows = vote_config.get("rows", [])
        columns = vote_config.get("columns", ["优秀", "一般", "差"])
        
        # 统计每个对象的每个选项的票数
        results = []
        for target in rows:
            target_result = {"target": target}
            for col in columns:
                count_row = db.execute(
                    text("SELECT COUNT(*) FROM vote_records WHERE agenda_id = :agenda_id AND target = :target AND choice = :choice"),
                    {"agenda_id": agenda_id, "target": target, "choice": col}
                ).fetchone()
                target_result[col] = count_row[0] if count_row else 0
            results.append(target_result)
        
        # 总投票人数（至少投了一项的评委数）
        total_row = db.execute(
            text("SELECT COUNT(DISTINCT person_id) FROM vote_records WHERE agenda_id = :agenda_id"),
            {"agenda_id": agenda_id}
        ).fetchone()
        total_participants = total_row[0] if total_row else 0
        
        return {
            "code": 0,
            "data": {
                "agenda_id": agenda[0],
                "agenda_title": agenda[2],
                "agenda_type": agenda[1],
                "vote_type": "table",
                "total_participants": total_participants,
                "rows": rows,
                "columns": columns,
                "results": results,
                "has_voted": has_voted,
            }
        }
    
    # ========== 原有投票结果逻辑 ==========
    options = vote_config.get("options", [])
    results = []
    for opt in options:
        count_row = db.execute(
            text("SELECT COUNT(*) FROM vote_records WHERE agenda_id = :agenda_id AND choice = :choice"),
            {"agenda_id": agenda_id, "choice": opt}
        ).fetchone()
        results.append({
            "option": opt,
            "count": count_row[0] if count_row else 0,
        })
    
    total_row = db.execute(
        text("SELECT COUNT(DISTINCT person_id) FROM vote_records WHERE agenda_id = :agenda_id"),
        {"agenda_id": agenda_id}
    ).fetchone()
    total_participants = total_row[0] if total_row else 0
    
    return {
        "code": 0,
        "data": {
            "agenda_id": agenda[0],
            "agenda_title": agenda[2],
            "agenda_type": agenda[1],
            "vote_type": "single",
            "total_participants": total_participants,
            "options": options,
            "results": results,
            "has_voted": has_voted,
        }
    }
