from pydantic import BaseModel
from typing import Optional


class CheckFileRequest(BaseModel):
    """检查文件是否存在请求"""
    file_hash: str
    file_name: str
    file_size: int


class CheckFileResponse(BaseModel):
    """检查文件是否存在响应"""
    exists: bool
    uploaded_chunks: list[int] = []


class UploadChunkRequest(BaseModel):
    """上传分片请求"""
    file_hash: str
    chunk_index: int
    chunk_hash: Optional[str] = None


class MergeFileRequest(BaseModel):
    """合并文件请求"""
    file_hash: str
    file_name: str
    total_chunks: int
    file_size: int


class MergeFileResponse(BaseModel):
    """合并文件响应"""
    success: bool
    message: str
    file_path: Optional[str] = None