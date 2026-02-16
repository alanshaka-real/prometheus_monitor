<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-input v-model="searchKeyword" placeholder="搜索监控项目" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
            <el-option label="活跃" value="active" />
            <el-option label="已归档" value="archived" />
          </el-select>
        </div>
        <el-button type="primary" @click="handleCreate">
          <el-icon class="mr-1"><Plus /></el-icon>新建项目
        </el-button>
      </div>
    </el-card>

    <div v-loading="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <el-card
        v-for="ws in filteredWorkspaces"
        :key="ws.id"
        shadow="hover"
        class="cursor-pointer workspace-card"
        @click="handleDetail(ws.id)"
      >
        <div class="flex items-start justify-between mb-3">
          <div class="flex items-center gap-2">
            <el-icon :size="24" color="var(--el-color-primary)"><Monitor /></el-icon>
            <div>
              <div class="font-medium text-base">{{ ws.name }}</div>
              <div class="text-xs text-gray-400 mt-1 line-clamp-1">{{ ws.description || '暂无描述' }}</div>
            </div>
          </div>
          <el-tag :type="ws.status === 'active' ? 'success' : 'info'" size="small">
            {{ ws.status === 'active' ? '活跃' : '已归档' }}
          </el-tag>
        </div>
        <div class="flex items-center justify-between text-xs text-gray-400 mt-4">
          <span>{{ ws.dashboardCount || 0 }} 个仪表盘</span>
          <span>{{ ws.updatedAt }}</span>
        </div>
        <div class="mt-3 flex gap-2" @click.stop>
          <el-button size="small" type="primary" link @click="handleDetail(ws.id)">查看</el-button>
          <el-button size="small" type="primary" link @click="handleEdit(ws.id)">编辑</el-button>
          <el-button v-if="ws.status === 'active'" size="small" type="warning" link @click="handleArchive(ws)">归档</el-button>
          <el-popconfirm title="确认删除该项目?" @confirm="handleDelete(ws.id)">
            <template #reference>
              <el-button size="small" type="danger" link>删除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </el-card>
    </div>

    <el-empty v-if="!loading && filteredWorkspaces.length === 0" description="暂无监控项目">
      <el-button type="primary" @click="handleCreate">创建第一个项目</el-button>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchWorkspaces, deleteWorkspace, updateWorkspace } from '@/api/prometheus/workspace'
import type { Workspace } from '@/types/prometheus'

const router = useRouter()
const workspaces = ref<Workspace[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterStatus = ref('')

const loadWorkspaces = async () => {
  loading.value = true
  try {
    const res = await fetchWorkspaces({
      keyword: searchKeyword.value || undefined,
      status: filterStatus.value || undefined
    })
    workspaces.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadWorkspaces() })
onActivated(() => { loadWorkspaces() })

const filteredWorkspaces = computed(() => {
  return workspaces.value.filter(ws => {
    if (searchKeyword.value && !ws.name.includes(searchKeyword.value) && !(ws.description || '').includes(searchKeyword.value)) return false
    if (filterStatus.value && ws.status !== filterStatus.value) return false
    return true
  })
})

const handleCreate = () => { router.push('/prometheus/workbench/create') }
const handleDetail = (id: string) => { router.push(`/prometheus/workbench/${id}`) }
const handleEdit = (id: string) => { router.push(`/prometheus/workbench/${id}/settings`) }

const handleArchive = async (ws: Workspace) => {
  try {
    await updateWorkspace(ws.id, { ...ws, status: 'archived' })
    ElMessage.success('已归档')
    await loadWorkspaces()
  } catch (e) {
    ElMessage.error('归档失败')
  }
}

const handleDelete = async (id: string) => {
  try {
    await deleteWorkspace(id)
    ElMessage.success('删除成功')
    await loadWorkspaces()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}
</script>

<style scoped>
.workspace-card:hover { border-color: var(--el-color-primary-light-5); }
.line-clamp-1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
