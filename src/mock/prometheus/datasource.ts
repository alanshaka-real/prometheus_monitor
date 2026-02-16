import type { PrometheusInstance, ExporterConfig, MetricMeta } from '@/types/prometheus'

export const mockInstances: PrometheusInstance[] = [
  {
    id: 'prom-1',
    name: 'Production Prometheus',
    url: 'http://prometheus-prod.example.com:9090',
    status: 'online',
    group: '生产环境',
    labels: { env: 'production', dc: 'dc-beijing' },
    scrapeInterval: '15s',
    retentionTime: '30d',
    version: '2.47.0',
    createdAt: '2024-01-15 10:00:00',
    updatedAt: '2024-06-20 14:30:00'
  },
  {
    id: 'prom-2',
    name: 'Staging Prometheus',
    url: 'http://prometheus-staging.example.com:9090',
    status: 'online',
    group: '预发环境',
    labels: { env: 'staging', dc: 'dc-beijing' },
    scrapeInterval: '30s',
    retentionTime: '15d',
    version: '2.47.0',
    createdAt: '2024-02-10 09:00:00',
    updatedAt: '2024-06-18 11:00:00'
  },
  {
    id: 'prom-3',
    name: 'Development Prometheus',
    url: 'http://prometheus-dev.example.com:9090',
    status: 'online',
    group: '开发环境',
    labels: { env: 'development', dc: 'dc-shanghai' },
    scrapeInterval: '30s',
    retentionTime: '7d',
    version: '2.45.0',
    createdAt: '2024-03-01 08:00:00',
    updatedAt: '2024-06-15 16:00:00'
  },
  {
    id: 'prom-4',
    name: 'Edge Prometheus',
    url: 'http://prometheus-edge.example.com:9090',
    status: 'offline',
    group: '边缘节点',
    labels: { env: 'edge', dc: 'dc-guangzhou' },
    scrapeInterval: '60s',
    retentionTime: '3d',
    version: '2.44.0',
    createdAt: '2024-04-05 12:00:00',
    updatedAt: '2024-06-10 09:00:00'
  },
  {
    id: 'prom-5',
    name: 'K8s Cluster Prometheus',
    url: 'http://prometheus-k8s.example.com:9090',
    status: 'online',
    group: '生产环境',
    labels: { env: 'production', dc: 'dc-beijing', cluster: 'k8s-main' },
    scrapeInterval: '15s',
    retentionTime: '30d',
    version: '2.47.0',
    createdAt: '2024-01-20 10:00:00',
    updatedAt: '2024-06-22 08:00:00'
  }
]

export const mockExporters: ExporterConfig[] = [
  {
    id: 'exp-1', type: 'node', name: 'Node Exporter - Web Server 01',
    host: '10.0.1.10', port: 9100, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'web' }, createdAt: '2024-01-15 10:00:00'
  },
  {
    id: 'exp-2', type: 'node', name: 'Node Exporter - Web Server 02',
    host: '10.0.1.11', port: 9100, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'web' }, createdAt: '2024-01-15 10:00:00'
  },
  {
    id: 'exp-3', type: 'node', name: 'Node Exporter - DB Server 01',
    host: '10.0.2.10', port: 9100, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'database' }, createdAt: '2024-01-16 09:00:00'
  },
  {
    id: 'exp-4', type: 'mysqld', name: 'MySQL Exporter - Master',
    host: '10.0.2.10', port: 9104, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'mysql-master' }, createdAt: '2024-01-16 09:30:00'
  },
  {
    id: 'exp-5', type: 'redis', name: 'Redis Exporter - Cache',
    host: '10.0.3.10', port: 9121, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'cache' }, createdAt: '2024-01-17 10:00:00'
  },
  {
    id: 'exp-6', type: 'nginx', name: 'Nginx Exporter - LB',
    host: '10.0.0.10', port: 9113, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-1', labels: { role: 'lb' }, createdAt: '2024-01-17 11:00:00'
  },
  {
    id: 'exp-7', type: 'blackbox', name: 'Blackbox Exporter',
    host: '10.0.1.100', port: 9115, interval: '30s', metricsPath: '/probe',
    status: 'running', instanceId: 'prom-1', labels: { role: 'probe' }, createdAt: '2024-01-18 08:00:00'
  },
  {
    id: 'exp-8', type: 'cadvisor', name: 'cAdvisor - K8s Node 01',
    host: '10.0.5.10', port: 8080, interval: '15s', metricsPath: '/metrics',
    status: 'running', instanceId: 'prom-5', labels: { role: 'k8s-node' }, createdAt: '2024-01-20 10:00:00'
  },
  {
    id: 'exp-9', type: 'cadvisor', name: 'cAdvisor - K8s Node 02',
    host: '10.0.5.11', port: 8080, interval: '15s', metricsPath: '/metrics',
    status: 'stopped', instanceId: 'prom-5', labels: { role: 'k8s-node' }, createdAt: '2024-01-20 10:00:00'
  },
  {
    id: 'exp-10', type: 'process', name: 'Process Exporter - App Server',
    host: '10.0.1.10', port: 9256, interval: '15s', metricsPath: '/metrics',
    status: 'error', instanceId: 'prom-1', labels: { role: 'app' }, createdAt: '2024-02-01 14:00:00'
  }
]

