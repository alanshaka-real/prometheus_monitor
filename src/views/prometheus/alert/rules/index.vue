<template>
  <div class="page-container p-4">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
      <el-card shadow="never" v-for="stat in stats" :key="stat.label">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-sm text-gray-500">{{ stat.label }}</div>
            <div class="text-2xl font-bold mt-1" :style="{ color: stat.color }">{{ stat.value }}</div>
          </div>
        </div>
      </el-card>
    </div>

    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <el-input v-model="searchKeyword" placeholder="搜索规则名称" clearable style="width: 250px" prefix-icon="Search" />
          <el-select v-model="filterSeverity" placeholder="告警级别" clearable style="width: 120px">
            <el-option label="信息" value="info" />
            <el-option label="警告" value="warning" />
            <el-option label="错误" value="error" />
            <el-option label="严重" value="critical" />
          </el-select>
          <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 120px">
            <el-option label="启用" value="enabled" />
            <el-option label="禁用" value="disabled" />
          </el-select>
        </div>
        <el-button type="primary" @click="handleAdd">
          <el-icon class="mr-1"><Plus /></el-icon>新建规则
        </el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="filteredRules" stripe border>
        <el-table-column prop="name" label="规则名称" min-width="200" />
        <el-table-column prop="group" label="分组" width="120" />
        <el-table-column prop="severity" label="级别" width="90" align="center">
          <template #default="{ row }">
            <AlertBadge :severity="row.severity" />
          </template>
        </el-table-column>
        <el-table-column prop="expr" label="表达式" min-width="300" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="font-mono text-xs">{{ row.expr }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="持续时间" width="100" />
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.status" active-value="enabled" inactive-value="disabled" @change="handleToggle(row)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-popconfirm title="确认删除?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button size="small" type="danger" link>删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editingRule ? '编辑告警规则' : '新建告警规则'" width="640px" destroy-on-close>
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="规则名称" prop="name">
          <el-input v-model="formData.name" placeholder="告警规则名称" />
        </el-form-item>
        <el-form-item label="分组" prop="group">
          <el-select v-model="formData.group" allow-create filterable style="width: 100%">
            <el-option label="主机告警" value="主机告警" />
            <el-option label="服务告警" value="服务告警" />
            <el-option label="应用告警" value="应用告警" />
            <el-option label="中间件告警" value="中间件告警" />
          </el-select>
        </el-form-item>
        <el-form-item label="PromQL" prop="expr">
          <el-input v-model="formData.expr" type="textarea" :rows="3" placeholder="告警表达式" />
        </el-form-item>
        <el-form-item label="持续时间" prop="duration">
          <el-select v-model="formData.duration" style="width: 100%">
            <el-option label="1分钟" value="1m" />
            <el-option label="3分钟" value="3m" />
            <el-option label="5分钟" value="5m" />
            <el-option label="10分钟" value="10m" />
            <el-option label="15分钟" value="15m" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警级别" prop="severity">
          <el-radio-group v-model="formData.severity">
            <el-radio value="info">信息</el-radio>
            <el-radio value="warning">警告</el-radio>
            <el-radio value="error">错误</el-radio>
            <el-radio value="critical">严重</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="摘要" prop="summary">
          <el-input v-model="formData.summary" placeholder="告警摘要，支持 {{ $labels.xxx }}" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" :rows="2" placeholder="告警详细描述" />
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
import { ref, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import AlertBadge from '@/components/prometheus/AlertBadge/index.vue'
import { fetchAlertRules, createAlertRule, updateAlertRule, deleteAlertRule, toggleAlertRule } from '@/api/prometheus/alert'
import type { AlertRule } from '@/types/prometheus'

const rules = ref<AlertRule[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterSeverity = ref('')
const filterStatus = ref('')
const dialogVisible = ref(false)
const editingRule = ref<AlertRule | null>(null)

const loadRules = async () => {
  loading.value = true
  try {
    const res = await fetchAlertRules()
    rules.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadRules() })

const stats = computed(() => [
  { label: '规则总数', value: rules.value.length, color: '#409eff' },
  { label: '已启用', value: rules.value.filter(r => r.status === 'enabled').length, color: '#52c41a' },
  { label: '已禁用', value: rules.value.filter(r => r.status === 'disabled').length, color: '#999' },
  { label: '严重级别', value: rules.value.filter(r => r.severity === 'critical').length, color: '#f5222d' }
])

const filteredRules = computed(() => {
  return rules.value.filter(r => {
    if (searchKeyword.value && !r.name.includes(searchKeyword.value)) return false
    if (filterSeverity.value && r.severity !== filterSeverity.value) return false
    if (filterStatus.value && r.status !== filterStatus.value) return false
    return true
  })
})

const formRef = ref()
const formData = ref({ name: '', group: '', expr: '', duration: '5m', severity: 'warning' as AlertRule['severity'], summary: '', description: '' })
const formRules = {
  name: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
  expr: [{ required: true, message: '请输入表达式', trigger: 'blur' }],
  severity: [{ required: true, message: '请选择级别', trigger: 'change' }],
  group: [{ required: true, message: '请选择分组', trigger: 'change' }]
}

const handleAdd = () => {
  editingRule.value = null
  formData.value = { name: '', group: '', expr: '', duration: '5m', severity: 'warning', summary: '', description: '' }
  dialogVisible.value = true
}
const handleEdit = (row: AlertRule) => {
  editingRule.value = row
  formData.value = { name: row.name, group: row.group, expr: row.expr, duration: row.duration, severity: row.severity, summary: row.annotations.summary, description: row.annotations.description }
  dialogVisible.value = true
}
const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate()
  try {
    const data = { ...formData.value, annotations: { summary: formData.value.summary, description: formData.value.description } }
    if (editingRule.value) {
      await updateAlertRule(editingRule.value.id, data)
      ElMessage.success('修改成功')
    } else {
      await createAlertRule(data)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    await loadRules()
  } catch (e) {
    ElMessage.error('操作失败')
  }
}
const handleDelete = async (id: string) => {
  try {
    await deleteAlertRule(id)
    ElMessage.success('删除成功')
    await loadRules()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}
const handleToggle = async (row: AlertRule) => {
  try {
    await toggleAlertRule(row.id, row.status)
    ElMessage.success(`规则已${row.status === 'enabled' ? '启用' : '禁用'}`)
  } catch (e) {
    ElMessage.error('操作失败')
    await loadRules()
  }
}
</script>
