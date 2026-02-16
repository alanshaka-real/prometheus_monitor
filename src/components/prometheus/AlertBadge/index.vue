<template>
  <el-tag :type="tagType" :effect="effect" size="small" round>
    <el-icon v-if="showIcon" style="margin-right: 2px"><component :is="iconComponent" /></el-icon>
    {{ label }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WarningFilled, CircleCheckFilled, InfoFilled, CircleCloseFilled } from '@element-plus/icons-vue'

const props = withDefaults(defineProps<{
  severity?: 'info' | 'warning' | 'error' | 'critical'
  status?: 'firing' | 'resolved' | 'pending' | 'enabled' | 'disabled'
  showIcon?: boolean
  effect?: 'dark' | 'light' | 'plain'
}>(), {
  showIcon: true,
  effect: 'light'
})

const tagType = computed(() => {
  if (props.status === 'resolved') return 'success'
  if (props.status === 'disabled') return 'info'
  if (props.status === 'pending') return 'warning'
  switch (props.severity) {
    case 'info': return 'info'
    case 'warning': return 'warning'
    case 'error': return 'danger'
    case 'critical': return 'danger'
    default: return 'info'
  }
})

const iconComponent = computed(() => {
  if (props.status === 'resolved') return CircleCheckFilled
  switch (props.severity) {
    case 'info': return InfoFilled
    case 'warning': return WarningFilled
    case 'error': return CircleCloseFilled
    case 'critical': return CircleCloseFilled
    default: return InfoFilled
  }
})

const label = computed(() => {
  if (props.status === 'resolved') return '已恢复'
  if (props.status === 'firing') return props.severity === 'critical' ? '严重' : props.severity === 'error' ? '错误' : props.severity === 'warning' ? '警告' : '信息'
  if (props.status === 'enabled') return '启用'
  if (props.status === 'disabled') return '禁用'
  if (props.status === 'pending') return '待处理'
  switch (props.severity) {
    case 'info': return '信息'
    case 'warning': return '警告'
    case 'error': return '错误'
    case 'critical': return '严重'
    default: return ''
  }
})
</script>
