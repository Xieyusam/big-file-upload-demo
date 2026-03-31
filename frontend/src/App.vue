<script setup lang="ts">
import FileUpload from './components/FileUpload.vue'
import FileList from './components/FileList.vue'
import { ref } from 'vue'

const fileListRef = ref<InstanceType<typeof FileList> | null>(null)
</script>

<template>
  <div class="app">
    <header class="header">
      <h1>大文件上传 Demo</h1>
      <p class="subtitle">支持分片上传、断点续传、秒传、进度显示</p>
    </header>

    <main class="main">
      <FileUpload @add="(file) => fileListRef?.handleFileAdd(file)" />
      <FileList ref="fileListRef" />
    </main>

    <footer class="footer">
      <p>技术栈: Vue 3 + Vite + TypeScript | FastAPI</p>
    </footer>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f5f5f5;
  min-height: 100vh;
}

.app {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
}

.header {
  text-align: center;
  margin-bottom: 40px;
}

.header h1 {
  font-size: 28px;
  color: #333;
}

.header .subtitle {
  font-size: 14px;
  color: #666;
  margin-top: 8px;
}

.main {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.footer {
  text-align: center;
  margin-top: 30px;
  color: #999;
  font-size: 13px;
}
</style>