// Helper to generate realistic time series data
function generateTimeSeries(points: number, baseValue: number, variance: number, trend: number = 0): [number, string][] {
  const now = Math.floor(Date.now() / 1000)
  const step = 60 // 1 minute intervals
  const result: [number, string][] = []
  let value = baseValue
  for (let i = points - 1; i >= 0; i--) {
    const noise = (Math.random() - 0.5) * 2 * variance
    value = Math.max(0, baseValue + trend * (points - i) + noise)
    result.push([now - i * step, value.toFixed(4)])
  }
  return result
}

function generateVector(metrics: { labels: Record<string, string>; value: number }[]) {
  return {
    status: 'success' as const,
    data: {
      resultType: 'vector' as const,
      result: metrics.map(m => ({
        metric: m.labels,
        value: [Math.floor(Date.now() / 1000), m.value.toFixed(4)] as [number, string]
      }))
    }
  }
}

function generateMatrix(metrics: { labels: Record<string, string>; base: number; variance: number }[], points: number = 60) {
  return {
    status: 'success' as const,
    data: {
      resultType: 'matrix' as const,
      result: metrics.map(m => ({
        metric: m.labels,
        values: generateTimeSeries(points, m.base, m.variance)
      }))
    }
  }
}

export const mockCpuUsage = () => generateMatrix([
  { labels: { instance: '10.0.1.10:9100', job: 'node' }, base: 35, variance: 15 },
  { labels: { instance: '10.0.1.11:9100', job: 'node' }, base: 42, variance: 12 },
  { labels: { instance: '10.0.2.10:9100', job: 'node' }, base: 58, variance: 10 },
  { labels: { instance: '10.0.3.10:9100', job: 'node' }, base: 25, variance: 8 }
])

export const mockMemoryUsage = () => generateMatrix([
  { labels: { instance: '10.0.1.10:9100', job: 'node' }, base: 68, variance: 5 },
  { labels: { instance: '10.0.1.11:9100', job: 'node' }, base: 72, variance: 3 },
  { labels: { instance: '10.0.2.10:9100', job: 'node' }, base: 85, variance: 4 },
  { labels: { instance: '10.0.3.10:9100', job: 'node' }, base: 45, variance: 8 }
])

export const mockDiskUsage = () => generateVector([
  { labels: { instance: '10.0.1.10:9100', mountpoint: '/', device: '/dev/sda1' }, value: 62.5 },
  { labels: { instance: '10.0.1.11:9100', mountpoint: '/', device: '/dev/sda1' }, value: 45.2 },
  { labels: { instance: '10.0.2.10:9100', mountpoint: '/', device: '/dev/sda1' }, value: 78.8 },
  { labels: { instance: '10.0.2.10:9100', mountpoint: '/data', device: '/dev/sdb1' }, value: 55.3 },
  { labels: { instance: '10.0.3.10:9100', mountpoint: '/', device: '/dev/sda1' }, value: 33.1 }
])

export const mockNetworkTraffic = () => generateMatrix([
  { labels: { instance: '10.0.1.10:9100', device: 'eth0', direction: 'receive' }, base: 50000000, variance: 20000000 },
  { labels: { instance: '10.0.1.10:9100', device: 'eth0', direction: 'transmit' }, base: 30000000, variance: 15000000 },
  { labels: { instance: '10.0.1.11:9100', device: 'eth0', direction: 'receive' }, base: 45000000, variance: 18000000 },
  { labels: { instance: '10.0.1.11:9100', device: 'eth0', direction: 'transmit' }, base: 25000000, variance: 12000000 }
])

export const mockHttpRequestRate = () => generateMatrix([
  { labels: { handler: '/api/users', method: 'GET', code: '200' }, base: 120, variance: 30 },
  { labels: { handler: '/api/orders', method: 'GET', code: '200' }, base: 85, variance: 25 },
  { labels: { handler: '/api/products', method: 'GET', code: '200' }, base: 200, variance: 50 },
  { labels: { handler: '/api/auth/login', method: 'POST', code: '200' }, base: 15, variance: 5 },
  { labels: { handler: '/api/orders', method: 'POST', code: '500' }, base: 2, variance: 2 }
])