export const mockMetricsMeta: MetricMeta[] = [
  { name: 'node_cpu_seconds_total', type: 'counter', help: 'Seconds the CPUs spent in each mode', labels: ['cpu', 'mode', 'instance'], exporter: 'node', unit: 'seconds', favorite: true },
  { name: 'node_memory_MemTotal_bytes', type: 'gauge', help: 'Memory information field MemTotal_bytes', labels: ['instance'], exporter: 'node', unit: 'bytes', favorite: true },
  { name: 'node_memory_MemAvailable_bytes', type: 'gauge', help: 'Memory information field MemAvailable_bytes', labels: ['instance'], exporter: 'node', unit: 'bytes', favorite: true },
  { name: 'node_filesystem_size_bytes', type: 'gauge', help: 'Filesystem size in bytes', labels: ['device', 'fstype', 'mountpoint', 'instance'], exporter: 'node', unit: 'bytes', favorite: false },
  { name: 'node_filesystem_avail_bytes', type: 'gauge', help: 'Filesystem space available in bytes', labels: ['device', 'fstype', 'mountpoint', 'instance'], exporter: 'node', unit: 'bytes', favorite: false },
  { name: 'node_network_receive_bytes_total', type: 'counter', help: 'Network device statistic receive_bytes', labels: ['device', 'instance'], exporter: 'node', unit: 'bytes', favorite: false },
  { name: 'node_network_transmit_bytes_total', type: 'counter', help: 'Network device statistic transmit_bytes', labels: ['device', 'instance'], exporter: 'node', unit: 'bytes', favorite: false },
  { name: 'node_load1', type: 'gauge', help: '1m load average', labels: ['instance'], exporter: 'node', unit: '', favorite: false },
  { name: 'node_load5', type: 'gauge', help: '5m load average', labels: ['instance'], exporter: 'node', unit: '', favorite: false },
  { name: 'node_load15', type: 'gauge', help: '15m load average', labels: ['instance'], exporter: 'node', unit: '', favorite: false },
  { name: 'up', type: 'gauge', help: 'Target up', labels: ['instance', 'job'], exporter: 'prometheus', unit: '', favorite: true },
  { name: 'http_requests_total', type: 'counter', help: 'Total number of HTTP requests', labels: ['method', 'handler', 'code', 'instance'], exporter: 'custom', unit: '', favorite: true },
  { name: 'http_request_duration_seconds', type: 'histogram', help: 'HTTP request latency in seconds', labels: ['method', 'handler', 'le', 'instance'], exporter: 'custom', unit: 'seconds', favorite: true },
  { name: 'container_cpu_usage_seconds_total', type: 'counter', help: 'Cumulative cpu time consumed', labels: ['container', 'pod', 'namespace', 'instance'], exporter: 'cadvisor', unit: 'seconds', favorite: false },
  { name: 'container_memory_usage_bytes', type: 'gauge', help: 'Current memory usage in bytes', labels: ['container', 'pod', 'namespace', 'instance'], exporter: 'cadvisor', unit: 'bytes', favorite: false },
  { name: 'container_spec_memory_limit_bytes', type: 'gauge', help: 'Memory limit for the container', labels: ['container', 'pod', 'namespace', 'instance'], exporter: 'cadvisor', unit: 'bytes', favorite: false },
  { name: 'mysql_global_status_threads_connected', type: 'gauge', help: 'Current number of open connections', labels: ['instance'], exporter: 'mysqld', unit: '', favorite: false },
  { name: 'mysql_global_status_queries', type: 'counter', help: 'Total number of queries executed', labels: ['instance'], exporter: 'mysqld', unit: '', favorite: false },
  { name: 'redis_connected_clients', type: 'gauge', help: 'Number of client connections', labels: ['instance'], exporter: 'redis', unit: '', favorite: false },
  { name: 'redis_memory_used_bytes', type: 'gauge', help: 'Total number of bytes allocated by Redis', labels: ['instance'], exporter: 'redis', unit: 'bytes', favorite: false },
  { name: 'nginx_http_requests_total', type: 'counter', help: 'Total number of HTTP requests', labels: ['instance'], exporter: 'nginx', unit: '', favorite: false },
  { name: 'nginx_connections_active', type: 'gauge', help: 'Active client connections', labels: ['instance'], exporter: 'nginx', unit: '', favorite: false },
  { name: 'probe_success', type: 'gauge', help: 'Displays whether or not the probe was a success', labels: ['instance', 'job'], exporter: 'blackbox', unit: '', favorite: false },
  { name: 'probe_duration_seconds', type: 'gauge', help: 'Returns how long the probe took to complete in seconds', labels: ['instance', 'job'], exporter: 'blackbox', unit: 'seconds', favorite: false }
]
