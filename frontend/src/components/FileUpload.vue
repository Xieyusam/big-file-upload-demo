<script setup lang="ts">
import { ref } from 'vue'
import type { UploadFile } from '../types'
import { UploadStatus } from '../types'
import { uploader } from '../utils/uploader'

const emit = defineEmits<{
  (e: 'add', file: UploadFile): void
}>()

const isDragging = ref(false)

// 处理拖拽
function handleDragOver(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function handleDragLeave() {
  isDragging.value = false
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  isDragging.value = false

  const files = e.dataTransfer?.files
  if (files) {
    addFiles(files)
  }
}

// 处理文件选择
function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (files) {
    addFiles(files)
  }
  input.value = ''
}

// 添加文件
function addFiles(files: FileList) {
  for (const file of files) {
    const uploadFile = uploader.addFile(file)
    emit('add', uploadFile)
  }
}
</script>

<template>
  <div
    class="upload-area"
    :class="{ dragging: isDragging }"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="upload-content">
      <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <p class="upload-text">拖拽文件到此处上传</p>
      <p class="upload-hint">或</p>
      <label class="upload-button">
        <input type="file" multiple @change="handleFileSelect" />
        选择文件
      </label>
    </div>
  </div>
</template>

<style scoped>
.upload-area {
  border: 2px dashed #ccc;
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  transition: all 0.3s;
  cursor: pointer;
}

.upload-area.dragging {
  border-color: #42b883;
  background: rgba(66, 184, 131, 0.1);
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.upload-icon {
  width: 48px;
  height: 48px;
  color: #666;
}

.upload-text {
  font-size: 16px;
  color: #333;
}

.upload-hint {
  font-size: 14px;
  color: #999;
}

.upload-button {
  display: inline-block;
  padding: 10px 24px;
  background: #42b883;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

.upload-button:hover {
  background: #35a372;
}

.upload-button input {
  display: none;
}
</style>