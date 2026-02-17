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

          <!-- Blackbox Exporter specific -->
          <template v-if="comp.name === 'blackbox_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">HTTP 探针配置</div>
            <el-form-item label="探针超时">
              <el-input v-model="configs[comp.name].blackboxTimeout" placeholder="5s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">探针超时时间，如 5s、10s</div>
            </el-form-item>
            <el-form-item label="HTTP 方法">
              <el-select v-model="configs[comp.name].blackboxProbeHttpMethod" style="max-width: 200px">
                <el-option label="GET" value="GET" />
                <el-option label="POST" value="POST" />
                <el-option label="HEAD" value="HEAD" />
                <el-option label="PUT" value="PUT" />
              </el-select>
            </el-form-item>
            <el-form-item label="有效状态码">
              <el-input v-model="configs[comp.name].blackboxProbeHttpValidCodes" placeholder="留空表示所有 2xx" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔的状态码，如 200,301,302；留空表示所有 2xx 均有效</div>
            </el-form-item>
            <el-form-item label="跟随重定向">
              <el-switch v-model="configs[comp.name].blackboxProbeFollowRedirects" />
              <span class="text-xs text-gray-400 ml-2">HTTP 探针是否跟随 3xx 重定向</span>
            </el-form-item>
            <el-form-item label="IP 协议优先">
              <el-select v-model="configs[comp.name].blackboxProbePreferredIp" style="max-width: 200px">
                <el-option label="IPv4" value="ip4" />
                <el-option label="IPv6" value="ip6" />
              </el-select>
            </el-form-item>
            <el-form-item label="跳过 TLS 验证">
              <el-switch v-model="configs[comp.name].blackboxProbeTlsInsecure" />
              <span class="text-xs text-gray-400 ml-2">跳过 HTTPS 证书验证（测试环境可开启）</span>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">探针模块开关</div>
            <el-form-item label="启用 ICMP 探针">
              <el-switch v-model="configs[comp.name].blackboxEnableIcmp" />
              <span class="text-xs text-gray-400 ml-2">ICMP Ping 探针模块</span>
            </el-form-item>
            <el-form-item label="启用 TCP 探针">
              <el-switch v-model="configs[comp.name].blackboxEnableTcp" />
              <span class="text-xs text-gray-400 ml-2">TCP 端口连通性探针模块</span>
            </el-form-item>
          </template>

          <!-- Process Exporter specific -->
          <template v-if="comp.name === 'process_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">进程匹配模式</div>
            <el-form-item label="匹配模式">
              <el-radio-group v-model="configs[comp.name].processUseConfig">
                <el-radio :value="false">简单模式（进程名列表）</el-radio>
                <el-radio :value="true">配置文件模式（YAML）</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="!configs[comp.name].processUseConfig" label="进程名模式">
              <el-input v-model="configs[comp.name].processNames" placeholder="如: nginx,mysql,redis" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔要监控的进程名，对应 -procnames</div>
            </el-form-item>
            <el-form-item v-else label="配置文件内容">
              <el-input
                v-model="configs[comp.name].processConfigYaml"
                type="textarea"
                :rows="8"
                placeholder="process_names:
  - name: &quot;{{.Comm}}&quot;
    cmdline:
    - '.+'"
                style="font-family: monospace"
              />
              <div class="text-xs text-gray-400 mt-1">process_exporter_config.yml 文件内容</div>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">高级选项</div>
            <el-form-item label="跟踪子进程">
              <el-switch v-model="configs[comp.name].processChildren" />
              <span class="text-xs text-gray-400 ml-2">将子进程指标归入父进程组</span>
            </el-form-item>
            <el-form-item label="跟踪线程">
              <el-switch v-model="configs[comp.name].processThreads" />
              <span class="text-xs text-gray-400 ml-2">采集线程级指标</span>
            </el-form-item>
            <el-form-item label="定期重新扫描">
              <el-switch v-model="configs[comp.name].processRecheck" />
              <span class="text-xs text-gray-400 ml-2">定期重新扫描进程列表（高负载场景不建议开启）</span>
            </el-form-item>
            <el-form-item label="采集 smaps 内存">
              <el-switch v-model="configs[comp.name].processGatherSmaps" />
              <span class="text-xs text-gray-400 ml-2">读取 /proc/[pid]/smaps 获取精确内存数据</span>
            </el-form-item>
          </template>

          <!-- cAdvisor specific -->
          <template v-if="comp.name === 'cadvisor'">
            <el-divider />
            <div class="text-base font-medium mb-3">容器设置</div>
            <el-form-item label="仅 Docker 容器">
              <el-switch v-model="configs[comp.name].dockerOnly" />
              <span class="text-xs text-gray-400 ml-2">仅监控 Docker 容器，对应 --docker_only</span>
            </el-form-item>
            <el-form-item label="存储容器标签">
              <el-switch v-model="configs[comp.name].cadvisorStoreContainerLabels" />
              <span class="text-xs text-gray-400 ml-2">将容器标签作为指标标签导出</span>
            </el-form-item>
            <el-form-item label="标签白名单">
              <el-input v-model="configs[comp.name].cadvisorWhitelistedLabels" placeholder="如: app,env,version" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔允许导出的容器标签名</div>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">性能调优</div>
            <el-form-item label="采集间隔">
              <el-input v-model="configs[comp.name].housekeepingInterval" placeholder="10s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">容器资源采集间隔，对应 --housekeeping_interval</div>
            </el-form-item>
            <el-form-item label="数据保留时间">
              <el-input v-model="configs[comp.name].cadvisorStorageDuration" placeholder="2m" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">内存中保留数据时长，对应 --storage_duration</div>
            </el-form-item>
            <el-form-item label="禁用指标">
              <el-input v-model="configs[comp.name].cadvisorDisableMetrics" placeholder="如: udp,tcp,sched,hugetlb" />
              <div class="text-xs text-gray-400 mt-1">逗号分隔要禁用的指标类型</div>
            </el-form-item>
            <el-form-item label="负载读取器">
              <el-switch v-model="configs[comp.name].cadvisorEnableLoadReader" />
              <span class="text-xs text-gray-400 ml-2">启用系统负载采集（需 root 权限）</span>
            </el-form-item>
            <el-form-item label="最大 CPU 数">
              <el-input-number v-model="configs[comp.name].cadvisorMaxProcs" :min="0" :max="256" />
              <div class="text-xs text-gray-400 mt-1">cAdvisor 使用的最大 CPU 核数，0 = 不限制</div>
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
            <el-divider />
            <div class="text-base font-medium mb-3">采集项</div>
            <div class="grid grid-cols-2 gap-x-4">
              <el-form-item label="Slave Status">
                <el-checkbox v-model="configs[comp.name].mysqlCollectSlaveStatus">采集主从复制状态</el-checkbox>
              </el-form-item>
              <el-form-item label="Info Schema Tables">
                <el-checkbox v-model="configs[comp.name].mysqlCollectInfoSchemaTables">采集表信息</el-checkbox>
              </el-form-item>
              <el-form-item label="Perf Schema Events">
                <el-checkbox v-model="configs[comp.name].mysqlCollectPerfSchemaEvents">采集性能事件等待</el-checkbox>
              </el-form-item>
              <el-form-item label="Auto Increment">
                <el-checkbox v-model="configs[comp.name].mysqlCollectAutoIncrementColumns">采集自增列</el-checkbox>
              </el-form-item>
              <el-form-item label="Binlog Size">
                <el-checkbox v-model="configs[comp.name].mysqlCollectBinlogSize">采集 Binlog 大小</el-checkbox>
              </el-form-item>
              <el-form-item label="Global Variables">
                <el-checkbox v-model="configs[comp.name].mysqlCollectGlobalVariables">采集全局变量</el-checkbox>
              </el-form-item>
              <el-form-item label="Global Status">
                <el-checkbox v-model="configs[comp.name].mysqlCollectGlobalStatus">采集全局状态</el-checkbox>
              </el-form-item>
            </div>
            <el-divider />
            <div class="text-base font-medium mb-3">高级</div>
            <el-form-item label="锁等待超时(秒)">
              <el-input-number v-model="configs[comp.name].mysqlLockWaitTimeout" :min="1" :max="60" />
              <div class="text-xs text-gray-400 mt-1">exporter 获取锁的超时时间，默认 2 秒</div>
            </el-form-item>
          </template>

          <!-- Redis Exporter specific -->
          <template v-if="comp.name === 'redis_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">连接配置</div>
            <el-form-item label="Redis 地址" required>
              <el-input v-model="configs[comp.name].redisAddr" placeholder="redis://localhost:6379" />
              <div class="text-xs text-gray-400 mt-1">Redis 连接地址，对应 --redis.addr</div>
            </el-form-item>
            <el-form-item label="Redis 密码">
              <el-input v-model="configs[comp.name].redisPassword" type="password" show-password placeholder="可选" />
              <div class="text-xs text-gray-400 mt-1">Redis 认证密码，对应 --redis.password</div>
            </el-form-item>
            <el-form-item label="连接超时">
              <el-input v-model="configs[comp.name].redisConnectionTimeout" placeholder="15s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">连接 Redis 的超时时间</div>
            </el-form-item>
            <el-form-item label="跳过 TLS 验证">
              <el-switch v-model="configs[comp.name].redisSkipTlsVerification" />
              <span class="text-xs text-gray-400 ml-2">跳过 TLS 证书验证</span>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">架构模式</div>
            <el-form-item label="运行模式">
              <el-radio-group :model-value="configs[comp.name].redisIsCluster ? 'cluster' : configs[comp.name].redisIsSentinel ? 'sentinel' : 'standalone'" @update:model-value="(v: any) => { configs[comp.name].redisIsCluster = v === 'cluster'; configs[comp.name].redisIsSentinel = v === 'sentinel' }">
                <el-radio value="standalone">单机</el-radio>
                <el-radio value="cluster">集群</el-radio>
                <el-radio value="sentinel">哨兵</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">指标选项</div>
            <el-form-item label="系统指标">
              <el-switch v-model="configs[comp.name].redisIncludeSystemMetrics" />
              <span class="text-xs text-gray-400 ml-2">包含系统级指标（Go runtime 等）</span>
            </el-form-item>
            <el-form-item label="指标命名空间">
              <el-input v-model="configs[comp.name].redisNamespace" placeholder="redis" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">指标前缀命名空间，默认 redis</div>
            </el-form-item>
            <el-form-item label="检查 Key 模式">
              <el-input v-model="configs[comp.name].redisCheckKeys" placeholder="如: db0=user:*,db0=order:*" />
              <div class="text-xs text-gray-400 mt-1">按 glob 模式检查 Key 大小和数量</div>
            </el-form-item>
          </template>

          <!-- Nginx Exporter specific -->
          <template v-if="comp.name === 'nginx_exporter'">
            <el-divider />
            <div class="text-base font-medium mb-3">连接配置</div>
            <el-form-item label="stub_status URL" required>
              <el-input v-model="configs[comp.name].nginxScrapeUri" placeholder="http://localhost:8080/stub_status" />
              <div class="text-xs text-gray-400 mt-1">Nginx stub_status 模块地址，对应 --nginx.scrape-uri</div>
            </el-form-item>
            <el-form-item label="Nginx Plus">
              <el-switch v-model="configs[comp.name].nginxIsPlus" />
              <span class="text-xs text-gray-400 ml-2">启用 Nginx Plus API 模式（使用 /api/ 接口）</span>
            </el-form-item>
            <el-form-item label="超时时间">
              <el-input v-model="configs[comp.name].nginxTimeout" placeholder="5s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">请求 Nginx 的超时时间</div>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">重试设置</div>
            <el-form-item label="重试次数">
              <el-input-number v-model="configs[comp.name].nginxRetries" :min="0" :max="10" />
              <div class="text-xs text-gray-400 mt-1">连接失败时的重试次数，0 = 不重试</div>
            </el-form-item>
            <el-form-item label="重试间隔">
              <el-input v-model="configs[comp.name].nginxRetryInterval" placeholder="0s" style="max-width: 200px" />
              <div class="text-xs text-gray-400 mt-1">两次重试之间的等待时间</div>
            </el-form-item>
            <el-divider />
            <div class="text-base font-medium mb-3">SSL/TLS</div>
            <el-form-item label="SSL 验证">
              <el-switch v-model="configs[comp.name].nginxSslVerify" />
              <span class="text-xs text-gray-400 ml-2">验证 Nginx 的 SSL 证书（生产环境建议开启）</span>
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
      return {
        ...base,
        blackboxTimeout: '5s',
        blackboxProbeHttpMethod: 'GET',
        blackboxProbeHttpValidCodes: '',
        blackboxProbeFollowRedirects: true,
        blackboxProbePreferredIp: 'ip4',
        blackboxProbeTlsInsecure: false,
        blackboxEnableIcmp: true,
        blackboxEnableTcp: true
      }
    case 'process_exporter':
      return {
        ...base,
        processNames: '',
        processUseConfig: false,
        processConfigYaml: '',
        processChildren: true,
        processThreads: true,
        processRecheck: false,
        processGatherSmaps: true
      }
    case 'cadvisor':
      return {
        ...base,
        dockerOnly: false,
        housekeepingInterval: '10s',
        cadvisorStorageDuration: '2m',
        cadvisorDisableMetrics: '',
        cadvisorEnableLoadReader: false,
        cadvisorStoreContainerLabels: true,
        cadvisorWhitelistedLabels: '',
        cadvisorMaxProcs: 0
      }
    case 'mysql_exporter':
      return {
        ...base,
        mysqlUser: '',
        mysqlPassword: '',
        mysqlHost: 'localhost',
        mysqlPort: 3306,
        mysqlCollectSlaveStatus: false,
        mysqlCollectInfoSchemaTables: false,
        mysqlCollectPerfSchemaEvents: false,
        mysqlCollectAutoIncrementColumns: false,
        mysqlCollectBinlogSize: false,
        mysqlCollectGlobalVariables: true,
        mysqlCollectGlobalStatus: true,
        mysqlLockWaitTimeout: 2
      }
    case 'redis_exporter':
      return {
        ...base,
        redisAddr: 'redis://localhost:6379',
        redisPassword: '',
        redisIsCluster: false,
        redisIsSentinel: false,
        redisIncludeSystemMetrics: false,
        redisConnectionTimeout: '15s',
        redisNamespace: 'redis',
        redisCheckKeys: '',
        redisSkipTlsVerification: false
      }
    case 'nginx_exporter':
      return {
        ...base,
        nginxScrapeUri: 'http://localhost:8080/stub_status',
        nginxIsPlus: false,
        nginxTimeout: '5s',
        nginxRetries: 0,
        nginxRetryInterval: '0s',
        nginxSslVerify: true
      }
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
