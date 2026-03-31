#!/bin/bash

# 大文件上传 Demo 一键启动脚本

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 启动大文件上传 Demo..."

# 检查后端虚拟环境
if [ ! -d "$PROJECT_DIR/backend/venv" ]; then
    echo "📦 创建后端虚拟环境..."
    cd "$PROJECT_DIR/backend"
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
fi

# 启动后端
echo "🔧 启动后端服务..."
cd "$PROJECT_DIR/backend"
source venv/bin/activate
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
echo "后端 PID: $BACKEND_PID"

# 等待后端启动
sleep 2

# 检查前端依赖
if [ ! -d "$PROJECT_DIR/frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd "$PROJECT_DIR/frontend"
    npm install
fi

# 启动前端
echo "🔧 启动前端服务..."
cd "$PROJECT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!
echo "前端 PID: $FRONTEND_PID"

echo ""
echo "✅ 服务已启动:"
echo "   后端: http://localhost:8000"
echo "   前端: http://localhost:3000"
echo ""
echo "按 Ctrl+C 停止所有服务..."

# 等待子进程
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait