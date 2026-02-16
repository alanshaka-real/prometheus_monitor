<template>
  <div class="page-container p-4">
    <el-card shadow="never" v-loading="loading">
      <template #header><span class="font-medium">全局配置</span></template>
      <el-form :model="settings" label-width="160px" style="max-width: 600px">
        <el-divider content-position="left">数据采集</el-divider>
        <el-form-item label="默认刷新间隔">
          <el-select v-model="settings.refreshInterval" style="width: 100%">
            <el-option label="5秒" :value="5" /><el-option label="10秒" :value="10" />
            <el-option label="30秒" :value="30" /><el-option label="60秒" :value="60" />
          </el-select>
        </el-form-item>
        <el-form-item label="数据保留周期">
          <el-select v-model="settings.retentionDays" style="width: 100%">
            <el-option label="7天" :value="7" /><el-option label="15天" :value="15" />
            <el-option label="30天" :value="30" /><el-option label="90天" :value="90" />
          </el-select>
        </el-form-item>
        <el-form-item label="API 超时时间">
          <el-input-number v-model="settings.apiTimeout" :min="5" :max="60" :step="5" style="width: 100%" />
          <div class="text-xs text-gray-400 mt-1">单位: 秒</div>
        </el-form-item>

        <el-divider content-position="left">告警配置</el-divider>
        <el-form-item label="默认告警级别">
          <el-select v-model="settings.defaultSeverity" style="width: 100%">
            <el-option label="信息" value="info" /><el-option label="警告" value="warning" />
            <el-option label="错误" value="error" /><el-option label="严重" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警收敛窗口">
          <el-input-number v-model="settings.alertGroupWait" :min="10" :max="600" :step="10" style="width: 100%" />
          <div class="text-xs text-gray-400 mt-1">单位: 秒。同类告警在此时间内合并</div>
        </el-form-item>
        <el-form-item label="启用非工作时间静默">
          <el-switch v-model="settings.silenceOffHours" />
          <div class="text-xs text-gray-400 mt-1">非工作时间(22:00-08:00)自动静默 info 级别告警</div>
        </el-form-item>

        <el-divider content-position="left">显示配置</el-divider>
        <el-form-item label="默认时间范围">
          <el-select v-model="settings.defaultTimeRange" style="width: 100%">
            <el-option label="最近15分钟" value="15m" /><el-option label="最近1小时" value="1h" />
            <el-option label="最近6小时" value="6h" /><el-option label="最近24小时" value="24h" />
          </el-select>
        </el-form-item>
        <el-form-item label="表格分页大小">
          <el-select v-model="settings.pageSize" style="width: 100%">
            <el-option label="10" :value="10" /><el-option label="20" :value="20" />
            <el-option label="50" :value="50" /><el-option label="100" :value="100" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSave" :loading="saving">保存配置</el-button>
          <el-button @click="handleReset">重置默认</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchGlobalSettings, updateGlobalSettings } from '@/api/prometheus/settings'

const defaultSettings = {
  refreshInterval: 30, retentionDays: 30, apiTimeout: 10,
  defaultSeverity: 'warning', alertGroupWait: 30, silenceOffHours: false,
  defaultTimeRange: '1h', pageSize: 20
}

// 表单字段 (camelCase) ↔ 数据库键 (snake_case) 映射
const keyMap: Record<string, string> = {
  refreshInterval: 'refresh_interval',
  retentionDays: 'retention_days',
  apiTimeout: 'api_timeout',
  defaultSeverity: 'default_severity',
  alertGroupWait: 'alert_group_wait',
  silenceOffHours: 'silence_off_hours',
  defaultTimeRange: 'default_time_range',
  pageSize: 'page_size'
}

const settings = ref({ ...defaultSettings })
const loading = ref(false)
const saving = ref(false)

/** 将后端 Map 映射到表单对象 */
function mapFromApi(data: Record<string, string>) {
  const result = { ...defaultSettings }
  for (const [formKey, dbKey] of Object.entries(keyMap)) {
    if (data[dbKey] !== undefined) {
      const raw = data[dbKey]
      if (formKey === 'silenceOffHours') {
        ;(result as any)[formKey] = raw === 'true'
      } else if (['refreshInterval', 'retentionDays', 'apiTimeout', 'alertGroupWait', 'pageSize'].includes(formKey)) {
        ;(result as any)[formKey] = Number(raw) || (defaultSettings as any)[formKey]
      } else {
        ;(result as any)[formKey] = raw
      }
    }
  }
  return result
}

/** 将表单对象转为后端 Map */
function mapToApi(form: typeof defaultSettings): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [formKey, dbKey] of Object.entries(keyMap)) {
    result[dbKey] = String((form as any)[formKey])
  }
  return result
}

async function loadSettings() {
  loading.value = true
  try {
    const res = await fetchGlobalSettings() as any
    if (res?.data) {
      settings.value = mapFromApi(res.data)
    }
  } catch (e) {
    console.error('加载全局配置失败', e)
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  saving.value = true
  try {
    await updateGlobalSettings(mapToApi(settings.value))
    ElMessage.success('配置已保存')
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

const handleReset = async () => {
  settings.value = { ...defaultSettings }
  saving.value = true
  try {
    await updateGlobalSettings(mapToApi(defaultSettings))
    ElMessage.success('已重置为默认配置')
  } catch (e) {
    ElMessage.error('重置失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>
