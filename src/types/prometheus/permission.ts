export interface User {
  id: string
  username: string
  email: string
  phone: string
  avatar: string
  roles: string[]
  status: 'active' | 'disabled'
  lastLogin: string
  createdAt: string
}

export interface Role {
  id: string
  name: string
  code: string
  description: string
  permissions: Permission[]
  builtIn: boolean
  userCount: number
  createdAt: string
}

export interface Permission {
  id: string
  name: string
  code: string
  type: 'menu' | 'button' | 'api'
  parentId: string
  children?: Permission[]
}

export interface AuditLog {
  id: string
  userId: string
  username: string
  action: string
  resource: string
  resourceId: string
  detail: string
  ip: string
  userAgent: string
  status: 'success' | 'failure'
  timestamp: string
}
