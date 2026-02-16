<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-input v-model="searchKeyword" placeholder="搜索仪表盘" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterTag" placeholder="标签筛选" clearable style="width: 140px">
            <el-option v-for="tag in allTags" :key="tag" :label="tag" :value="tag" />
          </el-select>
          <el-checkbox v-model="showFavoritesOnly">仅收藏</el-checkbox>
        </div>
        <el-button type="primary" @click="handleCreate">
          <el-icon class="mr-1"><Plus /></el-icon>新建仪表盘
        </el-button>
      </div>
    </el-card>

    <div v-loading="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" style="min-height: 200px">
      <el-card v-for="dash in filteredDashboards" :key="dash.id" shadow="hover" class="cursor-pointer dashboard-card" @click="handleView(dash.id)">
        <div class="flex items-start justify-between mb-3">
          <div>
            <div class="font-medium text-base">{{ dash.name }}</div>
            <div class="text-xs text-gray-400 mt-1">{{ dash.description }}</div>
          </div>
          <el-icon :color="dash.favorite ? '#faad14' : '#ddd'" style="cursor: pointer; font-size: 18px" @click.stop="toggleFavorite(dash)">
            <StarFilled />
          </el-icon>
        </div>
        <div class="flex items-center gap-1 mb-3 flex-wrap">
          <el-tag v-for="tag in dash.tags" :key="tag" size="small" type="info">{{ tag }}</el-tag>
        </div>
        <div class="flex items-center justify-between text-xs text-gray-400">
          <span>{{ dash.panels.length }} 个面板</span>
          <span>{{ dash.updatedAt }}</span>
        </div>
        <div class="mt-3 flex gap-2" @click.stop>
          <el-button size="small" type="primary" link @click="handleEdit(dash.id)">编辑</el-button>
          <el-popconfirm title="确认删除?" @confirm="handleDelete(dash.id)">
            <template #reference>
              <el-button size="small" type="danger" link>删除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </el-card>
    </div>

    <el-empty v-if="!loading && filteredDashboards.length === 0" description="暂无仪表盘" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, StarFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchDashboards, deleteDashboard, updateDashboard } from '@/api/prometheus/dashboard'
import type { Dashboard } from '@/types/prometheus'

const router = useRouter()
const dashboards = ref<Dashboard[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterTag = ref('')
const showFavoritesOnly = ref(false)

const loadDashboards = async () => {
  loading.value = true
  try {
    const res = await fetchDashboards()
    const data = res.data
    dashboards.value = Array.isArray(data) ? data : (data as any)?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadDashboards() })
onActivated(() => { loadDashboards() })

const allTags = computed(() => [...new Set(dashboards.value.flatMap(d => d.tags))])

const filteredDashboards = computed(() => {
  return dashboards.value.filter(d => {
    if (searchKeyword.value && !d.name.includes(searchKeyword.value) && !d.description.includes(searchKeyword.value)) return false
    if (filterTag.value && !d.tags.includes(filterTag.value)) return false
    if (showFavoritesOnly.value && !d.favorite) return false
    return true
  })
})

const toggleFavorite = async (dash: Dashboard) => {
  const newFav = !dash.favorite
  try {
    await updateDashboard(dash.id, { favorite: newFav })
    dash.favorite = newFav
  } catch (e) {
    ElMessage.error('收藏操作失败')
  }
}
const handleCreate = () => { router.push('/prometheus/dashboard/editor') }
const handleEdit = (id: string) => { router.push(`/prometheus/dashboard/editor/${id}`) }
const handleView = (id: string) => { router.push(`/prometheus/dashboard/viewer/${id}`) }
const handleDelete = async (id: string) => {
  try {
    await deleteDashboard(id)
    ElMessage.success('删除成功')
    await loadDashboards()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}
</script>

<style scoped>
.dashboard-card:hover { border-color: var(--el-color-primary-light-5); }
</style>
