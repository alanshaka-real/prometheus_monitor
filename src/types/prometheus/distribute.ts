export interface DistributeMachine {
  id: string
  name: string
  ip: string
  sshPort: number
  sshUsername: string
  sshPassword?: string
  osType: string | null
  osArch: string | null
  osDistribution: string | null
  status: 'online' | 'offline' | 'unknown'
  labels: Record<string, string> | null
  lastCheckedAt: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
}

export interface DistributeTask {
  id: string
  name: string
  mode: 'batch_unified' | 'batch_custom' | 'single'
  status: 'pending' | 'running' | 'success' | 'partial_fail' | 'failed' | 'cancelled'
  machineCount: number
  successCount: number
  failCount: number
  components: string[]
  config: Record<string, any> | null
  startedAt: string | null
  finishedAt: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
}

export interface DistributeTaskDetail {
  id: string
  taskId: string
  machineId: string
  machineIp: string
  components: string[]
  componentConfig: Record<string, any> | null
  status: 'pending' | 'running' | 'success' | 'failed' | 'cancelled'
  progress: number
  currentStep: string | null
  logText: string | null
  errorMessage: string | null
  startedAt: string | null
  finishedAt: string | null
  createdAt: string
}

export interface DistributeSoftware {
  id: string
  name: string
  displayName: string
  version: string
  osType: string
  osArch: string
  fileName: string
  fileSize: number
  fileHash: string | null
  defaultPort: number | null
  installScript: string | null
  description: string | null
  createdAt: string
}

export interface ComponentDetectResult {
  name: string
  displayName: string
  installed: boolean
  installPath: string | null
  serviceExists: boolean
  runningStatus: 'running' | 'stopped' | 'unknown'
  version: string | null
  port: number | null
}

export interface MachineDetectResult {
  machineId: string
  machineName: string
  machineIp: string
  osType: string
  osArch: string
  osDistribution: string
  hostname: string
  kernelVersion: string
  cpuCores: number
  cpuModel: string
  memoryTotal: string
  diskTotal: string
  diskUsed: string
  diskAvail: string
  uptime: string
  components: ComponentDetectResult[]
  success: boolean
  message: string
}

export interface SshTestResult {
  success: boolean
  message: string
}

export interface TaskProgressMessage {
  type: 'progress'
  taskId: string
  detailId: string
  machineIp: string
  progress: number
  currentStep: string
  component: string
}

export interface TaskLogMessage {
  type: 'log'
  taskId: string
  detailId: string
  machineIp: string
  line: string
  timestamp: string
  level: 'info' | 'warn' | 'error'
}

export interface TaskStatusMessage {
  type: 'status'
  taskId: string
  detailId: string
  machineIp: string
  status: string
  message: string
}

export type DistributeWebSocketMessage = TaskProgressMessage | TaskLogMessage | TaskStatusMessage

// ==================== Software Download/Upload ====================

export interface SoftwareDownloadVO {
  downloadId: string
  status: 'checking' | 'running' | 'completed' | 'failed'
  totalComponents: number
  completedComponents: number
  skippedComponents: number
  totalFiles: number
  downloadedFiles: number
  failedFiles: number
  skippedFiles: number
  currentComponent: string | null
  currentFile: string | null
  message: string | null
  results: ComponentDownloadResult[]
}

export interface ComponentDownloadResult {
  name: string
  displayName: string
  previousVersion: string | null
  newVersion: string | null
  status: 'success' | 'partial' | 'failed' | 'skipped'
  filesDownloaded: number
  filesFailed: number
}

export interface SoftwareUploadVO {
  name: string
  displayName: string
  version: string
  osType: string
  osArch: string
  fileName: string
  fileSize: number
  message: string
  replacedCount: number
}

// ==================== Prometheus Config ====================

export interface PrometheusGlobalConfig {
  scrapeInterval: string
  scrapeTimeout: string
  evaluationInterval: string
  externalLabels: Record<string, string>
}

export interface PrometheusStaticConfig {
  targets: string[]
  labels: Record<string, string>
}

