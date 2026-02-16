import type { AlertRule, Alert, Silence, NotificationChannel, AlertHistory } from '@/types/prometheus'

export const mockAlertRules: AlertRule[] = [
  {
    id: 'rule-1', name: '主机CPU使用率过高', group: '主机告警',
    expr: '100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80',
    duration: '5m', severity: 'warning',
    labels: { team: 'infra' },
    annotations: { summary: '{{ $labels.instance }} CPU使用率超过80%', description: '当前值: {{ $value }}%', runbook: 'https://wiki.example.com/runbook/high-cpu' },
    status: 'enabled', createdAt: '2024-01-15 10:00:00', updatedAt: '2024-06-20 14:30:00'
  },
  {
    id: 'rule-2', name: '主机CPU使用率严重', group: '主机告警',
    expr: '100 - (avg by(instance)(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 95',
    duration: '3m', severity: 'critical',
    labels: { team: 'infra' },
    annotations: { summary: '{{ $labels.instance }} CPU使用率超过95%', description: '当前值: {{ $value }}%' },
    status: 'enabled', createdAt: '2024-01-15 10:00:00', updatedAt: '2024-06-20 14:30:00'
  },
  {
    id: 'rule-3', name: '内存使用率过高', group: '主机告警',
    expr: '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100 > 85',
    duration: '5m', severity: 'warning',
    labels: { team: 'infra' },
    annotations: { summary: '{{ $labels.instance }} 内存使用率超过85%', description: '当前值: {{ $value }}%' },
    status: 'enabled', createdAt: '2024-01-16 09:00:00', updatedAt: '2024-06-18 11:00:00'
  },
  {
    id: 'rule-4', name: '磁盘空间不足', group: '主机告警',
    expr: '(1 - node_filesystem_avail_bytes / node_filesystem_size_bytes) * 100 > 90',
    duration: '10m', severity: 'error',
    labels: { team: 'infra' },
    annotations: { summary: '{{ $labels.instance }} 磁盘使用率超过90%', description: '挂载点: {{ $labels.mountpoint }}, 当前值: {{ $value }}%' },
    status: 'enabled', createdAt: '2024-01-17 10:00:00', updatedAt: '2024-06-15 16:00:00'
  },
  {
    id: 'rule-5', name: '服务不可达', group: '服务告警',
    expr: 'up == 0',
    duration: '1m', severity: 'critical',
    labels: { team: 'sre' },
    annotations: { summary: '{{ $labels.instance }} 服务不可达', description: 'Job: {{ $labels.job }}' },
    status: 'enabled', createdAt: '2024-01-18 08:00:00', updatedAt: '2024-06-22 08:00:00'
  },
  {
    id: 'rule-6', name: 'HTTP错误率过高', group: '应用告警',
    expr: 'rate(http_requests_total{code=~"5.."}[5m]) / rate(http_requests_total[5m]) * 100 > 5',
    duration: '3m', severity: 'error',
    labels: { team: 'backend' },
    annotations: { summary: 'HTTP 5xx错误率超过5%', description: '处理器: {{ $labels.handler }}, 当前值: {{ $value }}%' },
    status: 'enabled', createdAt: '2024-02-01 14:00:00', updatedAt: '2024-06-20 10:00:00'
  },
  {
    id: 'rule-7', name: '接口延迟过高', group: '应用告警',
    expr: 'histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m])) > 1',
    duration: '5m', severity: 'warning',
    labels: { team: 'backend' },
    annotations: { summary: '接口P99延迟超过1秒', description: '处理器: {{ $labels.handler }}, 当前值: {{ $value }}s' },
    status: 'enabled', createdAt: '2024-02-01 14:00:00', updatedAt: '2024-06-20 10:00:00'
  },
  {
    id: 'rule-8', name: 'MySQL连接数过高', group: '中间件告警',
    expr: 'mysql_global_status_threads_connected > 200',
    duration: '5m', severity: 'warning',
    labels: { team: 'dba' },
    annotations: { summary: 'MySQL连接数超过200', description: '当前值: {{ $value }}' },
    status: 'disabled', createdAt: '2024-03-01 08:00:00', updatedAt: '2024-06-15 16:00:00'
  }
]

export const mockActiveAlerts: Alert[] = [
  {
    fingerprint: 'alert-fp-1', status: 'firing',
    labels: { alertname: '主机CPU使用率过高', instance: '10.0.2.10:9100', severity: 'warning', job: 'node' },
    annotations: { summary: '10.0.2.10:9100 CPU使用率超过80%', description: '当前值: 87.5%' },
    startsAt: '2024-06-22 14:30:00', endsAt: '',
    generatorURL: 'http://prometheus-prod:9090/graph?g0.expr=...', severity: 'warning', value: '87.5'
  },
  {
    fingerprint: 'alert-fp-2', status: 'firing',
    labels: { alertname: '服务不可达', instance: '10.0.5.11:8080', severity: 'critical', job: 'cadvisor' },
    annotations: { summary: '10.0.5.11:8080 服务不可达', description: 'Job: cadvisor' },
    startsAt: '2024-06-22 15:00:00', endsAt: '',
    generatorURL: 'http://prometheus-prod:9090/graph?g0.expr=...', severity: 'critical', value: '0'
  },
  {
    fingerprint: 'alert-fp-3', status: 'firing',
    labels: { alertname: '内存使用率过高', instance: '10.0.2.10:9100', severity: 'warning', job: 'node' },
    annotations: { summary: '10.0.2.10:9100 内存使用率超过85%', description: '当前值: 89.2%' },
    startsAt: '2024-06-22 13:00:00', endsAt: '',
    generatorURL: 'http://prometheus-prod:9090/graph?g0.expr=...', severity: 'warning', value: '89.2'
  }
]

