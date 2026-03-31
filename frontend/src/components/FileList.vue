<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import type { UploadFile } from '../types'
import { UploadStatus } from '../types'
import { uploader } from '../utils/uploader'
import ProgressBar from './ProgressBar.vue'

const files = ref<UploadFile[]>([])

// 格式化文件大小
function formatSize(size: number): string {
  const MB = 1024 * 1024
  const KB = 1024
  if (size > MB) {
    return `${(size / MB).toFixed(2)} MB`
  }
  return `${(size / KB).toFixed(2)} KB`
}

// 添加文件后开始上传
function handleFileAdd(file: UploadFile) {
  files.value.push(file)
  startUpload(file)
}

// 暴露给父组件
defineExpose({ handleFileAdd })

// 开始上传
async function startUpload(file: UploadFile) {
  try {
    await uploader.startUpload(file, (updatedFile) => {
      // 更新文件状态
      const index = files.value.findIndex(f => f.id === updatedFile.id)
      if (index !== -1) {
        files.value[index] = { ...updatedFile }
      }
    })
  } catch (error) {
    console.error('上传失败:', error)
  }
}

// 暂停上传
function pauseUpload(file: UploadFile) {
  uploader.pauseUpload(file)
}

// 恢复上传
async function resumeUpload(file: UploadFile) {
  file.status = UploadStatus.UPLOADING
  await uploader.resumeUpload(file, (updatedFile) => {
    const index = files.value.findIndex(f => f.id === updatedFile.id)
    if (index !== -1) {
      files.value[index] = { ...updatedFile }
    }
  })
}

// 移除文件
function removeFile(file: UploadFile) {
  uploader.removeFile(file)
  const index = files.value.findIndex(f => f.id === file.id)
  if (index !== -1) {
    files.value.splice(index, 1)
  }
}

// 清理已完成文件
function clearCompleted() {
  files.value = files.value.filter(f => f.status !== UploadStatus.SUCCESS)
}

// 清理所有文件
function clearAll() {
  files.value.forEach(f => uploader.removeFile(f))
  files.value = []
}

onUnmounted(() => {
  clearAll()
})
</script>

<template>
  <div class="file-list">
    <div v-if="files.length" class="file-actions">
      <button class="action-btn" @click="clearCompleted">清除已完成</button>
      <button class="action-btn danger" @click="clearAll">清除全部</button>
    </div>

    <div v-if="!files.length" class="empty-hint">
      请添加文件开始上传
    </div>

    <div v-for="file in files" :key="file.id" class="file-item">
      <div class="file-info">
        <span class="file-name">{{ file.name }}</span>
        <span class="file-size">{{ formatSize(file.size) }}</span>
      </div>

      <ProgressBar
        :progress="file.progress"
        :status="file.status"
        :speed="file.speed"
      />

      <div v-if="file.errorMsg" class="file-error">
        {{ file.errorMsg }}
      </div>

      <div class="file-controls">
        <button
          v-if="file.status === UploadStatus.UPLOADING"
          class="control-btn"
          @click="pauseUpload(file)"
        >
          暂停
        </button>
        <button
          v-if="file.status === UploadStatus.PAUSED"
          class="control-btn primary"
          @click="resumeUpload(file)"
        >
          恢复
        </button>
        <button
          v-if="file.status === UploadStatus.ERROR"
          class="control-btn primary"
          @click="startUpload(file)"
        >
          重试
        </button>
        <button
          v-if="file.status !== UploadStatus.SUCCESS"
          class="control-btn danger"
          @click="removeFile(file)"
        >
          移除
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.file-list {
  margin-top: 20px;
}

.file-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.action-btn {
  padding: 8px 16px;
  background: #f5f5f5;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.action-btn:hover {
  background: #e8e8e8;
}

.action-btn.danger {
  color: #f5222d;
}

.action-btn.danger:hover {
  background: #fff2f0;
}

.empty-hint {
  padding: 20px;
  text-align: center;
  color: #999;
}

.file-item {
  padding: 16px;
  background: #f9f9f9;
  border-radius: 8px;
  margin-bottom: 12px;
}

.file-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.file-name {
  font-weight: 500;
  color: #333;
}

.file-size {
  color: #666;
  font-size: 13px;
}

.file-error {
  margin-top: 8px;
  padding: 8px;
  background: #fff2f0;
  border-radius: 4px;
  color: #f5222d;
  font-size: 13px;
}

.file-controls {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.control-btn {
  padding: 6px 12px;
  background: #f5f5f5;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}

.control-btn:hover {
  background: #e8e8e8;
}

.control-btn.primary {
  background: #42b883;
  color: white;
}

.control-btn.primary:hover {
  background: #35a372;
}

.control-btn.danger {
  color: #f5222d;
}

.control-btn.danger:hover {
  background: #fff2f0;
}
</style>