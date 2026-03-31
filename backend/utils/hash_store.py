import json
from pathlib import Path
from typing import Optional

# hash 映射文件路径
HASH_MAP_FILE = Path(__file__).parent.parent.parent / "uploads" / "hash_map.json"


def load_hash_map() -> dict[str, str]:
    """加载 hash 映射"""
    if HASH_MAP_FILE.exists():
        with open(HASH_MAP_FILE, "r") as f:
            return json.load(f)
    return {}


def save_hash_map(hash_map: dict[str, str]) -> None:
    """保存 hash 映射"""
    HASH_MAP_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(HASH_MAP_FILE, "w") as f:
        json.dump(hash_map, f, indent=2)


def record_file_hash(file_hash: str, file_path: str) -> None:
    """记录文件 hash"""
    hash_map = load_hash_map()
    hash_map[file_hash] = file_path
    save_hash_map(hash_map)


def find_file_by_hash(file_hash: str) -> Optional[str]:
    """根据 hash 查找文件路径"""
    hash_map = load_hash_map()
    return hash_map.get(file_hash)


def remove_file_hash(file_hash: str) -> None:
    """删除文件 hash 记录"""
    hash_map = load_hash_map()
    if file_hash in hash_map:
        del hash_map[file_hash]
        save_hash_map(hash_map)