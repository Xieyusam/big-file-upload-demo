// 上传状态枚举
export enum UploadStatus {
  PENDING = 'pending',      // 等待上传
  HASHING = 'hashing',      // 计算 hash
  UPLOADING = 'uploading',  // 上传中
  PAUSED = 'paused',        // 已暂停
  SUCCESS = 'success',      // 上传成功
  ERROR = 'error',          // 上传失败
}

// 文件分片信息
export interface ChunkInfo {
  index: number
  start: number
  end: number
  chunk: Blob
}

// 上传文件信息
export interface UploadFile {
  id: string
  file: File
  name: string
  size: number
  hash: string
  status: UploadStatus
  progress: number
  uploadedChunks: number[]
  totalChunks: number
  speed: number
  errorMsg?: string
}

// 检查文件响应
export interface CheckFileResponse {
  exists: boolean
  uploaded_chunks: number[]
}

// 合并文件响应
export interface MergeFileResponse {
  success: boolean
  message: string
  file_path?: string
}

// 上传配置
export interface UploadConfig {
  chunkSize: number         // 分片大小
  concurrency: number       // 并发数
  maxRetries: number        // 最大重试次数
}