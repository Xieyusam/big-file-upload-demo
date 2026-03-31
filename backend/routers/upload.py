from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from models.schemas import (
    CheckFileRequest,
    CheckFileResponse,
    MergeFileRequest,
    MergeFileResponse,
)
from services.file_service import (
    save_chunk,
    get_uploaded_chunks,
    merge_chunks,
)
from utils.file_hash import FILES_DIR
from utils.hash_store import find_file_by_hash, record_file_hash

router = APIRouter(prefix="/api", tags=["upload"])


@router.post("/check", response_model=CheckFileResponse)
async def check_file(request: CheckFileRequest):
    """检查文件是否存在（秒传）"""
    # 根据 hash 查找是否已存在相同内容的文件
    existing_file = find_file_by_hash(request.file_hash)
    if existing_file:
        # 文件已存在，秒传
        return CheckFileResponse(exists=True, uploaded_chunks=[])

    # 检查是否有已上传的分片（断点续传）
    uploaded_chunks = get_uploaded_chunks(request.file_hash)
    return CheckFileResponse(exists=False, uploaded_chunks=uploaded_chunks)


@router.post("/chunk")
async def upload_chunk(
    file_hash: str = Form(...),
    chunk_index: int = Form(...),
    chunk: UploadFile = File(...),
):
    """上传文件分片"""
    chunk_data = await chunk.read()
    await save_chunk(file_hash, chunk_index, chunk_data)
    return {"success": True, "message": f"分片 {chunk_index} 上传成功"}


@router.get("/uploaded-chunks/{file_hash}")
async def get_uploaded_chunks_api(file_hash: str):
    """获取已上传的分片列表"""
    chunks = get_uploaded_chunks(file_hash)
    return {"uploaded_chunks": chunks}


@router.post("/merge", response_model=MergeFileResponse)
async def merge_file(request: MergeFileRequest):
    """合并所有分片"""
    try:
        file_path = await merge_chunks(
            request.file_hash, request.file_name, request.total_chunks
        )
        # 记录文件 hash，用于后续秒传
        record_file_hash(request.file_hash, str(file_path))
        return MergeFileResponse(
            success=True,
            message="文件合并成功",
            file_path=str(file_path),
        )
    except Exception as e:
        return MergeFileResponse(success=False, message=str(e))