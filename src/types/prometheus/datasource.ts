export interface PrometheusInstance {
  id: string
  name: string
  url: string
  status: 'online' | 'offline' | 'unknown'
  group: string
  labels: Record<string, string>
  scrapeInterval: string
  retentionTime: string
  version: string
  machineId?: string
  configJson?: any
  lifecycleEnabled?: boolean
  createdAt: string
  updatedAt: string
}

export interface ConfigPushResult {
  success: boolean
  message: string
  reloaded: boolean
  reloadMessage?: string
}

export interface ExporterConfig {
  id: string
  type: 'node' | 'blackbox' | 'process' | 'cadvisor' | 'mysqld' | 'redis' | 'nginx' | 'custom'
  name: string
  host: string
  port: number
  interval: string
  metricsPath: string
  status: 'running' | 'stopped' | 'error'
  instanceId: string
  labels: Record<string, string>
  machineId?: string
  serviceName?: string
  installDir?: string
  binaryPath?: string
  cliFlags?: string
  pid?: number
  lastStatusCheck?: string
  createdAt: string
}

export interface BatchCreateResult {
  total: number
  created: number
  skipped: number
  skippedTargets: string[]
}

export interface DetectedService {
  machineId: string
  machineName: string
  machineIp: string
  serviceType: string
  exporterType: ExporterConfig['type']
  port: number
  detected: boolean
  alreadyRegistered: boolean
  existingExporterId?: string
  latencyMs?: number
  message?: string
}

export interface ServiceDetectResult {
  totalProbes: number
  detectedCount: number
  alreadyRegisteredCount: number
  services: DetectedService[]
}

export interface MetricMeta {
  id: string
  name: string
  type: 'counter' | 'gauge' | 'histogram' | 'summary'
  help: string
  labels: string[]
  exporter: string
  unit: string
  favorite: boolean
}

export interface ExporterStatusResult {
  exporterId: string
  status: string
  pid?: number
  portListening?: boolean
  checkedAt?: string
  message?: string
}

export interface ExporterConfigDetail {
  serviceFileContent: string
  cliFlags: string
  binaryVersion: string
  runningStatus: string
  serviceExists: boolean
}

export interface ExporterLogResult {
  logContent: string
  lineCount: number
}

export interface ExporterOperationRecord {
  id: string
  exporterId: string
  operation: string
  operator?: string
  success: number
  message?: string
  detail?: string
  createdAt: string
}
