<template>
  <div class="component-config-editor">
    <el-tabs v-model="activeTab" type="border-card">
      <el-tab-pane
        v-for="comp in visibleComponents"
        :key="comp.name"
        :label="comp.displayName"
        :name="comp.name"
      >
        <!-- Common fields -->
        <el-form label-width="130px" class="max-w-xl">
          <div class="text-base font-medium mb-3">通用配置</div>
          <el-form-item label="安装目录">
            <el-input v-model="configs[comp.name].installDir" :placeholder="'~/prometheus/' + comp.name" />
            <div class="text-xs text-gray-400 mt-1">组件二进制文件安装路径</div>
          </el-form-item>
          <el-form-item label="监听端口">
            <el-input-number v-model="configs[comp.name].port" :min="1" :max="65535" />
            <div class="text-xs text-gray-400 mt-1">默认端口: {{ comp.defaultPort }}</div>
          </el-form-item>
          <el-form-item label="日志级别">
            <el-select v-model="configs[comp.name].logLevel" style="max-width: 200px">
              <el-option label="debug" value="debug" />
              <el-option label="info" value="info" />
              <el-option label="warn" value="warn" />
              <el-option label="error" value="error" />
            </el-select>
          </el-form-item>

          <!-- Node Exporter specific -->
          <template v-if="comp.name === 'node_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">Node Exporter 配置</div>
            <el-form-item label="禁用采集器">
              <el-input v-model="configs[comp.name].disabledCollectors" placeholder="如: arp,bcache,bonding" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔要禁用的采集器名称，对应 --no-collector.{name}</div>
            </el-form-item>
          </template>

          <!-- Process Exporter specific -->
          <template v-if="comp.name === 'process_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">Process Exporter 配置</div>
            <el-form-item label="进程名模式">
              <el-input v-model="configs[comp.name].processNames" placeholder="如: nginx,mysql,redis" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔要监控的进程名，对应 --procnames</div>
            </el-form-item>
          </template>

          <!-- cAdvisor specific -->
          <template v-if="comp.name === 'cadvisor'">
            <el-divider />
            <div class="text-base font-medium mb-3">cAdvisor 配置</div>
            <el-form-item label="仅 Docker 容器">
              <el-switch v-model="configs[comp.name].dockerOnly" />
              <span class="text-xs text-gray-400 ml-2">仅监控 Docker 容器，对应 --docker_only</span>
            </el-form-item>
            <el-form-item label="采集间隔">
              <el-input v-model="configs[comp.name].housekeepingInterval" placeholder="10s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">容器资源采集间隔，对应 --housekeeping_interval</div>
            </el-form-item>
          </template>

          <!-- MySQL Exporter specific -->
          <template v-if="comp.name === 'mysql_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">MySQL 连接配置</div>
            <el-form-item label="MySQL 用户名" required>
              <el-input v-model="configs[comp.name].mysqlUser" placeholder="exporter" />
            </el-form-item>
            <el-form-item label="MySQL 密码" required>
              <el-input v-model="configs[comp.name].mysqlPassword" type="password" show-password placeholder="输入密码" />
            </el-form-item>
            <el-form-item label="MySQL 地址">
              <el-input v-model="configs[comp.name].mysqlHost" placeholder="localhost" />
              <div class="text-xs text-gray-400 mt-1">默认 localhost</div>
            </el-form-item>
            <el-form-item label="MySQL 端口">
              <el-input-number v-model="configs[comp.name].mysqlPort" :min="1" :max="65535" />
              <div class="text-xs text-gray-400 mt-1">默认 3306</div>
            </el-form-item>
          </template>

          <!-- Redis Exporter specific -->
          <template v-if="comp.name === 'redis_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">Redis 连接配置</div>
            <el-form-item label="Redis 地址" required>
              <el-input v-model="configs[comp.name].redisAddr" placeholder="redis://localhost:6379" />
              <div class="text-xs text-gray-400 mt-1">Redis 连接地址，对应 --redis.addr</div>
            </el-form-item>
            <el-form-item label="Redis 密码">
              <el-input v-model="configs[comp.name].redisPassword" type="password" show-password placeholder="可选" />
              <div class="text-xs text-gray-400 mt-1">Redis 认证密码，对应 --redis.password</div>
            </el-form-item>
          </template>

          <!-- Nginx Exporter specific -->
          <template v-if="comp.name === 'nginx_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">Nginx 连接配置</div>
            <el-form-item label="stub_status URL" required>
              <el-input v-model="configs[comp.name].nginxScrapeUri" placeholder="http://localhost:8080/stub_status" />
              <div class="text-xs text-gray-400 mt-1">Nginx stub_status 模块地址，对应 --nginx.scrape-uri</div>
            </el-form-item>
          </template>
        </el-form>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import type { ComponentConfigMap } from '@/types/prometheus/distribute'

