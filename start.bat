@echo off
REM 大文件上传 Demo 一键启动脚本 (Windows)

echo 🚀 启动大文件上传 Demo...

cd /d %~dp0

REM 检查后端虚拟环境
if not exist "backend\venv" (
    echo 📦 创建后端虚拟环境...
    cd backend
    python -m venv venv
    call venv\Scripts\activate
    pip install -r requirements.txt
    cd ..
)

REM 启动后端
echo 🔧 启动后端服务...
cd backend
call venv\Scripts\activate
start "Backend" cmd /k uvicorn main:app --reload --port 8000
cd ..

REM 等待后端启动
timeout /t 2 /nobreak > nul

REM 检查前端依赖
if not exist "frontend\node_modules" (
    echo 📦 安装前端依赖...
    cd frontend
    npm install
    cd ..
)

REM 启动前端
echo 🔧 启动前端服务...
cd frontend
start "Frontend" cmd /k npm run dev
cd ..

echo.
echo ✅ 服务已启动:
echo    后端: http://localhost:8000
echo    前端: http://localhost:3000
echo.
echo 关闭命令窗口即可停止服务

pause