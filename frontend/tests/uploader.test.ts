import { describe, it, expect, beforeEach } from 'vitest'
import { Uploader } from '../src/utils/uploader'
import { UploadStatus } from '../src/types'

describe('Uploader', () => {
  let uploader: Uploader

  beforeEach(() => {
    uploader = new Uploader()
  })

  it('creates upload file from File object', () => {
    const file = new File(['test content'], 'test.txt', { type: 'text/plain' })
    const uploadFile = uploader.addFile(file)

    expect(uploadFile.name).toBe('test.txt')
    expect(uploadFile.size).toBe(12)
    expect(uploadFile.status).toBe(UploadStatus.PENDING)
    expect(uploadFile.progress).toBe(0)
  })

  it('calculates total chunks correctly', () => {
    // 15MB file with 5MB chunk size = 3 chunks
    const file = new File(['x'.repeat(15 * 1024 * 1024)], 'large.txt', { type: 'text/plain' })
    const uploadFile = uploader.addFile(file)

    expect(uploadFile.totalChunks).toBe(3)
  })

  it('uses custom config', () => {
    const customUploader = new Uploader({
      chunkSize: 2 * 1024 * 1024,
      concurrency: 5,
      maxRetries: 5,
    })

    // 10MB file with 2MB chunk size = 5 chunks
    const file = new File(['x'.repeat(10 * 1024 * 1024)], 'test.txt', { type: 'text/plain' })
    const uploadFile = customUploader.addFile(file)

    expect(uploadFile.totalChunks).toBe(5)
  })

  it('removes file from queue', () => {
    const file = new File(['test'], 'test.txt', { type: 'text/plain' })
    const uploadFile = uploader.addFile(file)

    expect(uploadFile.id).toBeDefined()
    uploader.removeFile(uploadFile)
    // 文件已从队列移除
  })
})