<template>
  <div class="prometheus-config-editor">
    <el-tabs type="border-card" v-model="activeTab">
      <!-- Tab 1: Basic Settings -->
      <el-tab-pane label="基本设置" name="basic">
        <el-form label-width="120px" class="max-w-xl">
          <el-form-item label="安装目录">
            <el-input v-model="config.installDir" placeholder="~/prometheus" />
            <div class="text-xs text-gray-400 mt-1">Prometheus 二进制文件安装路径</div>
          </el-form-item>
          <el-form-item label="数据目录">
            <el-input v-model="config.dataDir" :placeholder="config.installDir + '/data'" />
            <div class="text-xs text-gray-400 mt-1">TSDB 时序数据库存储路径</div>
          </el-form-item>
          <el-form-item label="监听地址">
            <el-input v-model="config.cliFlags.webListenAddress" placeholder="0.0.0.0:9090" />
            <div class="text-xs text-gray-400 mt-1">Prometheus Web UI 和 API 监听地址</div>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- Tab 2: Global Config -->
      <el-tab-pane label="全局配置" name="global">
        <el-form label-width="160px" class="max-w-xl">
          <el-form-item label="scrape_interval">
            <el-input v-model="config.global.scrapeInterval" placeholder="15s" />
            <div class="text-xs text-gray-400 mt-1">默认采集间隔，各 job 可单独覆盖</div>
          </el-form-item>
          <el-form-item label="scrape_timeout">
            <el-input v-model="config.global.scrapeTimeout" placeholder="10s" />
            <div class="text-xs text-gray-400 mt-1">采集请求超时时间，必须小于 scrape_interval</div>
          </el-form-item>
          <el-form-item label="evaluation_interval">
            <el-input v-model="config.global.evaluationInterval" placeholder="15s" />
            <div class="text-xs text-gray-400 mt-1">告警规则和预聚合规则评估间隔</div>
          </el-form-item>
          <el-form-item label="外部标签">
            <div class="w-full">
              <div v-for="(val, key, idx) in config.global.externalLabels" :key="idx" class="flex items-center gap-2 mb-2">
                <el-input :model-value="key" placeholder="key" style="width: 140px" @input="updateLabelKey(key as string, $event)" />
                <span>=</span>
                <el-input :model-value="val" placeholder="value" style="width: 200px" @input="config.global.externalLabels[key as string] = $event" />
                <el-button type="danger" :icon="Delete" circle size="small" @click="removeLabel(key as string)" />
              </div>
              <el-button type="primary" size="small" @click="addLabel">+ 添加标签</el-button>
            </div>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- Tab 3: Scrape Configs -->
      <el-tab-pane label="采集配置" name="scrape">
        <div class="mb-4">
          <span class="mr-2 text-sm text-gray-500">快捷添加:</span>
          <el-button size="small" @click="addQuickJob('prometheus')">自监控</el-button>
          <el-button size="small" @click="addQuickJob('node_exporter')">Node Exporter</el-button>
          <el-button size="small" @click="addQuickJob('custom')">自定义</el-button>
        </div>

        <div v-for="(job, jobIdx) in config.scrapeConfigs" :key="jobIdx" class="mb-4">
          <el-card shadow="never">
            <template #header>
              <div class="flex items-center justify-between">
                <span class="font-medium">Job: {{ job.jobName || '(未命名)' }}</span>
                <el-button type="danger" size="small" text @click="removeJob(jobIdx)">删除此 Job</el-button>
              </div>
            </template>
            <el-form label-width="120px">
              <el-form-item label="job_name">
                <el-input v-model="job.jobName" placeholder="job 名称" style="max-width: 300px" />
              </el-form-item>
              <el-form-item label="metrics_path">
                <el-input v-model="job.metricsPath" placeholder="/metrics" style="max-width: 300px" />
              </el-form-item>
              <el-form-item label="scheme">
                <el-radio-group v-model="job.scheme">
                  <el-radio value="http">http</el-radio>
                  <el-radio value="https">https</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="scrape_interval">
                <el-input v-model="job.scrapeInterval" placeholder="留空使用全局值" style="max-width: 200px" />
                <div class="text-xs text-gray-400 mt-1">覆盖全局采集间隔（可选）</div>
              </el-form-item>
              <el-form-item label="targets">
                <div class="w-full">
                  <div v-for="(sc, scIdx) in job.staticConfigs" :key="scIdx">
                    <div v-for="(target, tIdx) in sc.targets" :key="tIdx" class="flex items-center gap-2 mb-2">
                      <el-input v-model="sc.targets[tIdx]" placeholder="host:port" style="max-width: 300px" />
                      <el-button type="danger" :icon="Delete" circle size="small" @click="removeTarget(job, scIdx, tIdx)" />
                    </div>
                  </div>
                  <el-button type="primary" size="small" @click="addTarget(job)">+ 添加目标</el-button>
                </div>
              </el-form-item>
            </el-form>
          </el-card>
        </div>

        <el-button type="primary" @click="addCustomJob">+ 添加采集任务</el-button>
      </el-tab-pane>

      <!-- Tab 4: Alerting Config -->
      <el-tab-pane label="告警" name="alerting">
        <el-form label-width="160px" class="max-w-xl">
          <el-form-item label="Alertmanager 地址">
            <div class="w-full">
              <div v-for="(target, idx) in alertmanagerTargets" :key="idx" class="flex items-center gap-2 mb-2">
                <el-input v-model="alertmanagerTargets[idx]" placeholder="localhost:9093" style="max-width: 300px" />
                <el-button type="danger" :icon="Delete" circle size="small" @click="alertmanagerTargets.splice(idx, 1)" />
              </div>
              <el-button type="primary" size="small" @click="alertmanagerTargets.push('')">+ 添加</el-button>
            </div>
          </el-form-item>
          <el-form-item label="规则文件路径">
            <div class="w-full">
              <div v-for="(rf, idx) in ruleFilesList" :key="idx" class="flex items-center gap-2 mb-2">
                <el-input v-model="ruleFilesList[idx]" placeholder="rules/*.yml" style="max-width: 300px" />
                <el-button type="danger" :icon="Delete" circle size="small" @click="ruleFilesList.splice(idx, 1)" />
              </div>
              <el-button type="primary" size="small" @click="ruleFilesList.push('')">+ 添加</el-button>
            </div>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- Tab 5: Remote Storage -->
      <el-tab-pane label="远程存储" name="remote">
        <div class="mb-6">
          <div class="text-base font-medium mb-3">Remote Write</div>
          <div v-for="(rw, idx) in remoteWriteList" :key="'rw-'+idx" class="flex items-center gap-2 mb-2">
            <el-input v-model="rw.url" placeholder="http://remote:9090/api/v1/write" style="max-width: 500px" />
            <el-button type="danger" :icon="Delete" circle size="small" @click="remoteWriteList.splice(idx, 1)" />
          </div>
          <el-button type="primary" size="small" @click="remoteWriteList.push({ url: '' })">+ 添加 Remote Write</el-button>
        </div>
        <el-divider />
        <div>
          <div class="text-base font-medium mb-3">Remote Read</div>
          <div v-for="(rr, idx) in remoteReadList" :key="'rr-'+idx" class="flex items-center gap-2 mb-2">
            <el-input v-model="rr.url" placeholder="http://remote:9090/api/v1/read" style="max-width: 400px" />
            <el-checkbox v-model="rr.readRecent">读取近期数据</el-checkbox>
            <el-button type="danger" :icon="Delete" circle size="small" @click="remoteReadList.splice(idx, 1)" />
          </div>
          <el-button type="primary" size="small" @click="remoteReadList.push({ url: '', readRecent: false })">+ 添加 Remote Read</el-button>
        </div>
      </el-tab-pane>

      <!-- Tab 6: CLI Flags -->
      <el-tab-pane label="启动参数" name="flags">
        <el-form label-width="140px" class="max-w-xl">
          <div class="text-base font-medium mb-3">存储设置</div>
          <el-form-item label="数据保留时间">
            <el-input v-model="config.cliFlags.storageTsdbRetentionTime" placeholder="15d" style="max-width: 200px" />
            <div class="text-xs text-gray-400 mt-1">超过此时间的数据将被删除</div>
          </el-form-item>
          <el-form-item label="数据保留大小">
            <el-input v-model="config.cliFlags.storageTsdbRetentionSize" placeholder="可选，如 50GB" style="max-width: 200px" />
            <div class="text-xs text-gray-400 mt-1">可选，超过此大小时删除旧数据</div>
          </el-form-item>
          <el-form-item label="WAL 压缩">
            <el-switch v-model="config.cliFlags.storageWalCompression" />
            <span class="text-xs text-gray-400 ml-2">减少约 50% 的 WAL 磁盘占用</span>
          </el-form-item>

          <el-divider />
          <div class="text-base font-medium mb-3">Web 设置</div>
          <el-form-item label="外部 URL">
            <el-input v-model="config.cliFlags.webExternalUrl" placeholder="反向代理时的外部访问地址" style="max-width: 400px" />
          </el-form-item>
          <el-form-item label="启用热重载">
            <el-switch v-model="config.cliFlags.webEnableLifecycle" />
            <span class="text-xs text-gray-400 ml-2">允许 POST /-/reload 重载配置</span>
          </el-form-item>
          <el-form-item label="启用管理 API">
            <el-switch v-model="config.cliFlags.webEnableAdminApi" />
            <span class="text-xs text-gray-400 ml-2">允许通过 API 删除时序数据</span>
          </el-form-item>

          <el-divider />
          <div class="text-base font-medium mb-3">查询设置</div>
          <el-form-item label="查询超时">
            <el-input v-model="config.cliFlags.queryTimeout" placeholder="2m" style="max-width: 200px" />
            <div class="text-xs text-gray-400 mt-1">单次查询最大执行时间</div>
          </el-form-item>
          <el-form-item label="最大并发查询">
            <el-input-number v-model="config.cliFlags.queryMaxConcurrency" :min="1" :max="100" />
            <div class="text-xs text-gray-400 mt-1">同时执行的查询上限</div>
          </el-form-item>

          <el-divider />
          <div class="text-base font-medium mb-3">日志设置</div>
          <el-form-item label="日志级别">
            <el-select v-model="config.cliFlags.logLevel" style="max-width: 200px">
              <el-option label="debug" value="debug" />
              <el-option label="info" value="info" />
              <el-option label="warn" value="warn" />
              <el-option label="error" value="error" />
            </el-select>
          </el-form-item>
          <el-form-item label="日志格式">
            <el-select v-model="config.cliFlags.logFormat" style="max-width: 200px">
              <el-option label="logfmt" value="logfmt" />
              <el-option label="json" value="json" />
            </el-select>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- Tab 7: YAML Editor -->
      <el-tab-pane label="YAML 文件" name="yaml">
        <div class="mb-4">
          <el-checkbox v-model="useRawYaml">使用自定义 YAML 文件（忽略其他标签页的设置）</el-checkbox>
        </div>

        <div class="mb-4">
          <el-upload
            :auto-upload="false"
            accept=".yml,.yaml"
            :show-file-list="false"
            :on-change="handleYamlUpload"
          >
            <el-button size="small" type="primary">上传 prometheus.yml</el-button>
          </el-upload>
        </div>

        <el-form-item label="" class="mb-4">
          <el-input
            v-model="rawYamlContent"
            type="textarea"
            :rows="16"
            placeholder="粘贴或上传 prometheus.yml 内容..."
            :disabled="!useRawYaml"
            class="font-mono"
          />
        </el-form-item>

        <el-button @click="handlePreview" :loading="previewing">预览生成的配置</el-button>

        <div v-if="yamlPreview" class="mt-4">
          <div class="text-sm font-medium mb-2">生成的 prometheus.yml:</div>
          <pre class="bg-gray-100 p-3 rounded text-sm font-mono overflow-auto max-h-80">{{ yamlPreview }}</pre>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { validatePrometheusConfig } from '@/api/prometheus/distribute'
