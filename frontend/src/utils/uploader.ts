import { checkFile, uploadChunk, mergeFile } from '../api/upload'
import type { UploadFile, UploadConfig, ChunkInfo } from '../types'
import { UploadStatus } from '../types'

// 默认上传配置
const DEFAULT_CONFIG: UploadConfig = {
  chunkSize: 5 * 1024 * 1024,     // 5MB
  concurrency: 3,                 // 3 个并发
  maxRetries: 3,                  // 最大重试 3 次
  minChunkSize: 2 * 1024 * 1024,  // 最小 2MB
  maxChunkSize: 10 * 1024 * 1024, // 最大 10MB
}

// 创建上传器类
export class Uploader {
  private config: UploadConfig
  private uploadQueue: Map<string, UploadFile> = new Map()
  private abortControllers: Map<string, AbortController> = new Map()
  private currentSpeed: number = 0

  constructor(config: Partial<UploadConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  // 添加文件到上传队列
  addFile(file: File): UploadFile {
    const uploadFile: UploadFile = {
      id: `${file.name}-${file.size}-${Date.now()}`,
      file,
      name: file.name,
      size: file.size,
      hash: '',
      status: UploadStatus.PENDING,
      progress: 0,
      uploadedChunks: [],
      totalChunks: Math.ceil(file.size / this.config.chunkSize),
      speed: 0,
    }
    this.uploadQueue.set(uploadFile.id, uploadFile)
    return uploadFile
  }

  // 计算文件 hash（使用 WebWorker）
  async calculateHash(uploadFile: UploadFile, onProgress?: (progress: number) => void): Promise<string> {
    uploadFile.status = UploadStatus.HASHING

    // 创建 WebWorker
    const worker = new Worker(
      new URL('../workers/hash.worker.ts', import.meta.url),
      { type: 'module' }
    )

    return new Promise((resolve, reject) => {
      worker.onmessage = (e) => {
        const { type, data } = e.data
        if (type === 'progress') {
          onProgress?.(data.progress)
        } else if (type === 'result') {
          uploadFile.hash = data.hash
          uploadFile.status = UploadStatus.PENDING
          worker.terminate()
          resolve(data.hash)
        } else if (type === 'error') {
          uploadFile.status = UploadStatus.ERROR
          uploadFile.errorMsg = data.error
          worker.terminate()
          reject(new Error(data.error))
        }
      }

      worker.postMessage({ type: 'calculate', data: { file: uploadFile.file } })
    })
  }

  // 开始上传
  async startUpload(uploadFile: UploadFile, onProgress?: (file: UploadFile) => void): Promise<void> {
    const hash = uploadFile.hash || await this.calculateHash(uploadFile)

    // 检查文件是否存在（秒传）
    const checkResult = await checkFile(hash, uploadFile.name, uploadFile.size)
    if (checkResult.exists) {
      uploadFile.status = UploadStatus.SUCCESS
      uploadFile.progress = 100
      onProgress?.(uploadFile)
      return
    }

    // 获取已上传的分片（断点续传）
    uploadFile.uploadedChunks = checkResult.uploaded_chunks
    uploadFile.totalChunks = Math.ceil(uploadFile.size / this.config.chunkSize)
    uploadFile.status = UploadStatus.UPLOADING

    // 创建 AbortController（用于取消请求）
    const abortController = new AbortController()
    this.abortControllers.set(uploadFile.id, abortController)

    // 创建分片列表
    const chunks: ChunkInfo[] = []
    for (let i = 0; i < uploadFile.totalChunks; i++) {
      if (uploadFile.uploadedChunks.includes(i)) continue
      const start = i * this.config.chunkSize
      const end = Math.min(start + this.config.chunkSize, uploadFile.size)
      chunks.push({
        index: i,
        start,
        end,
        chunk: uploadFile.file.slice(start, end),
      })
    }

    // 并发上传分片
    await this.uploadChunks(uploadFile, chunks, abortController.signal, onProgress)

    // 合并文件
    if (uploadFile.status === UploadStatus.UPLOADING) {
      const mergeResult = await mergeFile(hash, uploadFile.name, uploadFile.totalChunks, uploadFile.size)
      if (mergeResult.success) {
        uploadFile.status = UploadStatus.SUCCESS
        uploadFile.progress = 100
      } else {
        uploadFile.status = UploadStatus.ERROR
        uploadFile.errorMsg = mergeResult.message
      }
      onProgress?.(uploadFile)
    }
  }

  // 并发上传分片
  private async uploadChunks(
    uploadFile: UploadFile,
    chunks: ChunkInfo[],
    signal: AbortSignal,
    onProgress?: (file: UploadFile) => void
  ): Promise<void> {
    let completed = uploadFile.uploadedChunks.length
    const total = uploadFile.totalChunks
    let lastTime = Date.now()
    let lastCompleted = completed
    const maxRetries = this.config.maxRetries

    // 检查是否已取消
    const checkCancelled = () => {
      if (signal.aborted) {
        uploadFile.status = UploadStatus.PAUSED
        throw new Error('Upload cancelled')
      }
    }

    // 上传单个分片（带重试）
    const uploadSingleChunk = async (chunk: ChunkInfo, retries = 0): Promise<void> => {
      checkCancelled()

      try {
        await uploadChunk(uploadFile.hash, chunk.index, chunk.chunk, signal)
        uploadFile.uploadedChunks.push(chunk.index)
        completed++

        // 计算速度
        const now = Date.now()
        const timeDiff = (now - lastTime) / 1000
        const chunkSize = chunk.end - chunk.start
        if (timeDiff > 0.5) {
          this.currentSpeed = ((completed - lastCompleted) * chunkSize) / timeDiff
          uploadFile.speed = this.currentSpeed
          lastTime = now
          lastCompleted = completed
        }

        // 更新进度
        uploadFile.progress = Math.round((completed / total) * 100)
        onProgress?.(uploadFile)
      } catch (error) {
        // 如果是取消导致的错误，直接抛出
        if (signal.aborted) {
          uploadFile.status = UploadStatus.PAUSED
          throw error
        }

        // 重试逻辑
        if (retries < maxRetries) {
          console.log(`分片 ${chunk.index} 上传失败，重试 ${retries + 1}/${maxRetries}`)
          await new Promise(resolve => setTimeout(resolve, 1000 * (retries + 1))) // 指数退避
          return uploadSingleChunk(chunk, retries + 1)
        } else {
          uploadFile.status = UploadStatus.ERROR
          uploadFile.errorMsg = `分片 ${chunk.index} 上传失败`
          throw error
        }
      }
    }

    // 并发控制：每次最多 concurrency 个请求
    const concurrentUpload = async () => {
      const executing: Promise<void>[] = []

      for (const chunk of chunks) {
        checkCancelled()

        const promise = uploadSingleChunk(chunk).catch(err => {
          // 如果是取消错误，不放入 executing
          if (signal.aborted) return
          throw err
        })
        executing.push(promise)

        // 当达到并发限制时，等待任意一个完成
        if (executing.length >= this.config.concurrency) {
          await Promise.race(executing)
          // 移除已完成的 promise
          const finished = executing.filter(p => {
            // 检查 promise 是否已完成（通过捕获错误判断）
            let done = false
            p.then(() => { done = true }).catch(() => { done = true })
            return done
          })
          finished.forEach(p => {
            const idx = executing.indexOf(p)
            if (idx > -1) executing.splice(idx, 1)
          })
        }
      }

      // 等待所有剩余请求完成
      await Promise.all(executing)
    }

    try {
      await concurrentUpload()
    } catch (error) {
      if (!signal.aborted) {
        throw error
      }
    }
  }

  // 暂停上传
  pauseUpload(uploadFile: UploadFile): void {
    const controller = this.abortControllers.get(uploadFile.id)
    if (controller) {
      controller.abort()
      uploadFile.status = UploadStatus.PAUSED
    }
  }

  // 恢复上传
  async resumeUpload(uploadFile: UploadFile, onProgress?: (file: UploadFile) => void): Promise<void> {
    uploadFile.status = UploadStatus.UPLOADING
    const abortController = new AbortController()
    this.abortControllers.set(uploadFile.id, abortController)
    await this.startUpload(uploadFile, onProgress)
  }

  // 移除文件
  removeFile(uploadFile: UploadFile): void {
    this.pauseUpload(uploadFile)
    this.uploadQueue.delete(uploadFile.id)
    this.abortControllers.delete(uploadFile.id)
  }
}

// 创建单例
export const uploader = new Uploader()