export interface PrometheusScrapeConfig {
  jobName: string
  metricsPath: string
  scheme: 'http' | 'https'
  scrapeInterval?: string
  scrapeTimeout?: string
  staticConfigs: PrometheusStaticConfig[]
}

export interface PrometheusCliFlags {
  storageTsdbRetentionTime: string
  storageTsdbRetentionSize?: string
  storageWalCompression: boolean
  webListenAddress: string
  webExternalUrl?: string
  webEnableLifecycle: boolean
  webEnableAdminApi: boolean
  queryTimeout: string
  queryMaxConcurrency: number
  logLevel: string
  logFormat: string
}

export interface PrometheusConfig {
  installDir: string
  dataDir: string
  global: PrometheusGlobalConfig
  scrapeConfigs: PrometheusScrapeConfig[]
  alerting?: { alertmanagers: Array<{ staticConfigs: PrometheusStaticConfig[] }> }
  ruleFiles?: string[]
  remoteWrite?: Array<{ url: string; queueConfig?: Record<string, any> }>
  remoteRead?: Array<{ url: string; readRecent: boolean }>
  cliFlags: PrometheusCliFlags
  rawYaml?: string
}

// ==================== Component Config (Non-Prometheus) ====================

export interface ComponentConfigBase {
  installDir: string
  port: number
  logLevel: 'debug' | 'info' | 'warn' | 'error'
}

export interface NodeExporterConfig extends ComponentConfigBase {
  disabledCollectors?: string
}

export interface BlackboxExporterConfig extends ComponentConfigBase {
  blackboxTimeout?: string
  blackboxProbeHttpMethod?: string
  blackboxProbeHttpValidCodes?: string
  blackboxProbeFollowRedirects?: boolean
  blackboxProbePreferredIp?: string
  blackboxProbeTlsInsecure?: boolean
  blackboxEnableIcmp?: boolean
  blackboxEnableTcp?: boolean
}

export interface ProcessExporterConfig extends ComponentConfigBase {
  processNames?: string
  processUseConfig?: boolean
  processConfigYaml?: string
  processChildren?: boolean
  processThreads?: boolean
  processRecheck?: boolean
  processGatherSmaps?: boolean
}

export interface CadvisorConfig extends ComponentConfigBase {
  dockerOnly?: boolean
  housekeepingInterval?: string
  cadvisorStorageDuration?: string
  cadvisorDisableMetrics?: string
  cadvisorEnableLoadReader?: boolean
  cadvisorStoreContainerLabels?: boolean
  cadvisorWhitelistedLabels?: string
  cadvisorMaxProcs?: number
}

export interface MysqlExporterConfig extends ComponentConfigBase {
  mysqlUser: string
  mysqlPassword: string
  mysqlHost?: string
  mysqlPort?: number
  mysqlCollectSlaveStatus?: boolean
  mysqlCollectInfoSchemaTables?: boolean
  mysqlCollectPerfSchemaEvents?: boolean
  mysqlCollectAutoIncrementColumns?: boolean
  mysqlCollectBinlogSize?: boolean
  mysqlCollectGlobalVariables?: boolean
  mysqlCollectGlobalStatus?: boolean
  mysqlLockWaitTimeout?: number
}

export interface RedisExporterConfig extends ComponentConfigBase {
  redisAddr: string
  redisPassword?: string
  redisIsCluster?: boolean
  redisIsSentinel?: boolean
  redisIncludeSystemMetrics?: boolean
  redisConnectionTimeout?: string
  redisNamespace?: string
  redisCheckKeys?: string
  redisSkipTlsVerification?: boolean
}

export interface NginxExporterConfig extends ComponentConfigBase {
  nginxScrapeUri: string
  nginxIsPlus?: boolean
  nginxTimeout?: string
  nginxRetries?: number
  nginxRetryInterval?: string
  nginxSslVerify?: boolean
}

export type ComponentConfigMap = {
  node_exporter?: NodeExporterConfig
  blackbox_exporter?: BlackboxExporterConfig
  process_exporter?: ProcessExporterConfig
  cadvisor?: CadvisorConfig
  mysql_exporter?: MysqlExporterConfig
  redis_exporter?: RedisExporterConfig
  nginx_exporter?: NginxExporterConfig
}
