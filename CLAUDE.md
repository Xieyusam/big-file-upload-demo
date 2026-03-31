# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

大文件上传示例项目，演示 Web 应用中处理大文件上传的最佳实践。

**核心功能：**
- 分片上传（5MB 分片）
- 断点续传
- 秒传（基于文件内容 hash）
- 进度显示
- 暂停/恢复上传
- WebWorker 计算 hash

**技术栈：**
- 前端：Vue 3 + Vite + TypeScript
- 后端：Python FastAPI（venv 虚拟环境）

## Commands

### 后端

```bash
cd backend
source venv/bin/activate          # 激活虚拟环境 (Windows: venv\Scripts\activate)
pip install -r requirements.txt   # 安装依赖
uvicorn main:app --reload --port 8000  # 启动开发服务器
pytest                            # 运行测试
```

### 前端

```bash
cd frontend
npm install                       # 安装依赖
npm run dev                       # 启动开发服务器 (http://localhost:3000)
npm run build                     # 构建生产版本
npm run test                      # 运行测试
```

## Architecture

### 后端结构

```
backend/
├── main.py              # FastAPI 入口，CORS 配置
├── routers/
│   └── upload.py        # 上传 API 路由
├── services/
│   └── file_service.py  # 分片存储、合并逻辑
├── models/
│   └── schemas.py       # Pydantic 数据模型
├── utils/
│   ├── file_hash.py     # 文件路径工具
│   └── hash_store.py    # hash 持久化存储（秒传）
├── tests/
│   └── test_upload.py   # 单元测试
└── requirements.txt
```

**API 接口：**
| 接口 | 方法 | 功能 |
|------|------|------|
| `/api/check` | POST | 检查文件是否存在（秒传） |
| `/api/chunk` | POST | 上传文件分片 |
| `/api/merge` | POST | 合并所有分片 |
| `/api/uploaded-chunks/{hash}` | GET | 获取已上传分片列表 |

### 前端结构

```
frontend/src/
├── components/
│   ├── FileUpload.vue   # 拖拽上传区域
│   ├── FileList.vue     # 文件列表管理
│   └── ProgressBar.vue  # 进度条
├── workers/
│   └── hash.worker.ts   # WebWorker 计算 hash
├── utils/
│   └── uploader.ts      # 上传控制器（分片、并发、暂停恢复）
├── api/
│   └── upload.ts        # API 请求封装
└── types/
    └── index.ts         # TypeScript 类型定义
```

### 文件存储结构

```
uploads/
├── chunks/              # 分片临时存储
│   └── {file_hash}/     # 按 hash 分目录
│       ├── 0.chunk
│       ├── 1.chunk
│       └── ...
├── files/               # 合并后的完整文件
└── hash_map.json        # hash → 文件路径映射（秒传）
```

## 核心流程

```
用户选择文件
    ↓
WebWorker 计算 hash (不阻塞 UI)
    ↓
调用 /api/check 检查是否已存在
    ├─ 存在 → 秒传完成
    └─ 不存在 → 获取已上传分片列表
         ↓
    并发上传未完成的分片
         ↓
    所有分片上传完成 → 调用 /api/merge 合并
         ↓
    记录 hash 到 hash_map.json
```