import type { PrometheusConfig } from '@/types/prometheus/distribute'

const props = defineProps<{ modelValue: PrometheusConfig }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: PrometheusConfig): void }>()

const activeTab = ref('basic')
const useRawYaml = ref(false)
const rawYamlContent = ref('')
const yamlPreview = ref('')
const previewing = ref(false)

const config = reactive<PrometheusConfig>({ ...props.modelValue })

// Sync alertmanager targets as flat array for easy editing
const alertmanagerTargets = ref<string[]>(
  config.alerting?.alertmanagers?.[0]?.staticConfigs?.[0]?.targets || []
)
const ruleFilesList = ref<string[]>(config.ruleFiles || [])
const remoteWriteList = ref<Array<{ url: string }>>(
  config.remoteWrite?.map(rw => ({ url: rw.url })) || []
)
const remoteReadList = ref<Array<{ url: string; readRecent: boolean }>>(
  config.remoteRead?.map(rr => ({ url: rr.url, readRecent: rr.readRecent })) || []
)

// Watch and emit changes
watch(
  () => ({ ...config }),
  () => {
    syncDerivedFields()
    emit('update:modelValue', { ...config })
  },
  { deep: true }
)

watch([alertmanagerTargets, ruleFilesList, remoteWriteList, remoteReadList], () => {
  syncDerivedFields()
  emit('update:modelValue', { ...config })
}, { deep: true })

