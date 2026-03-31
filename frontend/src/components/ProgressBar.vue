<script setup lang="ts">
import { computed } from 'vue'
import type { UploadFile } from '../types'
import { UploadStatus } from '../types'

const props = defineProps<{
  progress: number
  status: UploadStatus
  speed?: number
}>()

const progressColor = computed(() => {
  switch (props.status) {
    case UploadStatus.SUCCESS:
      return '#52c41a'
    case UploadStatus.ERROR:
      return '#f5222d'
    case UploadStatus.PAUSED:
      return '#faad14'
    default:
      return '#42b883'
  }
})

const statusText = computed(() => {
  switch (props.status) {
    case UploadStatus.PENDING:
      return '等待上传'
    case UploadStatus.HASHING:
      return '计算中'
    case UploadStatus.UPLOADING:
      return '上传中'
    case UploadStatus.PAUSED:
      return '已暂停'
    case UploadStatus.SUCCESS:
      return '已完成'
    case UploadStatus.ERROR:
      return '上传失败'
    default:
      return ''
  }
})

const speedText = computed(() => {
  if (!props.speed) return ''
  const MB = 1024 * 1024
  const KB = 1024
  if (props.speed > MB) {
    return `${(props.speed / MB).toFixed(2)} MB/s`
  }
  return `${(props.speed / KB).toFixed(2)} KB/s`
})
</script>

<template>
  <div class="progress-bar">
    <div class="progress-info">
      <span class="progress-percent">{{ progress }}%</span>
      <span class="progress-status">{{ statusText }}</span>
      <span v-if="speedText" class="progress-speed">{{ speedText }}</span>
    </div>
    <div class="progress-track">
      <div
        class="progress-fill"
        :style="{
          width: `${progress}%`,
          background: progressColor
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.progress-bar {
  width: 100%;
}

.progress-info {
  display: flex;
  gap: 12px;
  margin-bottom: 6px;
  font-size: 13px;
}

.progress-percent {
  font-weight: 500;
  color: #333;
}

.progress-status {
  color: #666;
}

.progress-speed {
  color: #42b883;
}

.progress-track {
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  transition: width 0.3s ease;
}
</style>