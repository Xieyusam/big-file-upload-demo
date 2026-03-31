from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import upload
from utils.file_hash import CHUNKS_DIR, FILES_DIR

# 创建必要的目录
CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
FILES_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="大文件上传 Demo", description="支持分片上传、断点续传、秒传")

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(upload.router)


@app.get("/")
async def root():
    return {"message": "大文件上传 API 服务运行中"}