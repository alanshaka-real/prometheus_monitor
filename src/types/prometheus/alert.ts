export type AlertSeverity = 'info' | 'warning' | 'error' | 'critical'
export type AlertStatus = 'firing' | 'resolved' | 'pending'

export interface AlertRule {
  id: string
  name: string
  group: string
  expr: string
  duration: string
  severity: AlertSeverity
  labels: Record<string, string>
  annotations: {
    summary: string
    description: string
    runbook?: string
  }
  status: 'enabled' | 'disabled'
  createdAt: string
  updatedAt: string
}

export interface Alert {
  fingerprint: string
  status: AlertStatus
  labels: Record<string, string>
  annotations: Record<string, string>
  startsAt: string
  endsAt: string
  generatorURL: string
  severity: AlertSeverity
  value: string
  acknowledgedBy?: string
  acknowledgedAt?: string
}

export interface Silence {
  id: string
  matchers: SilenceMatcher[]
  startsAt: string
  endsAt: string
  createdBy: string
  comment: string
  status: 'active' | 'expired' | 'pending'
}

export interface SilenceMatcher {
  name: string
  value: string
  isRegex: boolean
  isEqual: boolean
}

export interface NotificationChannel {
  id: string
  type: 'dingtalk' | 'wechat' | 'email' | 'slack' | 'webhook'
  name: string
  config: Record<string, string>
  enabled: boolean
  createdAt: string
}

export interface AlertHistory {
  id: string
  alertName: string
  severity: AlertSeverity
  status: AlertStatus
  instance: string
  value: string
  startsAt: string
  endsAt: string
  duration: string
  handledBy: string
  handledAt: string
  remark: string
}