watch(useRawYaml, (val) => {
  config.rawYaml = val ? rawYamlContent.value : undefined
  emit('update:modelValue', { ...config })
})

watch(rawYamlContent, (val) => {
  if (useRawYaml.value) {
    config.rawYaml = val
    emit('update:modelValue', { ...config })
  }
})

function syncDerivedFields() {
  // Sync alertmanager targets back into structured config
  const filteredTargets = alertmanagerTargets.value.filter(t => t.trim())
  if (filteredTargets.length > 0) {
    config.alerting = {
      alertmanagers: [{
        staticConfigs: [{ targets: filteredTargets, labels: {} }]
      }]
    }
  } else {
    config.alerting = undefined
  }

  // Sync rule files
  const filteredRules = ruleFilesList.value.filter(r => r.trim())
  config.ruleFiles = filteredRules.length > 0 ? filteredRules : undefined

  // Sync remote write
  const filteredRw = remoteWriteList.value.filter(rw => rw.url.trim())
  config.remoteWrite = filteredRw.length > 0 ? filteredRw.map(rw => ({ url: rw.url })) : undefined

  // Sync remote read
  const filteredRr = remoteReadList.value.filter(rr => rr.url.trim())
  config.remoteRead = filteredRr.length > 0 ? filteredRr : undefined
}

