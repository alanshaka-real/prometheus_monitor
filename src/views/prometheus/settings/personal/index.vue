<template>
  <div class="page-container p-4">
    <el-card shadow="never" v-loading="loading">
      <template #header><span class="font-medium">个性化设置</span></template>
      <el-form label-width="120px" style="max-width: 500px">
        <el-form-item label="主题模式">
          <el-radio-group v-model="personalSettings.theme">
            <el-radio-button value="light">浅色</el-radio-button>
            <el-radio-button value="dark">深色</el-radio-button>
            <el-radio-button value="auto">跟随系统</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="语言">
          <el-select v-model="personalSettings.language" style="width: 200px">
            <el-option label="简体中文" value="zh" />
            <el-option label="English" value="en" />
          </el-select>
        </el-form-item>
        <el-form-item label="默认仪表盘">
          <el-select v-model="personalSettings.defaultDashboard" placeholder="选择默认仪表盘" clearable style="width: 100%">
            <el-option v-for="d in dashboardList" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="通知提醒">
          <el-checkbox v-model="personalSettings.browserNotification">浏览器通知</el-checkbox>
          <el-checkbox v-model="personalSettings.soundNotification">声音提醒</el-checkbox>
        </el-form-item>
        <el-form-item label="图表动画">
          <el-switch v-model="personalSettings.chartAnimation" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchDashboards } from '@/api/prometheus/dashboard'

const STORAGE_KEY = 'personalSettings'

const defaultSettings = {
  theme: 'light', language: 'zh', defaultDashboard: '',
  browserNotification: true, soundNotification: false, chartAnimation: true
}

const personalSettings = ref({ ...defaultSettings })
const dashboardList = ref<{ id: string; name: string }[]>([])
const loading = ref(false)

/** 应用主题到 document */
function applyTheme(theme: string) {
  const root = document.documentElement
  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    root.classList.toggle('dark', prefersDark)
  } else {
    root.classList.toggle('dark', theme === 'dark')
  }
}

/** 从 localStorage 加载设置 */
function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      personalSettings.value = { ...defaultSettings, ...parsed }
    }
  } catch (e) {
    console.error('加载个性化设置失败', e)
  }
}

/** 加载仪表盘列表 */
async function loadDashboards() {
  try {
    const res = await fetchDashboards() as any
    if (res?.data) {
      const list = res.data.list || res.data || []
      dashboardList.value = list.map((d: any) => ({ id: d.id, name: d.name }))
    }
  } catch (e) {
    console.error('加载仪表盘列表失败', e)
  }
}

const handleSave = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(personalSettings.value))
  applyTheme(personalSettings.value.theme)
  ElMessage.success('个性化设置已保存')
}

watch(() => personalSettings.value.theme, (val) => applyTheme(val))

onMounted(async () => {
  loading.value = true
  loadFromStorage()
  applyTheme(personalSettings.value.theme)
  await loadDashboards()
  loading.value = false
})
</script>
