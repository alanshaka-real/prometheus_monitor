import type { Dashboard, DashboardTemplate } from '@/types/prometheus'

export const mockDashboards: Dashboard[] = [
  {
    id: 'dash-1', name: '主机概览', description: '所有主机的CPU、内存、磁盘、网络概览',
    panels: [
      { id: 'p1', title: 'CPU 使用率', type: 'line', promql: '100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)', position: { x: 0, y: 0 }, size: { w: 6, h: 4 }, thresholds: [{ value: 80, color: '#faad14', label: '警告' }, { value: 95, color: '#f5222d', label: '严重' }], options: { unit: '%', decimals: 1, colorMode: 'thresholds', fillOpacity: 20, showLegend: true, stackMode: 'none' }, legendFormat: '{{instance}}' },
      { id: 'p2', title: '内存使用率', type: 'line', promql: '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100', position: { x: 6, y: 0 }, size: { w: 6, h: 4 }, thresholds: [{ value: 85, color: '#faad14', label: '警告' }], options: { unit: '%', decimals: 1, colorMode: 'thresholds', fillOpacity: 20, showLegend: true, stackMode: 'none' }, legendFormat: '{{instance}}' },
      { id: 'p3', title: '磁盘使用率', type: 'bar', promql: '(1 - node_filesystem_avail_bytes / node_filesystem_size_bytes) * 100', position: { x: 0, y: 4 }, size: { w: 6, h: 4 }, thresholds: [{ value: 90, color: '#f5222d', label: '严重' }], options: { unit: '%', decimals: 1, colorMode: 'thresholds', fillOpacity: 80, showLegend: false, stackMode: 'none' }, legendFormat: '{{instance}} - {{mountpoint}}' },
      { id: 'p4', title: '网络流量', type: 'line', promql: 'irate(node_network_receive_bytes_total{device="eth0"}[5m]) * 8', position: { x: 6, y: 4 }, size: { w: 6, h: 4 }, thresholds: [], options: { unit: 'bps', decimals: 0, colorMode: 'fixed', fillOpacity: 10, showLegend: true, stackMode: 'none' }, legendFormat: '{{instance}} - {{device}}' }
    ],
    timeRange: { from: 'now-1h', to: 'now', label: '最近1小时' }, refreshInterval: 30,
    tags: ['主机', '基础设施'], folderId: '', createdBy: 'admin',
    createdAt: '2024-01-15 10:00:00', updatedAt: '2024-06-20 14:30:00', favorite: true
  },
  {
    id: 'dash-2', name: '应用性能监控', description: 'HTTP请求率、延迟、错误率监控',
    panels: [
      { id: 'p5', title: 'HTTP QPS', type: 'line', promql: 'rate(http_requests_total[5m])', position: { x: 0, y: 0 }, size: { w: 12, h: 4 }, thresholds: [], options: { unit: 'req/s', decimals: 1, colorMode: 'fixed', fillOpacity: 15, showLegend: true, stackMode: 'normal' }, legendFormat: '{{handler}} {{method}} {{code}}' },
      { id: 'p6', title: 'P99 延迟', type: 'line', promql: 'histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))', position: { x: 0, y: 4 }, size: { w: 6, h: 4 }, thresholds: [{ value: 1, color: '#faad14', label: '警告' }], options: { unit: 's', decimals: 3, colorMode: 'thresholds', fillOpacity: 10, showLegend: true, stackMode: 'none' }, legendFormat: '{{handler}}' },
      { id: 'p7', title: '错误率', type: 'stat', promql: 'rate(http_requests_total{code=~"5.."}[5m]) / rate(http_requests_total[5m]) * 100', position: { x: 6, y: 4 }, size: { w: 6, h: 4 }, thresholds: [{ value: 1, color: '#faad14', label: '警告' }, { value: 5, color: '#f5222d', label: '严重' }], options: { unit: '%', decimals: 2, colorMode: 'thresholds', fillOpacity: 0, showLegend: false, stackMode: 'none' }, legendFormat: '' }
    ],
    timeRange: { from: 'now-1h', to: 'now', label: '最近1小时' }, refreshInterval: 15,
    tags: ['应用', 'HTTP'], folderId: '', createdBy: 'admin',
    createdAt: '2024-02-01 14:00:00', updatedAt: '2024-06-20 10:00:00', favorite: true
  },
  {
    id: 'dash-3', name: 'K8s 集群监控', description: 'Kubernetes集群容器资源监控',
    panels: [
      { id: 'p8', title: '容器CPU使用率', type: 'line', promql: 'rate(container_cpu_usage_seconds_total[5m]) * 100', position: { x: 0, y: 0 }, size: { w: 6, h: 4 }, thresholds: [], options: { unit: '%', decimals: 1, colorMode: 'fixed', fillOpacity: 20, showLegend: true, stackMode: 'none' }, legendFormat: '{{pod}}' },
      { id: 'p9', title: '容器内存使用', type: 'line', promql: 'container_memory_usage_bytes', position: { x: 6, y: 0 }, size: { w: 6, h: 4 }, thresholds: [], options: { unit: 'bytes', decimals: 0, colorMode: 'fixed', fillOpacity: 20, showLegend: true, stackMode: 'none' }, legendFormat: '{{pod}}' }
    ],
    timeRange: { from: 'now-1h', to: 'now', label: '最近1小时' }, refreshInterval: 15,
    tags: ['K8s', '容器'], folderId: '', createdBy: 'admin',
    createdAt: '2024-01-20 10:00:00', updatedAt: '2024-06-22 08:00:00', favorite: false
  },
  {
    id: 'dash-4', name: 'MySQL 监控', description: 'MySQL数据库性能监控',
    panels: [
      { id: 'p10', title: '连接数', type: 'gauge', promql: 'mysql_global_status_threads_connected', position: { x: 0, y: 0 }, size: { w: 4, h: 4 }, thresholds: [{ value: 100, color: '#52c41a', label: '正常' }, { value: 200, color: '#faad14', label: '警告' }, { value: 300, color: '#f5222d', label: '严重' }], options: { unit: '', decimals: 0, colorMode: 'thresholds', fillOpacity: 0, showLegend: false, stackMode: 'none' }, legendFormat: '' },
      { id: 'p11', title: 'QPS', type: 'line', promql: 'rate(mysql_global_status_queries[5m])', position: { x: 4, y: 0 }, size: { w: 8, h: 4 }, thresholds: [], options: { unit: 'ops', decimals: 1, colorMode: 'fixed', fillOpacity: 15, showLegend: true, stackMode: 'none' }, legendFormat: '{{instance}}' }
    ],
    timeRange: { from: 'now-1h', to: 'now', label: '最近1小时' }, refreshInterval: 30,
    tags: ['MySQL', '中间件'], folderId: '', createdBy: 'admin',
    createdAt: '2024-03-01 08:00:00', updatedAt: '2024-06-15 16:00:00', favorite: false
  }
]