// External labels helpers
function addLabel() {
  const key = 'label_' + Object.keys(config.global.externalLabels).length
  config.global.externalLabels[key] = ''
}

function removeLabel(key: string) {
  delete config.global.externalLabels[key]
}

function updateLabelKey(oldKey: string, newKey: string) {
  const val = config.global.externalLabels[oldKey]
  delete config.global.externalLabels[oldKey]
  config.global.externalLabels[newKey] = val
}

// Scrape config helpers
function addQuickJob(type: string) {
  if (type === 'prometheus') {
    config.scrapeConfigs.push({
      jobName: 'prometheus',
      metricsPath: '/metrics',
      scheme: 'http',
      staticConfigs: [{ targets: ['localhost:9090'], labels: {} }]
    })
  } else if (type === 'node_exporter') {
    config.scrapeConfigs.push({
      jobName: 'node_exporter',
      metricsPath: '/metrics',
      scheme: 'http',
      staticConfigs: [{ targets: ['localhost:9100'], labels: {} }]
    })
  } else {
    addCustomJob()
  }
}

function addCustomJob() {
  config.scrapeConfigs.push({
    jobName: '',
    metricsPath: '/metrics',
    scheme: 'http',
    staticConfigs: [{ targets: [''], labels: {} }]
  })
}

function removeJob(idx: number) {
  config.scrapeConfigs.splice(idx, 1)
}

function addTarget(job: any) {
  if (job.staticConfigs.length === 0) {
    job.staticConfigs.push({ targets: [''], labels: {} })
  } else {
    job.staticConfigs[0].targets.push('')
  }
}

function removeTarget(job: any, scIdx: number, tIdx: number) {
  job.staticConfigs[scIdx].targets.splice(tIdx, 1)
  if (job.staticConfigs[scIdx].targets.length === 0) {
    job.staticConfigs.splice(scIdx, 1)
  }
}

// YAML upload
function handleYamlUpload(file: any) {
  const reader = new FileReader()
  reader.onload = (e) => {
    rawYamlContent.value = e.target?.result as string
    useRawYaml.value = true
  }
  reader.readAsText(file.raw)
}

// Preview generated YAML
async function handlePreview() {
  previewing.value = true
  try {
    const res = await validatePrometheusConfig(config)
    yamlPreview.value = res?.yamlPreview || ''
  } catch {
    ElMessage.error('配置验证失败')
  } finally {
    previewing.value = false
  }
}
</script>
