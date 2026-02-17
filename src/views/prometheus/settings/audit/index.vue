<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center gap-2 flex-wrap">
        <el-input v-model="searchKeyword" placeholder="搜索用户名/操作" clearable style="width: 200px" prefix-icon="Search" />
        <el-select v-model="filterAction" placeholder="操作类型" clearable style="width: 120px">
          <el-option label="创建" value="创建" /><el-option label="修改" value="修改" />
          <el-option label="删除" value="删除" /><el-option label="查询" value="查询" />
          <el-option label="登录" value="登录" /><el-option label="处理" value="处理" />
        </el-select>
        <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
          <el-option label="成功" value="success" /><el-option label="失败" value="failure" />
        </el-select>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 280px" value-format="YYYY-MM-DD" />
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="filteredLogs" stripe border>
        <el-table-column prop="timestamp" label="时间" width="170" />
        <el-table-column prop="username" label="用户" width="120" />
        <el-table-column prop="action" label="操作" width="80" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="actionTagType(row.action)">{{ row.action }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="resource" label="资源" width="120" />
        <el-table-column prop="detail" label="详情" min-width="300" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP" width="140" />
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'success' ? 'success' : 'danger'">{{ row.status === 'success' ? '成功' : '失败' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <div class="flex justify-end mt-4">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { fetchAuditLogs } from '@/api/prometheus/permission'
import type { AuditLog } from '@/types/prometheus'

const logs = ref<AuditLog[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterAction = ref('')
const filterStatus = ref('')
const dateRange = ref<[string, string] | null>(null)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const loadLogs = async () => {
  loading.value = true
  try {
    const res = await fetchAuditLogs({
      current: currentPage.value,
      size: pageSize.value
    })
    logs.value = (res as any)?.data?.list || []
    total.value = (res as any)?.data?.total || logs.value.length
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadLogs() })

const filteredLogs = computed(() => {
  return logs.value.filter(l => {
    if (searchKeyword.value && !l.username.includes(searchKeyword.value) && !l.detail.includes(searchKeyword.value)) return false
    if (filterAction.value && l.action !== filterAction.value) return false
    if (filterStatus.value && l.status !== filterStatus.value) return false
    return true
  })
})

const handleSizeChange = (val: number) => {
  pageSize.value = val
  currentPage.value = 1
  loadLogs()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadLogs()
}

const actionTagType = (action: string) => {
  const map: Record<string, string> = { '创建': 'success', '修改': 'warning', '删除': 'danger', '查询': 'info', '登录': '', '处理': 'warning' }
  return map[action] || 'info'
}
</script>