export const mockHttpLatencyP99 = () => generateMatrix([
  { labels: { handler: '/api/users', method: 'GET' }, base: 0.045, variance: 0.02 },
  { labels: { handler: '/api/orders', method: 'GET' }, base: 0.12, variance: 0.05 },
  { labels: { handler: '/api/products', method: 'GET' }, base: 0.035, variance: 0.01 },
  { labels: { handler: '/api/auth/login', method: 'POST' }, base: 0.08, variance: 0.03 }
])

export const mockUpTargets = () => generateVector([
  { labels: { instance: '10.0.1.10:9100', job: 'node' }, value: 1 },
  { labels: { instance: '10.0.1.11:9100', job: 'node' }, value: 1 },
  { labels: { instance: '10.0.2.10:9100', job: 'node' }, value: 1 },
  { labels: { instance: '10.0.3.10:9100', job: 'node' }, value: 1 },
  { labels: { instance: '10.0.2.10:9104', job: 'mysql' }, value: 1 },
  { labels: { instance: '10.0.3.10:9121', job: 'redis' }, value: 1 },
  { labels: { instance: '10.0.0.10:9113', job: 'nginx' }, value: 1 },
  { labels: { instance: '10.0.1.100:9115', job: 'blackbox' }, value: 1 },
  { labels: { instance: '10.0.5.10:8080', job: 'cadvisor' }, value: 1 },
  { labels: { instance: '10.0.5.11:8080', job: 'cadvisor' }, value: 0 }
])