export const mockTemplates: DashboardTemplate[] = [
  { id: 'tmpl-1', name: 'Node Exporter Full', category: '主机监控', description: '全面的主机监控仪表盘，包含CPU、内存、磁盘、网络等', panels: [], thumbnail: '', tags: ['node', 'linux'], version: '1.0.0' },
  { id: 'tmpl-2', name: 'Container Monitoring', category: '容器监控', description: 'Docker/K8s容器资源监控', panels: [], thumbnail: '', tags: ['container', 'docker', 'k8s'], version: '1.0.0' },
  { id: 'tmpl-3', name: 'Kubernetes Cluster', category: '容器监控', description: 'Kubernetes集群全局监控', panels: [], thumbnail: '', tags: ['kubernetes', 'cluster'], version: '1.0.0' },
  { id: 'tmpl-4', name: 'Redis Dashboard', category: '中间件监控', description: 'Redis性能和内存监控', panels: [], thumbnail: '', tags: ['redis', 'cache'], version: '1.0.0' },
  { id: 'tmpl-5', name: 'MySQL Overview', category: '中间件监控', description: 'MySQL数据库监控概览', panels: [], thumbnail: '', tags: ['mysql', 'database'], version: '1.0.0' },
  { id: 'tmpl-6', name: 'Nginx Monitoring', category: '中间件监控', description: 'Nginx负载均衡监控', panels: [], thumbnail: '', tags: ['nginx', 'lb'], version: '1.0.0' }
]
