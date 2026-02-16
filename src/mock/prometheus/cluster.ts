import type { Cluster, ClusterNode, TopologyData, HealthScore } from '@/types/prometheus'

export const mockClusters: Cluster[] = [
  {
    id: 'cluster-1', name: '北京生产集群', description: '主要业务生产环境', region: '华北-北京',
    nodes: [], prometheusUrl: 'http://prometheus-prod.example.com:9090',
    status: 'healthy', createdAt: '2024-01-01 00:00:00'
  },
  {
    id: 'cluster-2', name: '上海灾备集群', description: '灾备和读写分离', region: '华东-上海',
    nodes: [], prometheusUrl: 'http://prometheus-dr.example.com:9090',
    status: 'warning', createdAt: '2024-02-01 00:00:00'
  },
  {
    id: 'cluster-3', name: 'K8s生产集群', description: 'Kubernetes容器平台', region: '华北-北京',
    nodes: [], prometheusUrl: 'http://prometheus-k8s.example.com:9090',
    status: 'healthy', createdAt: '2024-01-20 00:00:00'
  }
]

export const mockNodes: ClusterNode[] = [
  {
    id: 'node-1', hostname: 'web-server-01', ip: '10.0.1.10', role: 'worker',
    cpu: { total: 8, used: 2.8, percent: 35, unit: 'cores' },
    memory: { total: 16384, used: 11141, percent: 68, unit: 'MB' },
    disk: { total: 500, used: 312, percent: 62.5, unit: 'GB' },
    network: { rxBytes: 50000000, txBytes: 30000000, rxRate: 5000000, txRate: 3000000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '45天', labels: { env: 'production', role: 'web' }, clusterId: 'cluster-1'
  },
  {
    id: 'node-2', hostname: 'web-server-02', ip: '10.0.1.11', role: 'worker',
    cpu: { total: 8, used: 3.36, percent: 42, unit: 'cores' },
    memory: { total: 16384, used: 11796, percent: 72, unit: 'MB' },
    disk: { total: 500, used: 226, percent: 45.2, unit: 'GB' },
    network: { rxBytes: 45000000, txBytes: 25000000, rxRate: 4500000, txRate: 2500000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '45天', labels: { env: 'production', role: 'web' }, clusterId: 'cluster-1'
  },
  {
    id: 'node-3', hostname: 'db-server-01', ip: '10.0.2.10', role: 'worker',
    cpu: { total: 16, used: 9.28, percent: 58, unit: 'cores' },
    memory: { total: 65536, used: 55705, percent: 85, unit: 'MB' },
    disk: { total: 2000, used: 1576, percent: 78.8, unit: 'GB' },
    network: { rxBytes: 80000000, txBytes: 60000000, rxRate: 8000000, txRate: 6000000 },
    status: 'online', os: 'CentOS 7.9', kernel: '3.10.0-1160.el7',
    uptime: '120天', labels: { env: 'production', role: 'database' }, clusterId: 'cluster-1'
  },
  {
    id: 'node-4', hostname: 'cache-server-01', ip: '10.0.3.10', role: 'worker',
    cpu: { total: 4, used: 1, percent: 25, unit: 'cores' },
    memory: { total: 32768, used: 14745, percent: 45, unit: 'MB' },
    disk: { total: 200, used: 66.2, percent: 33.1, unit: 'GB' },
    network: { rxBytes: 20000000, txBytes: 15000000, rxRate: 2000000, txRate: 1500000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '90天', labels: { env: 'production', role: 'cache' }, clusterId: 'cluster-1'
  },
  {
    id: 'node-5', hostname: 'k8s-master-01', ip: '10.0.5.1', role: 'master',
    cpu: { total: 8, used: 2.4, percent: 30, unit: 'cores' },
    memory: { total: 16384, used: 9830, percent: 60, unit: 'MB' },
    disk: { total: 200, used: 80, percent: 40, unit: 'GB' },
    network: { rxBytes: 30000000, txBytes: 20000000, rxRate: 3000000, txRate: 2000000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '30天', labels: { env: 'production', role: 'k8s-master' }, clusterId: 'cluster-3'
  },
  {
    id: 'node-6', hostname: 'k8s-node-01', ip: '10.0.5.10', role: 'worker',
    cpu: { total: 16, used: 7.2, percent: 45, unit: 'cores' },
    memory: { total: 32768, used: 22937, percent: 70, unit: 'MB' },
    disk: { total: 500, used: 250, percent: 50, unit: 'GB' },
    network: { rxBytes: 60000000, txBytes: 40000000, rxRate: 6000000, txRate: 4000000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '30天', labels: { env: 'production', role: 'k8s-node' }, clusterId: 'cluster-3'
  },
  {
    id: 'node-7', hostname: 'k8s-node-02', ip: '10.0.5.11', role: 'worker',
    cpu: { total: 16, used: 4.8, percent: 30, unit: 'cores' },
    memory: { total: 32768, used: 16384, percent: 50, unit: 'MB' },
    disk: { total: 500, used: 200, percent: 40, unit: 'GB' },
    network: { rxBytes: 40000000, txBytes: 25000000, rxRate: 4000000, txRate: 2500000 },
    status: 'offline', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '0', labels: { env: 'production', role: 'k8s-node' }, clusterId: 'cluster-3'
  },
  {
    id: 'node-8', hostname: 'lb-server-01', ip: '10.0.0.10', role: 'edge',
    cpu: { total: 4, used: 0.8, percent: 20, unit: 'cores' },
    memory: { total: 8192, used: 3276, percent: 40, unit: 'MB' },
    disk: { total: 100, used: 30, percent: 30, unit: 'GB' },
    network: { rxBytes: 100000000, txBytes: 90000000, rxRate: 10000000, txRate: 9000000 },
    status: 'online', os: 'Ubuntu 22.04', kernel: '5.15.0-82-generic',
    uptime: '180天', labels: { env: 'production', role: 'lb' }, clusterId: 'cluster-1'
  }
]

export const mockTopology: TopologyData = {
  nodes: [
    { id: 'tp-prom', name: 'Prometheus', type: 'prometheus', status: 'online' },
    { id: 'tp-am', name: 'AlertManager', type: 'alertmanager', status: 'online' },
    { id: 'tp-c1', name: '北京生产集群', type: 'cluster', status: 'healthy' },
    { id: 'tp-c3', name: 'K8s生产集群', type: 'cluster', status: 'healthy' },
    { id: 'tp-n1', name: 'web-server-01', type: 'node', status: 'online' },
    { id: 'tp-n2', name: 'web-server-02', type: 'node', status: 'online' },
    { id: 'tp-n3', name: 'db-server-01', type: 'node', status: 'online' },
    { id: 'tp-n4', name: 'cache-server-01', type: 'node', status: 'online' },
    { id: 'tp-n5', name: 'k8s-master-01', type: 'node', status: 'online' },
    { id: 'tp-n6', name: 'k8s-node-01', type: 'node', status: 'online' },
    { id: 'tp-n7', name: 'k8s-node-02', type: 'node', status: 'offline' },
    { id: 'tp-n8', name: 'lb-server-01', type: 'node', status: 'online' },
    { id: 'tp-s1', name: 'Nginx', type: 'service', status: 'online' },
    { id: 'tp-s2', name: 'MySQL', type: 'service', status: 'online' },
    { id: 'tp-s3', name: 'Redis', type: 'service', status: 'online' }
  ],
  edges: [
    { source: 'tp-prom', target: 'tp-am', label: 'alert' },
    { source: 'tp-prom', target: 'tp-c1', label: 'scrape' },
    { source: 'tp-prom', target: 'tp-c3', label: 'scrape' },
    { source: 'tp-c1', target: 'tp-n1' }, { source: 'tp-c1', target: 'tp-n2' },
    { source: 'tp-c1', target: 'tp-n3' }, { source: 'tp-c1', target: 'tp-n4' },
    { source: 'tp-c1', target: 'tp-n8' },
    { source: 'tp-c3', target: 'tp-n5' }, { source: 'tp-c3', target: 'tp-n6' },
    { source: 'tp-c3', target: 'tp-n7', status: 'error' },
    { source: 'tp-n8', target: 'tp-s1' }, { source: 'tp-n3', target: 'tp-s2' },
    { source: 'tp-n4', target: 'tp-s3' }
  ]
}

export const mockHealthScore: HealthScore = {
  total: 82,
  categories: [
    {
      name: '可用性', score: 90, weight: 30,
      items: [
        { name: '服务可达性', score: 95, status: 'good' },
        { name: '集群节点在线率', score: 87, status: 'warning' },
        { name: 'Exporter运行率', score: 88, status: 'warning' }
      ]
    },
    {
      name: '性能', score: 75, weight: 25,
      items: [
        { name: 'CPU使用率', score: 70, status: 'warning' },
        { name: '内存使用率', score: 65, status: 'warning' },
        { name: '接口延迟', score: 90, status: 'good' }
      ]
    },
    {
      name: '容量', score: 78, weight: 20,
      items: [
        { name: '磁盘使用率', score: 72, status: 'warning' },
        { name: '网络带宽', score: 85, status: 'good' },
        { name: '连接池使用率', score: 78, status: 'warning' }
      ]
    },
    {
      name: '安全', score: 88, weight: 15,
      items: [
        { name: 'SSL证书有效期', score: 95, status: 'good' },
        { name: '告警规则覆盖率', score: 80, status: 'warning' },
        { name: '审计日志完整性', score: 90, status: 'good' }
      ]
    },
    {
      name: '运维', score: 80, weight: 10,
      items: [
        { name: '备份完整性', score: 85, status: 'good' },
        { name: '版本一致性', score: 70, status: 'warning' },
        { name: '文档覆盖率', score: 85, status: 'good' }
      ]
    }
  ],
  trend: [
    { time: '06-16', score: 85 }, { time: '06-17', score: 83 }, { time: '06-18', score: 80 },
    { time: '06-19', score: 78 }, { time: '06-20', score: 82 }, { time: '06-21', score: 84 },
    { time: '06-22', score: 82 }
  ]
}