export const promqlTemplates = [
  // Node Exporter - CPU指标
  { id: 'tpl-1', name: 'CPU 使用率', category: 'Node Exporter', subCategory: 'CPU指标', exporterType: 'node', query: '100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle",instance=~"{{instance}}"}[5m])) * 100)', description: '各实例CPU使用百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },
  { id: 'tpl-101', name: 'CPU User模式占比', category: 'Node Exporter', subCategory: 'CPU指标', exporterType: 'node', query: 'avg by(instance)(irate(node_cpu_seconds_total{mode="user",instance=~"{{instance}}"}[5m])) * 100', description: '各实例CPU在user模式下的时间占比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 2 },
  { id: 'tpl-102', name: 'CPU System模式占比', category: 'Node Exporter', subCategory: 'CPU指标', exporterType: 'node', query: 'avg by(instance)(irate(node_cpu_seconds_total{mode="system",instance=~"{{instance}}"}[5m])) * 100', description: '各实例CPU在system模式下的时间占比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 3 },
  { id: 'tpl-105', name: '系统负载(1分钟)', category: 'Node Exporter', subCategory: 'CPU指标', exporterType: 'node', query: 'node_load1{instance=~"{{instance}}"}', description: '1分钟平均系统负载', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 6 },

  // Node Exporter - 内存指标
  { id: 'tpl-2', name: '内存使用率', category: 'Node Exporter', subCategory: '内存指标', exporterType: 'node', query: '(1 - node_memory_MemAvailable_bytes{instance=~"{{instance}}"} / node_memory_MemTotal_bytes{instance=~"{{instance}}"}) * 100', description: '各实例内存使用百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },
  { id: 'tpl-111', name: '可用内存', category: 'Node Exporter', subCategory: '内存指标', exporterType: 'node', query: 'node_memory_MemAvailable_bytes{instance=~"{{instance}}"}', description: '各实例当前可用内存大小', variables: ['instance'], unit: 'bytes', unitFormat: 'bytes_iec', sortOrder: 2 },
  { id: 'tpl-112', name: '已用内存', category: 'Node Exporter', subCategory: '内存指标', exporterType: 'node', query: 'node_memory_MemTotal_bytes{instance=~"{{instance}}"} - node_memory_MemAvailable_bytes{instance=~"{{instance}}"}', description: '各实例已使用内存大小', variables: ['instance'], unit: 'bytes', unitFormat: 'bytes_iec', sortOrder: 3 },

  // Node Exporter - 磁盘指标
  { id: 'tpl-3', name: '磁盘使用率', category: 'Node Exporter', subCategory: '磁盘指标', exporterType: 'node', query: '(1 - node_filesystem_avail_bytes{fstype!~"tmpfs|overlay",instance=~"{{instance}}"} / node_filesystem_size_bytes{instance=~"{{instance}}"}) * 100', description: '各实例磁盘使用百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },
  { id: 'tpl-122', name: '磁盘读取速率', category: 'Node Exporter', subCategory: '磁盘指标', exporterType: 'node', query: 'irate(node_disk_read_bytes_total{instance=~"{{instance}}"}[5m])', description: '磁盘每秒读取字节数', variables: ['instance'], unit: 'bytes', unitFormat: 'bytes_iec', sortOrder: 3 },

  // Node Exporter - 网络指标
  { id: 'tpl-4', name: '网络接收流量', category: 'Node Exporter', subCategory: '网络指标', exporterType: 'node', query: 'irate(node_network_receive_bytes_total{device!~"lo|veth.*",instance=~"{{instance}}"}[5m]) * 8', description: '网络接收比特率', variables: ['instance'], unit: 'bps', unitFormat: 'bps', sortOrder: 1 },
  { id: 'tpl-5', name: '网络发送流量', category: 'Node Exporter', subCategory: '网络指标', exporterType: 'node', query: 'irate(node_network_transmit_bytes_total{device!~"lo|veth.*",instance=~"{{instance}}"}[5m]) * 8', description: '网络发送比特率', variables: ['instance'], unit: 'bps', unitFormat: 'bps', sortOrder: 2 },

  // Blackbox Exporter
  { id: 'tpl-10', name: '探针成功率', category: 'Blackbox Exporter', subCategory: '可用性', exporterType: 'blackbox', query: 'probe_success{instance=~"{{instance}}"}', description: '探针是否成功', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 1 },
  { id: 'tpl-201', name: '探测总耗时', category: 'Blackbox Exporter', subCategory: '可用性', exporterType: 'blackbox', query: 'probe_duration_seconds{instance=~"{{instance}}"}', description: '探测目标的总耗时', variables: ['instance'], unit: 'seconds', unitFormat: 'duration', sortOrder: 2 },
  { id: 'tpl-211', name: 'HTTP状态码', category: 'Blackbox Exporter', subCategory: 'HTTP探测', exporterType: 'blackbox', query: 'probe_http_status_code{instance=~"{{instance}}"}', description: 'HTTP探测返回的状态码', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 1 },

  // cAdvisor
  { id: 'tpl-8', name: '容器CPU使用率', category: 'cAdvisor', subCategory: 'CPU指标', exporterType: 'cadvisor', query: 'sum(rate(container_cpu_usage_seconds_total{name!="",instance=~"{{instance}}"}[5m])) by (name) * 100', description: '容器CPU使用百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },
  { id: 'tpl-9', name: '容器内存使用率', category: 'cAdvisor', subCategory: '内存指标', exporterType: 'cadvisor', query: 'container_memory_usage_bytes{name!="",instance=~"{{instance}}"} / container_spec_memory_limit_bytes{name!=""} * 100', description: '容器内存使用百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },
  { id: 'tpl-412', name: '容器内存使用量', category: 'cAdvisor', subCategory: '内存指标', exporterType: 'cadvisor', query: 'container_memory_usage_bytes{name!="",instance=~"{{instance}}"}', description: '容器总内存使用量', variables: ['instance'], unit: 'bytes', unitFormat: 'bytes_iec', sortOrder: 3 },

  // MySQL Exporter
  { id: 'tpl-11', name: 'MySQL 连接数', category: 'MySQL Exporter', subCategory: '连接', exporterType: 'mysqld', query: 'mysql_global_status_threads_connected{instance=~"{{instance}}"}', description: 'MySQL当前连接数', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 1 },
  { id: 'tpl-511', name: 'MySQL QPS', category: 'MySQL Exporter', subCategory: '查询性能', exporterType: 'mysqld', query: 'irate(mysql_global_status_queries{instance=~"{{instance}}"}[5m])', description: 'MySQL每秒查询次数', variables: ['instance'], unit: 'ops', unitFormat: 'ops', sortOrder: 1 },
  { id: 'tpl-521', name: 'InnoDB缓冲池命中率', category: 'MySQL Exporter', subCategory: 'InnoDB', exporterType: 'mysqld', query: '(1 - irate(mysql_global_status_innodb_buffer_pool_reads{instance=~"{{instance}}"}[5m]) / irate(mysql_global_status_innodb_buffer_pool_read_requests{instance=~"{{instance}}"}[5m])) * 100', description: 'InnoDB缓冲池命中率', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 1 },

  // Redis Exporter
  { id: 'tpl-12', name: 'Redis 内存使用', category: 'Redis Exporter', subCategory: '内存', exporterType: 'redis', query: 'redis_memory_used_bytes{instance=~"{{instance}}"}', description: 'Redis内存使用字节数', variables: ['instance'], unit: 'bytes', unitFormat: 'bytes_iec', sortOrder: 1 },
  { id: 'tpl-621', name: 'Redis每秒操作数', category: 'Redis Exporter', subCategory: '性能', exporterType: 'redis', query: 'irate(redis_commands_processed_total{instance=~"{{instance}}"}[5m])', description: 'Redis每秒处理的命令数', variables: ['instance'], unit: 'ops', unitFormat: 'ops', sortOrder: 1 },
  { id: 'tpl-623', name: '缓存命中率', category: 'Redis Exporter', subCategory: '性能', exporterType: 'redis', query: 'irate(redis_keyspace_hits_total{instance=~"{{instance}}"}[5m]) / (irate(redis_keyspace_hits_total{instance=~"{{instance}}"}[5m]) + irate(redis_keyspace_misses_total{instance=~"{{instance}}"}[5m])) * 100', description: 'Redis缓存命中率', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 3 },

  // Nginx Exporter
  { id: 'tpl-701', name: '活跃连接数', category: 'Nginx Exporter', subCategory: '连接', exporterType: 'nginx', query: 'nginx_connections_active{instance=~"{{instance}}"}', description: 'Nginx当前活跃连接数', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 1 },
  { id: 'tpl-711', name: 'Nginx请求速率', category: 'Nginx Exporter', subCategory: '请求', exporterType: 'nginx', query: 'irate(nginx_http_requests_total{instance=~"{{instance}}"}[5m])', description: 'Nginx每秒HTTP请求数', variables: ['instance'], unit: 'ops', unitFormat: 'ops', sortOrder: 1 },

  // 应用监控
  { id: 'tpl-6', name: 'HTTP 请求率', category: '应用监控', subCategory: 'HTTP', exporterType: 'custom', query: 'sum(rate(http_requests_total{instance=~"{{instance}}"}[5m]))', description: 'HTTP请求速率(QPS)', variables: ['instance'], unit: 'ops', unitFormat: 'ops', sortOrder: 1 },
  { id: 'tpl-7', name: '接口延迟 P99', category: '应用监控', subCategory: 'HTTP', exporterType: 'custom', query: 'histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket{instance=~"{{instance}}"}[5m])) by (le))', description: 'HTTP请求99分位延迟', variables: ['instance'], unit: 'seconds', unitFormat: 'duration', sortOrder: 2 },
  { id: 'tpl-805', name: '错误率(5xx)', category: '应用监控', subCategory: 'HTTP', exporterType: 'custom', query: 'sum(rate(http_requests_total{code=~"5..",instance=~"{{instance}}"}[5m])) / sum(rate(http_requests_total{instance=~"{{instance}}"}[5m])) * 100', description: 'HTTP 5xx错误率百分比', variables: ['instance'], unit: 'percent', unitFormat: 'percent', sortOrder: 5 },
  { id: 'tpl-811', name: '服务存活状态', category: '应用监控', subCategory: '可用性', exporterType: 'custom', query: 'up{instance=~"{{instance}}"}', description: '目标存活状态', variables: ['instance'], unit: 'count', unitFormat: 'number', sortOrder: 1 }
]

// Mock template tree for TemplateBrowser
export const mockTemplateTree = [
  {
    category: 'Node Exporter',
    exporterType: 'node',
    subCategories: [
      {
        subCategory: 'CPU指标',
        templates: promqlTemplates.filter(t => t.category === 'Node Exporter' && t.subCategory === 'CPU指标')
      },
      {
        subCategory: '内存指标',
        templates: promqlTemplates.filter(t => t.category === 'Node Exporter' && t.subCategory === '内存指标')
      },
      {
        subCategory: '磁盘指标',
        templates: promqlTemplates.filter(t => t.category === 'Node Exporter' && t.subCategory === '磁盘指标')
      },
      {
        subCategory: '网络指标',
        templates: promqlTemplates.filter(t => t.category === 'Node Exporter' && t.subCategory === '网络指标')
      }
    ]
  },
  {
    category: 'Blackbox Exporter',
    exporterType: 'blackbox',
    subCategories: [
      {
        subCategory: '可用性',
        templates: promqlTemplates.filter(t => t.category === 'Blackbox Exporter' && t.subCategory === '可用性')
      },
      {
        subCategory: 'HTTP探测',
        templates: promqlTemplates.filter(t => t.category === 'Blackbox Exporter' && t.subCategory === 'HTTP探测')
      }
    ]
  },
  {
    category: 'cAdvisor',
    exporterType: 'cadvisor',
    subCategories: [
      {
        subCategory: 'CPU指标',
        templates: promqlTemplates.filter(t => t.category === 'cAdvisor' && t.subCategory === 'CPU指标')
      },
      {
        subCategory: '内存指标',
        templates: promqlTemplates.filter(t => t.category === 'cAdvisor' && t.subCategory === '内存指标')
      }
    ]
  },
  {
    category: 'MySQL Exporter',
    exporterType: 'mysqld',
    subCategories: [
      {
        subCategory: '连接',
        templates: promqlTemplates.filter(t => t.category === 'MySQL Exporter' && t.subCategory === '连接')
      },
      {
        subCategory: '查询性能',
        templates: promqlTemplates.filter(t => t.category === 'MySQL Exporter' && t.subCategory === '查询性能')
      },
      {
        subCategory: 'InnoDB',
        templates: promqlTemplates.filter(t => t.category === 'MySQL Exporter' && t.subCategory === 'InnoDB')
      }
    ]
  },
  {
    category: 'Redis Exporter',
    exporterType: 'redis',
    subCategories: [
      {
        subCategory: '内存',
        templates: promqlTemplates.filter(t => t.category === 'Redis Exporter' && t.subCategory === '内存')
      },
      {
        subCategory: '性能',
        templates: promqlTemplates.filter(t => t.category === 'Redis Exporter' && t.subCategory === '性能')
      }
    ]
  },
  {
    category: 'Nginx Exporter',
    exporterType: 'nginx',
    subCategories: [
      {
        subCategory: '连接',
        templates: promqlTemplates.filter(t => t.category === 'Nginx Exporter' && t.subCategory === '连接')
      },
      {
        subCategory: '请求',
        templates: promqlTemplates.filter(t => t.category === 'Nginx Exporter' && t.subCategory === '请求')
      }
    ]
  },
  {
    category: '应用监控',
    exporterType: 'custom',
    subCategories: [
      {
        subCategory: 'HTTP',
        templates: promqlTemplates.filter(t => t.category === '应用监控' && t.subCategory === 'HTTP')
      },
      {
        subCategory: '可用性',
        templates: promqlTemplates.filter(t => t.category === '应用监控' && t.subCategory === '可用性')
      }
    ]
  }
]

// Mock exporter instances
export const mockExporterInstances = {
  node: [
    { id: 'exp-1', name: 'Node Exporter - Web Server 01', address: '10.0.1.10:9100', status: 'running', labels: { role: 'web' } },
    { id: 'exp-2', name: 'Node Exporter - Web Server 02', address: '10.0.1.11:9100', status: 'running', labels: { role: 'web' } },
    { id: 'exp-3', name: 'Node Exporter - DB Server 01', address: '10.0.2.10:9100', status: 'running', labels: { role: 'database' } }
  ],
  mysqld: [
    { id: 'exp-4', name: 'MySQL Exporter - Master', address: '10.0.2.10:9104', status: 'running', labels: { role: 'mysql-master' } }
  ],
  redis: [
    { id: 'exp-5', name: 'Redis Exporter - Cache', address: '10.0.3.10:9121', status: 'running', labels: { role: 'cache' } }
  ],
  nginx: [
    { id: 'exp-6', name: 'Nginx Exporter - LB', address: '10.0.0.10:9113', status: 'running', labels: { role: 'lb' } }
  ],
  blackbox: [
    { id: 'exp-7', name: 'Blackbox Exporter', address: '10.0.1.100:9115', status: 'running', labels: { role: 'probe' } }
  ],
  cadvisor: [
    { id: 'exp-8', name: 'cAdvisor - K8s Node 01', address: '10.0.5.10:8080', status: 'running', labels: { role: 'k8s-node' } },
    { id: 'exp-9', name: 'cAdvisor - K8s Node 02', address: '10.0.5.11:8080', status: 'stopped', labels: { role: 'k8s-node' } }
  ],
  process: [
    { id: 'exp-10', name: 'Process Exporter - App Server', address: '10.0.1.10:9256', status: 'error', labels: { role: 'app' } }
  ]
}
