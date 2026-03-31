# 大文件上传 Demo

一个完整的 Web 前端大文件上传示例项目，演示现代 Web 应用中处理大文件上传的最佳实践。

## 功能特性

- **分片上传** - 将大文件分成小块上传，提高稳定性和速度
- **断点续传** - 上传中断后可从断点继续，无需重新上传
- **秒传** - 通过文件 hash 检测重复文件，相同内容秒传完成
- **进度显示** - 实时显示上传进度、速度和状态
- **WebWorker** - 使用 WebWorker 计算 hash，不阻塞 UI 界面
- **可暂停恢复** - 支持暂停和恢复上传

## 技术栈

| 前端 | 后端 |
|------|------|
| Vue 3 | Python FastAPI |
| Vite | venv 虚拟环境 |
| TypeScript | uvicorn |
| Axios | aiofiles |

## 项目结构

```
big-file-upload-demo/
├── frontend/                  # Vue 3 前端
│   ├── src/
│   │   ├── components/        # 上传组件
│   │   ├── workers/           # WebWorker
│   │   ├── utils/             # 上传控制器
│   │   ├── api/               # API 封装
│   │   └── types/             # TypeScript 类型
│   └── package.json
│
├── backend/                   # FastAPI 后端
│   ├── main.py                # 应用入口
│   ├── routers/               # API 路由
│   ├── services/              # 文件处理服务
│   ├── models/                # 数据模型
│   ├── utils/                 # 工具函数
│   ├── tests/                 # 单元测试
│   ├── venv/                  # Python 虚拟环境
│   └── requirements.txt
│
├── uploads/                   # 文件存储目录
│   ├── chunks/                # 分片临时存储
│   ├── files/                 # 合并后的完整文件
│   └── hash_map.json          # hash → 文件路径映射（秒传）
│
├── start.sh                   # 一键启动脚本 (Mac/Linux)
├── start.bat                  # 一键启动脚本 (Windows)
└── README.md
```

## 快速开始

### 方式一：一键启动

**Mac/Linux:**
```bash
./start.sh
```

**Windows:**
```cmd
start.bat
```

### 方式二：分别启动

**启动后端:**
```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**启动前端:**
```bash
cd frontend
npm install
npm run dev
```

访问 http://localhost:3000 开始使用。

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/check` | POST | 检查文件是否存在（秒传） |
| `/api/chunk` | POST | 上传文件分片 |
| `/api/merge` | POST | 合并所有分片 |
| `/api/uploaded-chunks/{hash}` | GET | 获取已上传分片列表 |

## 运行测试

**后端测试:**
```bash
cd backend
source venv/bin/activate
pytest
```

**前端测试:**
```bash
cd frontend
npm run test
```

## 上传流程

```
用户选择文件
    ↓
WebWorker 计算 hash (不阻塞 UI)
    ↓
调用 /api/check 检查是否已存在
    ├─ 存在 → 秒传完成
    └─ 不存在 → 获取已上传分片列表
         ↓
    并发上传未完成的分片 (动态调整大小)
         ↓
    所有分片上传完成 → 调用 /api/merge 合并
         ↓
    记录 hash → 文件路径映射
```

## 秒传原理

秒传通过**文件内容 hash** 判断文件是否已存在，而非文件名。

**实现方式：**
1. 前端使用 WebWorker + spark-md5 计算文件的唯一 hash
2. 后端维护 `uploads/hash_map.json`，存储 `hash → 文件路径` 映射
3. 文件合并成功后，记录 hash 到映射表
4. 再次上传时，根据 hash 查找是否已存在相同内容的文件

**优点：**
- 不同文件名但相同内容的文件可以秒传
- 避免重复存储相同文件

## 配置说明

默认上传配置（可在 `frontend/src/utils/uploader.ts` 中修改）:

| 参数 | 默认值 | 说明 |
|------|--------|------|
| chunkSize | 5MB | 分片大小 |
| concurrency | 3 | 并发上传数 |
| maxRetries | 3 | 最大重试次数 |

## License

MIT

## 更多文档

详细的技术实现和代码解析请参阅：[大文件上传实现原理与代码解析](./doc/大文件上传实现原理与代码解析.md)