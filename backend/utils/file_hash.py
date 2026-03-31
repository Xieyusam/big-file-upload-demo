import hashlib
from pathlib import Path


UPLOAD_DIR = Path(__file__).parent.parent.parent / "uploads"
CHUNKS_DIR = UPLOAD_DIR / "chunks"
FILES_DIR = UPLOAD_DIR / "files"


def calculate_file_hash(file_path: Path) -> str:
    """计算文件的 MD5 hash"""
    hasher = hashlib.md5()
    with open(file_path, "rb") as f:
        while chunk := f.read(8192):
            hasher.update(chunk)
    return hasher.hexdigest()


def get_chunk_dir(file_hash: str) -> Path:
    """获取分片存储目录"""
    chunk_dir = CHUNKS_DIR / file_hash
    chunk_dir.mkdir(parents=True, exist_ok=True)
    return chunk_dir


def get_chunk_path(file_hash: str, chunk_index: int) -> Path:
    """获取分片文件路径"""
    return get_chunk_dir(file_hash) / f"{chunk_index}.chunk"


def get_file_path(file_name: str) -> Path:
    """获取最终文件存储路径"""
    return FILES_DIR / file_name