export const mockAlertHistory: AlertHistory[] = [
  { id: 'ah-1', alertName: '主机CPU使用率过高', severity: 'warning', status: 'resolved', instance: '10.0.1.10:9100', value: '82.3%', startsAt: '2024-06-21 09:30:00', endsAt: '2024-06-21 09:45:00', duration: '15分钟', handledBy: 'admin', handledAt: '2024-06-21 09:35:00', remark: '临时任务导致CPU升高，已结束' },
  { id: 'ah-2', alertName: '磁盘空间不足', severity: 'error', status: 'resolved', instance: '10.0.2.10:9100', value: '92.1%', startsAt: '2024-06-20 16:00:00', endsAt: '2024-06-20 18:30:00', duration: '2小时30分', handledBy: 'ops-zhang', handledAt: '2024-06-20 16:30:00', remark: '清理日志文件释放空间' },
  { id: 'ah-3', alertName: '服务不可达', severity: 'critical', status: 'resolved', instance: '10.0.5.11:8080', value: '0', startsAt: '2024-06-20 10:00:00', endsAt: '2024-06-20 10:15:00', duration: '15分钟', handledBy: 'sre-li', handledAt: '2024-06-20 10:05:00', remark: '节点重启恢复' },
  { id: 'ah-4', alertName: 'HTTP错误率过高', severity: 'error', status: 'resolved', instance: '', value: '8.5%', startsAt: '2024-06-19 14:00:00', endsAt: '2024-06-19 14:30:00', duration: '30分钟', handledBy: 'dev-wang', handledAt: '2024-06-19 14:10:00', remark: '数据库连接池耗尽，扩容后恢复' },
  { id: 'ah-5', alertName: '主机CPU使用率过高', severity: 'warning', status: 'firing', instance: '10.0.2.10:9100', value: '87.5%', startsAt: '2024-06-22 14:30:00', endsAt: '', duration: '持续中', handledBy: '', handledAt: '', remark: '' },
  { id: 'ah-6', alertName: '内存使用率过高', severity: 'warning', status: 'resolved', instance: '10.0.1.11:9100', value: '86.8%', startsAt: '2024-06-18 08:00:00', endsAt: '2024-06-18 09:00:00', duration: '1小时', handledBy: 'admin', handledAt: '2024-06-18 08:15:00', remark: '内存泄漏，重启应用后恢复' },
  { id: 'ah-7', alertName: '接口延迟过高', severity: 'warning', status: 'resolved', instance: '', value: '1.5s', startsAt: '2024-06-17 20:00:00', endsAt: '2024-06-17 20:30:00', duration: '30分钟', handledBy: 'dev-wang', handledAt: '2024-06-17 20:10:00', remark: '慢查询导致，已优化SQL' },
  { id: 'ah-8', alertName: 'MySQL连接数过高', severity: 'warning', status: 'resolved', instance: '10.0.2.10:9104', value: '245', startsAt: '2024-06-16 11:00:00', endsAt: '2024-06-16 11:30:00', duration: '30分钟', handledBy: 'dba-chen', handledAt: '2024-06-16 11:10:00', remark: '连接池配置不当，调整max_connections' }
]

export const mockSilences: Silence[] = [
  {
    id: 'sil-1',
    matchers: [{ name: 'instance', value: '10.0.5.11:8080', isRegex: false, isEqual: true }],
    startsAt: '2024-06-22 15:00:00', endsAt: '2024-06-23 09:00:00',
    createdBy: 'admin', comment: 'cAdvisor节点维护，临时静默', status: 'active'
  },
  {
    id: 'sil-2',
    matchers: [{ name: 'severity', value: 'info', isRegex: false, isEqual: true }],
    startsAt: '2024-06-22 00:00:00', endsAt: '2024-06-22 08:00:00',
    createdBy: 'ops-zhang', comment: '夜间维护窗口，静默info级别告警', status: 'expired'
  }
]

export const mockNotificationChannels: NotificationChannel[] = [
  { id: 'nc-1', type: 'dingtalk', name: '运维告警群', config: { webhook: 'https://oapi.dingtalk.com/robot/send?access_token=xxx', secret: 'SEC***' }, enabled: true, createdAt: '2024-01-15 10:00:00' },
  { id: 'nc-2', type: 'email', name: '告警邮件组', config: { to: 'ops-team@example.com', smtp: 'smtp.example.com:465' }, enabled: true, createdAt: '2024-01-15 10:00:00' },
  { id: 'nc-3', type: 'wechat', name: '企微告警群', config: { webhook: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxx' }, enabled: true, createdAt: '2024-02-01 09:00:00' },
  { id: 'nc-4', type: 'slack', name: 'Slack #alerts', config: { webhook: 'https://hooks.slack.com/services/xxx/yyy/zzz', channel: '#alerts' }, enabled: false, createdAt: '2024-03-01 08:00:00' },
  { id: 'nc-5', type: 'webhook', name: '自定义 Webhook', config: { url: 'https://api.example.com/alert/callback', method: 'POST' }, enabled: true, createdAt: '2024-04-01 10:00:00' }
]
