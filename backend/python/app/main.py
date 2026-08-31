"""
无纸化会议系统 - FastAPI 主应用入口
"""
import os
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import vote_router


# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="无纸化会议系统",
    description="Paperless Meeting System API",
    version="1.0.0",
)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://192.168.0.60:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静态文件（上传的文件）
uploads_dir = r"C:\Users\12482\Desktop\无纸化会议系统\backend\python\uploads"
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# 注册路由
from app.routers import (
    auth_router,
    meetings_router,
    persons_router,
    materials_router,
    process_router,
    communication_router,
    terminals_router,
    archive_router,
    library_router,
    approval_router,
    tools_router,
    accounts_router,
    config_router,
    app_router,
    service_router,
    host_router,
    projector_router,
    waiting_router,
)

# 注册路由 - 区分是否已在路由文件中定义了/app前缀
# 以下路由已在文件中包含 /app/ 前缀，不需要再加prefix
app.include_router(meetings_router.router)
app.include_router(persons_router.router)
app.include_router(process_router.router)
app.include_router(communication_router.router)
app.include_router(terminals_router.router)
app.include_router(library_router.router)
app.include_router(approval_router.router)
app.include_router(config_router.router)
app.include_router(app_router.router)
app.include_router(service_router.router)
app.include_router(host_router.router)
app.include_router(projector_router.router)
app.include_router(waiting_router.router)
app.include_router(vote_router.router)


# 以下路由未在文件中包含 /app/ 前缀，需要加prefix
app.include_router(auth_router.router, prefix="/app")
app.include_router(materials_router.router, prefix="/app")
app.include_router(archive_router.router, prefix="/app")
app.include_router(tools_router.router, prefix="/app")
app.include_router(accounts_router.router, prefix="/app")


@app.get("/app/health")
async def health_check():
    """健康检查"""
    return {"status": "ok", "service": "无纸化会议系统"}


@app.get("/app/")
async def root():
    return {"service": "无纸化会议系统 API", "version": "1.0.0"}
