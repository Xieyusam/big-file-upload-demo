import pytest
from httpx import AsyncClient, ASGITransport
from main import app
from utils.file_hash import CHUNKS_DIR, FILES_DIR
from utils.hash_store import load_hash_map, save_hash_map, HASH_MAP_FILE


@pytest.fixture
def setup_dirs():
    """确保目录存在并清理旧测试数据"""
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    FILES_DIR.mkdir(parents=True, exist_ok=True)

    # 清理测试数据
    for chunk_dir in CHUNKS_DIR.iterdir():
        if chunk_dir.is_dir() and chunk_dir.name.startswith("test_"):
            for f in chunk_dir.iterdir():
                f.unlink()
            chunk_dir.rmdir()

    for file in FILES_DIR.iterdir():
        if file.name.startswith("test_") or file.name.startswith("instant_"):
            file.unlink()

    # 清理 hash 映射中的测试数据
    if HASH_MAP_FILE.exists():
        hash_map = load_hash_map()
        test_hashes = [h for h in hash_map if h.startswith("test_") or h.startswith("instant_")]
        for h in test_hashes:
            del hash_map[h]
        save_hash_map(hash_map)


@pytest.fixture
async def client():
    """创建测试客户端"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.mark.asyncio
async def test_check_file_not_exists(client, setup_dirs):
    """测试检查不存在文件"""
    response = await client.post(
        "/api/check",
        json={
            "file_hash": "test_hash_123",
            "file_name": "test_file.txt",
            "file_size": 1024,
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["exists"] is False
    assert data["uploaded_chunks"] == []


@pytest.mark.asyncio
async def test_upload_chunk(client, setup_dirs):
    """测试上传分片"""
    chunk_data = b"test chunk content"
    response = await client.post(
        "/api/chunk",
        data={"file_hash": "test_upload_hash", "chunk_index": 0},
        files={"chunk": ("chunk", chunk_data, "application/octet-stream")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True

    # 验证分片文件存在
    chunk_path = CHUNKS_DIR / "test_upload_hash" / "0.chunk"
    assert chunk_path.exists()


@pytest.mark.asyncio
async def test_get_uploaded_chunks(client, setup_dirs):
    """测试获取已上传分片列表"""
    # 先上传几个分片
    for i in range(3):
        await client.post(
            "/api/chunk",
            data={"file_hash": "test_list_hash", "chunk_index": i},
            files={"chunk": ("chunk", b"data", "application/octet-stream")}
        )

    # 获取分片列表
    response = await client.get("/api/uploaded-chunks/test_list_hash")

    assert response.status_code == 200
    data = response.json()
    assert sorted(data["uploaded_chunks"]) == [0, 1, 2]


@pytest.mark.asyncio
async def test_merge_file(client, setup_dirs):
    """测试合并文件"""
    # 上传所有分片
    for i in range(5):
        await client.post(
            "/api/chunk",
            data={"file_hash": "test_merge_hash_unique", "chunk_index": i},
            files={"chunk": ("chunk", f"chunk_{i}".encode(), "application/octet-stream")}
        )

    # 合并文件
    response = await client.post(
        "/api/merge",
        json={
            "file_hash": "test_merge_hash_unique",
            "file_name": "test_merged_unique.txt",
            "total_chunks": 5,
            "file_size": 50,
        }
    )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True, f"Merge failed: {data.get('message')}"

    # 验证合并后的文件
    file_path = FILES_DIR / "test_merged_unique.txt"
    assert file_path.exists()
    content = file_path.read_text()
    assert content == "chunk_0chunk_1chunk_2chunk_3chunk_4"

    # 验证 hash 已记录
    hash_map = load_hash_map()
    assert "test_merge_hash_unique" in hash_map


@pytest.mark.asyncio
async def test_instant_upload(client, setup_dirs):
    """测试秒传 - 基于 hash 判断"""
    # 先上传并合并一个文件
    for i in range(2):
        await client.post(
            "/api/chunk",
            data={"file_hash": "instant_hash_test", "chunk_index": i},
            files={"chunk": ("chunk", b"data", "application/octet-stream")}
        )
    await client.post(
        "/api/merge",
        json={
            "file_hash": "instant_hash_test",
            "file_name": "instant_test.txt",
            "total_chunks": 2,
            "file_size": 8,
        }
    )

    # 再次检查相同 hash 的文件（不同文件名）
    response = await client.post(
        "/api/check",
        json={
            "file_hash": "instant_hash_test",
            "file_name": "different_name.txt",  # 文件名不同
            "file_size": 8,
        }
    )

    assert response.status_code == 200
    data = response.json()
    assert data["exists"] is True  # 秒传生效！


@pytest.mark.asyncio
async def test_instant_upload_different_hash(client, setup_dirs):
    """测试不同 hash 的文件不会秒传"""
    # 先上传并合并一个文件
    for i in range(2):
        await client.post(
            "/api/chunk",
            data={"file_hash": "original_hash", "chunk_index": i},
            files={"chunk": ("chunk", b"data", "application/octet-stream")}
        )
    await client.post(
        "/api/merge",
        json={
            "file_hash": "original_hash",
            "file_name": "original.txt",
            "total_chunks": 2,
            "file_size": 8,
        }
    )

    # 检查不同 hash 的文件（相同文件名）
    response = await client.post(
        "/api/check",
        json={
            "file_hash": "different_hash",  # hash 不同
            "file_name": "original.txt",    # 文件名相同
            "file_size": 8,
        }
    )

    assert response.status_code == 200
    data = response.json()
    assert data["exists"] is False  # 不会秒传