const props = defineProps<{
  modelValue: ComponentConfigMap
  selectedComponents: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: ComponentConfigMap): void
}>()

const componentMeta = [
  { name: 'node_exporter', displayName: 'Node Exporter', defaultPort: 9100 },
  { name: 'blackbox_exporter', displayName: 'Blackbox Exporter', defaultPort: 9115 },
  { name: 'process_exporter', displayName: 'Process Exporter', defaultPort: 9256 },
  { name: 'cadvisor', displayName: 'cAdvisor', defaultPort: 8080 },
  { name: 'mysql_exporter', displayName: 'MySQL Exporter', defaultPort: 9104 },
  { name: 'redis_exporter', displayName: 'Redis Exporter', defaultPort: 9121 },
  { name: 'nginx_exporter', displayName: 'Nginx Exporter', defaultPort: 9113 }
]

const defaultPortMap: Record<string, number> = {
  node_exporter: 9100,
  blackbox_exporter: 9115,
  process_exporter: 9256,
  cadvisor: 8080,
  mysql_exporter: 9104,
  redis_exporter: 9121,
  nginx_exporter: 9113
}

function createDefaultConfig(name: string): any {
  const base = {
    installDir: '~/prometheus/' + name,
    port: defaultPortMap[name] || 9100,
    logLevel: 'info' as const
  }
  switch (name) {
    case 'node_exporter':
      return { ...base, disabledCollectors: '' }
    case 'blackbox_exporter':
      return { ...base }
    case 'process_exporter':
      return { ...base, processNames: '' }
    case 'cadvisor':
      return { ...base, dockerOnly: false, housekeepingInterval: '10s' }
    case 'mysql_exporter':
      return { ...base, mysqlUser: '', mysqlPassword: '', mysqlHost: 'localhost', mysqlPort: 3306 }
    case 'redis_exporter':
      return { ...base, redisAddr: 'redis://localhost:6379', redisPassword: '' }
    case 'nginx_exporter':
      return { ...base, nginxScrapeUri: 'http://localhost:8080/stub_status' }
    default:
      return { ...base }
  }
}

// Internal reactive state
const configs = reactive<Record<string, any>>({})
const activeTab = ref('')

const visibleComponents = computed(() =>
  componentMeta.filter(c => props.selectedComponents.includes(c.name))
)

// Watch selectedComponents to add/remove configs and manage active tab
watch(() => props.selectedComponents, () => {
  for (const comp of props.selectedComponents) {
    if (comp === 'prometheus') continue
    if (!configs[comp]) {
      configs[comp] = (props.modelValue as any)?.[comp]
        ? { ...(props.modelValue as any)[comp] }
        : createDefaultConfig(comp)
    }
  }
  for (const key of Object.keys(configs)) {
    if (!props.selectedComponents.includes(key)) {
      delete configs[key]
    }
  }
  // Update active tab if current is no longer visible
  const visible = visibleComponents.value
  if (visible.length > 0 && !visible.some(v => v.name === activeTab.value)) {
    activeTab.value = visible[0].name
  }
}, { immediate: true })

// Watch configs deeply and emit
watch(configs, () => {
  const result: ComponentConfigMap = {}
  for (const [key, val] of Object.entries(configs)) {
    ;(result as any)[key] = { ...val }
  }
  emit('update:modelValue', result)
}, { deep: true })
</script>
