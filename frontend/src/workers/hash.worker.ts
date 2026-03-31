import SparkMD5 from 'spark-md5'

// Worker 上下文
const ctx = self as unknown as Worker

interface HashProgress {
  progress: number
}

interface HashResult {
  hash: string
}

// 计算文件 hash
async function calculateHash(file: File): Promise<string> {
  const chunkSize = 2 * 1024 * 1024 // 2MB 分片计算 hash
  const chunks = Math.ceil(file.size / chunkSize)
  const spark = new SparkMD5.ArrayBuffer()

  for (let i = 0; i < chunks; i++) {
    const start = i * chunkSize
    const end = Math.min(start + chunkSize, file.size)
    const chunk = file.slice(start, end)
    const buffer = await chunk.arrayBuffer()
    spark.append(buffer)

    // 发送进度
    const progress = ((i + 1) / chunks) * 100
    ctx.postMessage({ type: 'progress', data: { progress } } as HashProgress)
  }

  const hash = spark.end()
  return hash
}

// 监听消息
ctx.onmessage = async (e: MessageEvent) => {
  const { type, data } = e.data

  if (type === 'calculate') {
    const file = data.file as File
    try {
      const hash = await calculateHash(file)
      ctx.postMessage({ type: 'result', data: { hash } } as HashResult)
    } catch (error) {
      ctx.postMessage({ type: 'error', data: { error: (error as Error).message } })
    }
  }
}

export {}