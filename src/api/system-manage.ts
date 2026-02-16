import request from '@/utils/http'
import type { AppRouteRecord } from '@/types/router'

// 获取用户列表
export function fetchGetUserList(params: Api.SystemManage.UserSearchParams) {
  return request.get<Api.SystemManage.UserList>({
    url: '/api/prometheus/users',
    params
  })
}

// 创建用户
export function fetchCreateUser(data: Record<string, any>) {
  return request.post({
    url: '/api/prometheus/users',
    params: data
  })
}

// 更新用户
export function fetchUpdateUser(id: string, data: Record<string, any>) {
  return request.put({
    url: `/api/prometheus/users/${id}`,
    params: data
  })
}

// 删除用户
export function fetchDeleteUser(id: string) {
  return request.delete({
    url: `/api/prometheus/users/${id}`
  })
}

// 获取角色列表
export function fetchGetRoleList(params: Api.SystemManage.RoleSearchParams) {
  return request.get<Api.SystemManage.RoleList>({
    url: '/api/prometheus/roles',
    params
  })
}

// 获取菜单列表（权限树）
export async function fetchGetMenuList(): Promise<AppRouteRecord[]> {
  const res: any = await request.get({
    url: '/api/prometheus/permissions'
  })
  // Backend returns { code, msg, data: { list: PermissionVO[], total } }
  const permissions = res?.data?.list || res?.list || []
  return transformPermissionsToRoutes(permissions)
}

/** Transform backend PermissionVO tree to AppRouteRecord format for the menu page */
function transformPermissionsToRoutes(permissions: any[]): AppRouteRecord[] {
  if (!Array.isArray(permissions)) return []
  return permissions.map((p: any) => ({
    path: p.code || '',
    name: p.code || '',
    id: p.id,
    meta: {
      title: p.name || '',
      isAuthButton: p.type === 'button',
      authMark: p.type === 'button' ? p.code : undefined,
      sortOrder: p.sortOrder,
      permissionType: p.type
    },
    children: p.children?.length ? transformPermissionsToRoutes(p.children) : undefined
  }))
}
