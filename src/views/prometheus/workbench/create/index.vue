<template>
  <div class="page-container p-4">
    <el-card shadow="never">
      <div class="flex items-center gap-3 mb-6">
        <el-button @click="$router.back()">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <span class="text-lg font-medium">{{ isEdit ? '编辑监控项目' : '新建监控项目' }}</span>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="max-width: 600px">
        <el-form-item label="项目名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入项目名称" maxlength="50" show-word-limit />
        </el-form-item>

        <el-form-item label="项目描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入项目描述" maxlength="200" show-word-limit />
        </el-form-item>

        <el-form-item label="图标" prop="icon">
          <el-select v-model="form.icon" placeholder="选择图标" style="width: 200px">
            <el-option v-for="icon in iconOptions" :key="icon.value" :label="icon.label" :value="icon.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">活跃</el-radio>
            <el-radio value="archived">已归档</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ isEdit ? '保存修改' : '创建项目' }}
          </el-button>
          <el-button @click="$router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { fetchWorkspaceDetail, createWorkspace, updateWorkspace } from '@/api/prometheus/workspace'

const route = useRoute()
const router = useRouter()
const formRef = ref<FormInstance>()
const submitting = ref(false)

const workspaceId = computed(() => route.params.id as string)
const isEdit = computed(() => !!workspaceId.value)

const form = reactive({
  name: '',
  description: '',
  icon: 'Monitor',
  status: 'active' as 'active' | 'archived'
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }]
}

const iconOptions = [
  { label: 'Monitor - 监控', value: 'Monitor' },
  { label: 'DataLine - 数据', value: 'DataLine' },
  { label: 'Connection - 连接', value: 'Connection' },
  { label: 'Cpu - 服务器', value: 'Cpu' },
  { label: 'Cloudy - 云服务', value: 'Cloudy' },
  { label: 'Grid - 网格', value: 'Grid' },
  { label: 'PieChart - 图表', value: 'PieChart' },
  { label: 'Setting - 设置', value: 'Setting' }
]

const loadWorkspace = async () => {
  if (!workspaceId.value || workspaceId.value.startsWith(':')) return
  try {
    const res = await fetchWorkspaceDetail(workspaceId.value)
    const ws = (res as any)?.data?.workspace
    if (ws) {
      form.name = ws.name || ''
      form.description = ws.description || ''
      form.icon = ws.icon || 'Monitor'
      form.status = ws.status || 'active'
    }
  } catch (e) {
    ElMessage.error('加载项目信息失败')
  }
}

onMounted(() => { loadWorkspace() })

const handleSubmit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    if (isEdit.value) {
      await updateWorkspace(workspaceId.value, { ...form })
      ElMessage.success('更新成功')
    } else {
      await createWorkspace({ ...form })
      ElMessage.success('创建成功')
    }
    router.push('/prometheus/workbench/list')
  } catch (e) {
    ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
  } finally {
    submitting.value = false
  }
}
</script>
