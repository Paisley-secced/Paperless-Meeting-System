#!/bin/bash
# 无纸化会议系统 - 启动脚本
# 用于系统部署与启动

set -e

# 项目根目录
PROJECT_DIR="/data/share/project"
cd "$PROJECT_DIR"

echo "========================================="
echo "  无纸化会议系统 - 启动中..."
echo "========================================="

# 加载环境变量
if [ -f "$PROJECT_DIR/.env" ]; then
    echo "[INFO] 加载环境变量..."
    set -a
    source "$PROJECT_DIR/.env"
    set +a
fi

# Python虚拟环境
PYTHON_VENV="$PROJECT_DIR/backend/python/.venv"
if [ -d "$PYTHON_VENV" ]; then
    echo "[INFO] 激活Python虚拟环境..."
    export PATH="$PYTHON_VENV/bin:$PATH"
fi

# 防止pyc缓存导致旧代码残留
export PYTHONDONTWRITEBYTECODE=1

# 检查端口占用
PORT=18080
if ss -tlnp | grep -q ":$PORT "; then
    echo "[WARN] 端口 $PORT 已被占用，尝试释放..."
    fuser -k $PORT/tcp 2>/dev/null || true
    sleep 1
fi

# 创建日志目录
mkdir -p "$PROJECT_DIR/logs"

# 启动后端服务
echo "[INFO] 启动后端服务 (端口: $PORT)..."
cd "$PROJECT_DIR/backend/python"
exec .venv/bin/python3 -m uvicorn app.main:app \
    --host 0.0.0.0 \
    --port $PORT \
    --log-level info \
    --workers 1
