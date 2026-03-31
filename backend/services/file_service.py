import aiofiles
from pathlib import Path
from typing import Optional
from utils.file_hash import get_chunk_dir, get_chunk_path, get_file_path, FILES_DIR


async def save_chunk(file_hash: str, chunk_index: int, chunk_data: bytes) -> Path:
    """保存文件分片"""
    chunk_path = get_chunk_path(file_hash, chunk_index)
    async with aiofiles.open(chunk_path, "wb") as f:
        await f.write(chunk_data)
    return chunk_path


def get_uploaded_chunks(file_hash: str) -> list[int]:
    """获取已上传的分片索引列表"""
    chunk_dir = get_chunk_dir(file_hash)
    chunks = []
    if chunk_dir.exists():
        for file in chunk_dir.iterdir():
            if file.suffix == ".chunk":
                try:
                    index = int(file.stem)
                    chunks.append(index)
                except ValueError:
                    continue
    return sorted(chunks)


async def merge_chunks(file_hash: str, file_name: str, total_chunks: int) -> Path:
    """合并所有分片"""
    chunk_dir = get_chunk_dir(file_hash)
    file_path = get_file_path(file_name)

    # 处理文件名冲突
    if file_path.exists():
        base_name = file_path.stem
        extension = file_path.suffix
        counter = 1
        while file_path.exists():
            file_path = FILES_DIR / f"{base_name}_{counter}{extension}"
            counter += 1

    async with aiofiles.open(file_path, "wb") as outfile:
        for i in range(total_chunks):
            chunk_path = chunk_dir / f"{i}.chunk"
            async with aiofiles.open(chunk_path, "rb") as infile:
                data = await infile.read()
                await outfile.write(data)

    # 清理分片目录
    for chunk_file in chunk_dir.iterdir():
        chunk_file.unlink()
    chunk_dir.rmdir()

    return file_path


def check_file_exists(file_hash: str) -> Optional[Path]:
    """检查文件是否已存在（秒传）"""
    # 检查是否有完整文件记录
    # 实际项目中应该用数据库存储 hash -> file_path 映射
    # 这里简化处理，检查分片目录是否存在且包含所有分片
    chunk_dir = get_chunk_dir(file_hash)
    if chunk_dir.exists():
        return None  # 有分片，但未合并
    return None


def is_file_complete(file_hash: str, total_chunks: int) -> bool:
    """检查分片是否全部上传完成"""
    uploaded = get_uploaded_chunks(file_hash)
    return len(uploaded) == total_chunks