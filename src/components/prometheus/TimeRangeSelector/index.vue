<template>
  <div class="time-range-selector">
    <el-button-group size="small">
      <el-button v-for="preset in presets" :key="preset.value" :type="selected === preset.value ? 'primary' : ''" @click="selectPreset(preset)">
        {{ preset.label }}
      </el-button>
    </el-button-group>
    <el-date-picker v-model="customRange" type="datetimerange" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" size="small" style="width: 340px; margin-left: 8px" value-format="YYYY-MM-DD HH:mm:ss" @change="handleCustomChange" />
    <el-select v-model="refreshInterval" size="small" style="width: 100px; margin-left: 8px" placeholder="刷新">
      <el-option label="关闭" :value="0" />
      <el-option label="5秒" :value="5" />
      <el-option label="10秒" :value="10" />
      <el-option label="30秒" :value="30" />
      <el-option label="1分钟" :value="60" />
      <el-option label="5分钟" :value="300" />
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: { from: string; to: string; label: string }
  autoRefresh?: number
}>(), {
  autoRefresh: 0
})

const emit = defineEmits<{
  'update:modelValue': [value: { from: string; to: string; label: string }]
  'refresh': []
}>()

const presets = [
  { label: '15分钟', value: 'now-15m', duration: 15 * 60 },
  { label: '30分钟', value: 'now-30m', duration: 30 * 60 },
  { label: '1小时', value: 'now-1h', duration: 3600 },
  { label: '3小时', value: 'now-3h', duration: 3 * 3600 },
  { label: '6小时', value: 'now-6h', duration: 6 * 3600 },
  { label: '12小时', value: 'now-12h', duration: 12 * 3600 },
  { label: '24小时', value: 'now-24h', duration: 24 * 3600 },
  { label: '7天', value: 'now-7d', duration: 7 * 24 * 3600 }
]

const selected = ref(props.modelValue?.from || 'now-1h')
const customRange = ref<[string, string] | null>(null)
const refreshInterval = ref(props.autoRefresh)
let timer: ReturnType<typeof setInterval> | null = null

const selectPreset = (preset: typeof presets[0]) => {
  selected.value = preset.value
  customRange.value = null
  emit('update:modelValue', { from: preset.value, to: 'now', label: preset.label })
  emit('refresh')
}

const handleCustomChange = (val: [string, string] | null) => {
  if (val) {
    selected.value = ''
    emit('update:modelValue', { from: val[0], to: val[1], label: `${val[0]} ~ ${val[1]}` })
    emit('refresh')
  }
}

watch(refreshInterval, (val) => {
  if (timer) clearInterval(timer)
  if (val > 0) {
    timer = setInterval(() => emit('refresh'), val * 1000)
  }
}, { immediate: true })

onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<style scoped>
.time-range-selector {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
