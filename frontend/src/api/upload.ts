import axios from 'axios'
import type { CheckFileResponse, MergeFileResponse } from '../types'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

// 检查文件是否存在（秒传）
export async function checkFile(fileHash: string, fileName: string, fileSize: number): Promise<CheckFileResponse> {
  const response = await api.post('/check', {
    file_hash: fileHash,
    file_name: fileName,
    file_size: fileSize,
  })
  return response.data
}

// 上传分片
export async function uploadChunk(
  fileHash: string,
  chunkIndex: number,
  chunk: Blob,
  signal?: AbortSignal
): Promise<{ success: boolean; message: string }> {
  const formData = new FormData()
  formData.append('file_hash', fileHash)
  formData.append('chunk_index', chunkIndex.toString())
  formData.append('chunk', chunk)

  const response = await api.post('/chunk', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    signal, // 支持 AbortSignal，用于取消请求
  })
  return response.data
}

// 合并文件
export async function mergeFile(
  fileHash: string,
  fileName: string,
  totalChunks: number,
  fileSize: number
): Promise<MergeFileResponse> {
  const response = await api.post('/merge', {
    file_hash: fileHash,
    file_name: fileName,
    total_chunks: totalChunks,
    file_size: fileSize,
  })
  return response.data
}

// 获取已上传的分片列表
export async function getUploadedChunks(fileHash: string): Promise<{ uploaded_chunks: number[] }> {
  const response = await api.get(`/uploaded-chunks/${fileHash}`)
  return response.data
}