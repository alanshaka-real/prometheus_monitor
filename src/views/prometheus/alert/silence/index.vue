<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <span class="font-medium">静默规则</span>
        <el-button type="primary" @click="handleAdd">
          <el-icon class="mr-1"><Plus /></el-icon>新建静默
        </el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="silences" stripe border>
        <el-table-column label="匹配器" min-width="250">
          <template #default="{ row }">
            <el-tag v-for="(m, i) in row.matchers" :key="i" size="small" class="mr-1">
              {{ m.name }}{{ m.isEqual ? '=' : '!=' }}{{ m.isRegex ? '~' : '' }}"{{ m.value }}"
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="startsAt" label="开始时间" width="170" />
        <el-table-column prop="endsAt" label="结束时间" width="170" />
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <StatusIndicator :status="row.status" />
          </template>
        </el-table-column>
        <el-table-column prop="createdBy" label="创建者" width="120" />
        <el-table-column prop="comment" label="备注" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-popconfirm title="确认删除?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button size="small" type="danger" link>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新建静默规则" width="560px" destroy-on-close>
      <el-form :model="formData" label-width="100px">
        <el-form-item label="匹配标签">
          <el-input v-model="formData.matcherName" placeholder="标签名 (如 instance)" style="width: 45%; margin-right: 2%" />
          <el-input v-model="formData.matcherValue" placeholder="标签值" style="width: 45%" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker v-model="formData.timeRange" type="datetimerange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 100%" value-format="YYYY-MM-DD HH:mm:ss" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="formData.comment" type="textarea" :rows="2" placeholder="静默原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import StatusIndicator from '@/components/prometheus/StatusIndicator/index.vue'
import { fetchSilences, createSilence, deleteSilence } from '@/api/prometheus/alert'
import type { Silence } from '@/types/prometheus'

const silences = ref<Silence[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const formData = ref({ matcherName: '', matcherValue: '', timeRange: null as [string, string] | null, comment: '' })

const loadSilences = async () => {
  loading.value = true
  try {
    const res = await fetchSilences()
    silences.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadSilences() })

const handleAdd = () => {
  formData.value = { matcherName: '', matcherValue: '', timeRange: null, comment: '' }
  dialogVisible.value = true
}
const handleSubmit = async () => {
  if (!formData.value.matcherName || !formData.value.timeRange) { ElMessage.warning('请填写完整'); return }
  try {
    await createSilence({
      matchers: [{ name: formData.value.matcherName, value: formData.value.matcherValue, isRegex: false, isEqual: true }],
      startsAt: formData.value.timeRange[0], endsAt: formData.value.timeRange[1],
      createdBy: 'admin', comment: formData.value.comment
    })
    ElMessage.success('静默规则已创建')
    dialogVisible.value = false
    await loadSilences()
  } catch (e) {
    ElMessage.error('创建失败')
  }
}
const handleDelete = async (id: string) => {
  try {
    await deleteSilence(id)
    ElMessage.success('删除成功')
    await loadSilences()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}
</script>
