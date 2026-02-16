import type { User, Role, AuditLog } from '@/types/prometheus'

export const mockUsers: User[] = [
  { id: 'user-1', username: 'admin', email: 'admin@example.com', phone: '13800000001', avatar: '', roles: ['超级管理员'], status: 'active', lastLogin: '2024-06-22 14:30:00', createdAt: '2024-01-01 00:00:00' },
  { id: 'user-2', username: 'ops-zhang', email: 'zhang@example.com', phone: '13800000002', avatar: '', roles: ['管理员'], status: 'active', lastLogin: '2024-06-22 10:00:00', createdAt: '2024-01-15 09:00:00' },
  { id: 'user-3', username: 'dev-wang', email: 'wang@example.com', phone: '13800000003', avatar: '', roles: ['普通用户'], status: 'active', lastLogin: '2024-06-21 16:00:00', createdAt: '2024-02-01 09:00:00' },
  { id: 'user-4', username: 'sre-li', email: 'li@example.com', phone: '13800000004', avatar: '', roles: ['管理员'], status: 'active', lastLogin: '2024-06-22 08:00:00', createdAt: '2024-01-20 09:00:00' },
  { id: 'user-5', username: 'dba-chen', email: 'chen@example.com', phone: '13800000005', avatar: '', roles: ['普通用户'], status: 'active', lastLogin: '2024-06-20 14:00:00', createdAt: '2024-03-01 09:00:00' },
  { id: 'user-6', username: 'viewer-liu', email: 'liu@example.com', phone: '13800000006', avatar: '', roles: ['只读用户'], status: 'disabled', lastLogin: '2024-05-01 10:00:00', createdAt: '2024-04-01 09:00:00' }
]

export const mockRoles: Role[] = [
  { id: 'role-1', name: '超级管理员', code: 'R_SUPER', description: '拥有所有权限', permissions: [], builtIn: true, userCount: 1, createdAt: '2024-01-01 00:00:00' },
  { id: 'role-2', name: '管理员', code: 'R_ADMIN', description: '管理数据源、仪表盘、告警等', permissions: [], builtIn: true, userCount: 2, createdAt: '2024-01-01 00:00:00' },
  { id: 'role-3', name: '普通用户', code: 'R_USER', description: '查看仪表盘、查询指标、查看告警', permissions: [], builtIn: true, userCount: 2, createdAt: '2024-01-01 00:00:00' },
  { id: 'role-4', name: '只读用户', code: 'R_VIEWER', description: '仅查看权限', permissions: [], builtIn: true, userCount: 1, createdAt: '2024-01-01 00:00:00' }
]

export const mockAuditLogs: AuditLog[] = [
  { id: 'log-1', userId: 'user-1', username: 'admin', action: '创建', resource: '告警规则', resourceId: 'rule-1', detail: '创建告警规则: 主机CPU使用率过高', ip: '192.168.1.100', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-06-22 14:30:00' },
  { id: 'log-2', userId: 'user-2', username: 'ops-zhang', action: '修改', resource: '静默规则', resourceId: 'sil-1', detail: '创建静默规则: cAdvisor节点维护', ip: '192.168.1.101', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-06-22 15:00:00' },
  { id: 'log-3', userId: 'user-3', username: 'dev-wang', action: '查询', resource: '指标查询', resourceId: '', detail: '执行PromQL查询: rate(http_requests_total[5m])', ip: '192.168.1.102', userAgent: 'Firefox/126.0', status: 'success', timestamp: '2024-06-22 11:30:00' },
  { id: 'log-4', userId: 'user-4', username: 'sre-li', action: '处理', resource: '告警', resourceId: 'ah-3', detail: '确认告警: 服务不可达 10.0.5.11:8080', ip: '192.168.1.103', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-06-20 10:05:00' },
  { id: 'log-5', userId: 'user-1', username: 'admin', action: '创建', resource: '仪表盘', resourceId: 'dash-1', detail: '创建仪表盘: 主机概览', ip: '192.168.1.100', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-01-15 10:00:00' },
  { id: 'log-6', userId: 'user-6', username: 'viewer-liu', action: '登录', resource: '系统', resourceId: '', detail: '用户登录失败: 密码错误', ip: '192.168.1.200', userAgent: 'Chrome/125.0', status: 'failure', timestamp: '2024-06-22 09:00:00' },
  { id: 'log-7', userId: 'user-5', username: 'dba-chen', action: '修改', resource: '告警规则', resourceId: 'rule-8', detail: '禁用告警规则: MySQL连接数过高', ip: '192.168.1.104', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-06-15 16:00:00' },
  { id: 'log-8', userId: 'user-1', username: 'admin', action: '删除', resource: '用户', resourceId: 'user-old', detail: '删除用户: test-user', ip: '192.168.1.100', userAgent: 'Chrome/125.0', status: 'success', timestamp: '2024-06-10 14:00:00' }
]
