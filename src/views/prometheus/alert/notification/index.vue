<template>
  <div class="page-container p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <span class="font-medium">通知渠道配置</span>
        <el-button type="primary" @click="handleAdd">
          <el-icon class="mr-1"><Plus /></el-icon>新增渠道
        </el-button>
      </div>
    </el-card>

    <div v-loading="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <el-card v-for="channel in channels" :key="channel.id" shadow="hover">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <el-icon :size="24" :color="channelColors[channel.type]"><component :is="channelIcons[channel.type]" /></el-icon>
            <div>
              <div class="font-medium">{{ channel.name }}</div>
              <div class="text-xs text-gray-400">{{ channelLabels[channel.type] }}</div>
            </div>
          </div>
          <el-switch v-model="channel.enabled" @change="handleToggle(channel)" />
        </div>
        <div class="text-sm text-gray-500 mb-3">
          <div v-for="(val, key) in channel.config" :key="key" class="truncate">
            <span class="text-gray-400">{{ key }}:</span> {{ val }}
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <el-button size="small" @click="handleTest(channel)">测试</el-button>
          <el-button size="small" type="primary" link @click="handleEdit(channel)">编辑</el-button>
          <el-popconfirm title="确认删除?" @confirm="handleDelete(channel.id)">
            <template #reference>
              <el-button size="small" type="danger" link>删除</el-button>
            </template>
          </el-popconfirm>
        </div>
      </el-card>
    </div>

    <el-dialog v-model="dialogVisible" :title="editingChannel ? '编辑通知渠道' : '新增通知渠道'" width="520px" destroy-on-close>
      <el-form :model="formData" label-width="100px">
        <el-form-item label="渠道类型">
          <el-select v-model="formData.type" style="width: 100%">
            <el-option label="钉钉" value="dingtalk" /><el-option label="企微" value="wechat" />
            <el-option label="邮件" value="email" /><el-option label="Slack" value="slack" />
            <el-option label="Webhook" value="webhook" />
          </el-select>
        </el-form-item>
        <el-form-item label="渠道名称">
          <el-input v-model="formData.name" placeholder="通知渠道名称" />
        </el-form-item>
        <el-form-item label="Webhook URL">
          <el-input v-model="formData.webhook" placeholder="Webhook URL" />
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
import { Plus, ChatDotRound, Message, Promotion, Link } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { fetchNotificationChannels, createNotificationChannel, updateNotificationChannel, deleteNotificationChannel, testNotificationChannel } from '@/api/prometheus/alert'
import type { NotificationChannel } from '@/types/prometheus'

const channels = ref<NotificationChannel[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingChannel = ref<NotificationChannel | null>(null)
const formData = ref({ type: 'dingtalk' as NotificationChannel['type'], name: '', webhook: '' })

const channelIcons: Record<string, any> = { dingtalk: ChatDotRound, wechat: ChatDotRound, email: Message, slack: Promotion, webhook: Link }
const channelColors: Record<string, string> = { dingtalk: '#2196F3', wechat: '#07C160', email: '#EA4335', slack: '#4A154B', webhook: '#FF6B35' }
const channelLabels: Record<string, string> = { dingtalk: '钉钉机器人', wechat: '企业微信', email: '邮件通知', slack: 'Slack', webhook: '自定义Webhook' }

const loadChannels = async () => {
  loading.value = true
  try {
    const res = await fetchNotificationChannels()
    channels.value = (res as any)?.data?.list || []
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(() => { loadChannels() })

const handleAdd = () => { editingChannel.value = null; formData.value = { type: 'dingtalk', name: '', webhook: '' }; dialogVisible.value = true }
const handleEdit = (ch: NotificationChannel) => {
  editingChannel.value = ch
  formData.value = { type: ch.type, name: ch.name, webhook: ch.config.webhook || ch.config.url || '' }
  dialogVisible.value = true
}
const handleSubmit = async () => {
  try {
    const data = { type: formData.value.type, name: formData.value.name, config: { webhook: formData.value.webhook } }
    if (editingChannel.value) {
      await updateNotificationChannel(editingChannel.value.id, data)
      ElMessage.success('修改成功')
    } else {
      await createNotificationChannel(data)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    await loadChannels()
  } catch (e) {
    ElMessage.error('操作失败')
  }
}
const handleDelete = async (id: string) => {
  try {
    await deleteNotificationChannel(id)
    ElMessage.success('删除成功')
    await loadChannels()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}
const handleToggle = async (ch: NotificationChannel) => {
  try {
    await updateNotificationChannel(ch.id, { enabled: ch.enabled })
    ElMessage.success(`${ch.name} 已${ch.enabled ? '启用' : '禁用'}`)
  } catch (e) {
    ElMessage.error('操作失败')
    await loadChannels()
  }
}
const handleTest = async (ch: NotificationChannel) => {
  try {
    ElMessage.info(`正在发送测试通知到: ${ch.name}`)
    await testNotificationChannel(ch.id)
    ElMessage.success('测试通知发送成功')
  } catch (e) {
    ElMessage.error('测试通知发送失败')
  }
}
</script>
