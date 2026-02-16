<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-select v-model="filterLevel" placeholder="日志级别" clearable style="width: 120px" @change="handleFilterChange">
            <el-option label="DEBUG" value="DEBUG" /><el-option label="INFO" value="INFO" />
            <el-option label="WARN" value="WARN" /><el-option label="ERROR" value="ERROR" />
          </el-select>
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 280px" value-format="YYYY-MM-DD" @change="handleFilterChange" />
          <el-input v-model="searchKeyword" placeholder="搜索日志内容" clearable style="width: 250px" prefix-icon="Search" @clear="handleFilterChange" @keyup.enter="handleFilterChange" />
        </div>
        <div class="flex gap-2">
          <el-button @click="handleExport" :loading="exporting">
            <el-icon class="mr-1"><Download /></el-icon>导出
          </el-button>
          <el-popconfirm title="确认清理30天前的日志?" @confirm="handleClear">
            <template #reference>
              <el-button type="danger">
                <el-icon class="mr-1"><Delete /></el-icon>清理
              </el-button>
            </template>
          </el-popconfirm>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" v-loading="loading">
      <el-table :data="logs" stripe border max-height="600">
        <el-table-column prop="createdAt" label="时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="level" label="级别" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="levelTagType(row.level)">{{ row.level }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="source" label="来源" width="120" />
        <el-table-column prop="message" label="内容" min-width="400" show-overflow-tooltip />
      </el-table>
      <div class="flex justify-center mt-4">
        <el-pagination v-model:current-page="currentPage" :page-size="pageSize" :total="totalLogs" layout="prev, pager, next" @current-change="loadLogs" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Download, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchSystemLogs, clearSystemLogs } from '@/api/prometheus/settings'
import axios from 'axios'
import { useUserStore } from '@/store/modules/user'

const searchKeyword = ref('')
const filterLevel = ref('')
const dateRange = ref<[string, string] | null>(null)
const currentPage = ref(1)
const pageSize = 20
const totalLogs = ref(0)
const logs = ref<any[]>([])
const loading = ref(false)
const exporting = ref(false)

/** 格式化 LocalDateTime */
function formatTime(val: string | string[]): string {
  if (!val) return ''
  // 后端 LocalDateTime 序列化可能为 "2024-06-22T08:00:00" 或 [2024,6,22,8,0,0]
  if (Array.isArray(val)) {
    const [y, m, d, h = 0, mi = 0, s = 0] = val
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return String(val).replace('T', ' ').substring(0, 19)
}

const levelTagType = (level: string) => {
  const map: Record<string, string> = { DEBUG: 'info', INFO: '', WARN: 'warning', ERROR: 'danger' }
  return map[level] || 'info'
}

async function loadLogs(page?: number) {
  if (page) currentPage.value = page
  loading.value = true
  try {
    const params: Record<string, any> = { page: currentPage.value, pageSize }
    if (filterLevel.value) params.level = filterLevel.value
    if (dateRange.value) {
      params.startTime = dateRange.value[0] + ' 00:00:00'
      params.endTime = dateRange.value[1] + ' 23:59:59'
    }
    const res = await fetchSystemLogs(params) as any
    if (res?.data) {
      let list = res.data.list || []
      // 客户端关键词过滤（后端不支持关键词搜索）
      if (searchKeyword.value) {
        const kw = searchKeyword.value.toLowerCase()
        list = list.filter((l: any) =>
          (l.message || '').toLowerCase().includes(kw) ||
          (l.source || '').toLowerCase().includes(kw)
        )
      }
      logs.value = list
      totalLogs.value = res.data.total || 0
    }
  } catch (e) {
    console.error('加载系统日志失败', e)
  } finally {
    loading.value = false
  }
}

function handleFilterChange() {
  currentPage.value = 1
  loadLogs()
}

async function handleExport() {
  exporting.value = true
  try {
    const { accessToken } = useUserStore()
    const params: Record<string, string> = {}
    if (filterLevel.value) params.level = filterLevel.value
    if (dateRange.value) {
      params.startTime = dateRange.value[0] + ' 00:00:00'
      params.endTime = dateRange.value[1] + ' 23:59:59'
    }
    const response = await axios.get('/api/prometheus/settings/logs/export', {
      params,
      responseType: 'blob',
      headers: { Authorization: accessToken }
    })
    const blob = new Blob([response.data], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `system-logs-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('日志导出成功')
  } catch (e) {
    ElMessage.error('导出失败')
  } finally {
    exporting.value = false
  }
}

async function handleClear() {
  try {
    const before = new Date()
    before.setDate(before.getDate() - 30)
    const beforeStr = before.toISOString().slice(0, 19).replace('T', ' ')
    await clearSystemLogs({ before: beforeStr })
    ElMessage.success('30天前的日志已清理')
    loadLogs(1)
  } catch (e) {
    ElMessage.error('清理失败')
  }
}

onMounted(() => loadLogs())
</script>
