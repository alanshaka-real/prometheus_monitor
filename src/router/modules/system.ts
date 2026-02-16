import { AppRouteRecord } from '@/types/router'

export const settingsRoutes: AppRouteRecord = {
  name: 'Settings',
  path: '/settings',
  component: '/index/index',
  meta: {
    title: 'menus.settings.title',
    icon: 'ri:settings-3-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'global',
      name: 'SettingsGlobal',
      component: '/prometheus/settings/global',
      meta: {
        title: 'menus.settings.global',
        icon: 'ri:global-line',
        keepAlive: true
      }
    },
    {
      path: 'personal',
      name: 'SettingsPersonal',
      component: '/prometheus/settings/personal',
      meta: {
        title: 'menus.settings.personal',
        icon: 'ri:palette-line',
        keepAlive: true
      }
    },
    {
      path: 'logs',
      name: 'SettingsLogs',
      component: '/prometheus/settings/logs',
      meta: {
        title: 'menus.settings.logs',
        icon: 'ri:file-list-line',
        keepAlive: true
      }
    },
    {
      path: 'audit',
      name: 'SettingsAudit',
      component: '/prometheus/settings/audit',
      meta: {
        title: 'menus.settings.audit',
        icon: 'ri:shield-check-line',
        keepAlive: true
      }
    },
    {
      path: 'system',
      name: 'SettingsSystem',
      meta: {
        title: 'menus.settings.system.title',
        icon: 'ri:user-settings-line',
        roles: ['R_SUPER', 'R_ADMIN']
      },
      children: [
        {
          path: 'user',
          name: 'User',
          component: '/system/user',
          meta: {
            title: 'menus.settings.system.user',
            icon: 'ri:group-line',
            keepAlive: true,
            roles: ['R_SUPER', 'R_ADMIN']
          }
        },
        {
          path: 'role',
          name: 'Role',
          component: '/system/role',
          meta: {
            title: 'menus.settings.system.role',
            icon: 'ri:shield-user-line',
            keepAlive: true,
            roles: ['R_SUPER']
          }
        },
        {
          path: 'user-center',
          name: 'UserCenter',
          component: '/system/user-center',
          meta: {
            title: 'menus.settings.system.userCenter',
            isHide: true,
            keepAlive: true,
            isHideTab: true
          }
        },
        {
          path: 'menu',
          name: 'Menus',
          component: '/system/menu',
          meta: {
            title: 'menus.settings.system.menu',
            icon: 'ri:menu-line',
            keepAlive: true,
            roles: ['R_SUPER'],
            authList: [
              { title: '新增', authMark: 'add' },
              { title: '编辑', authMark: 'edit' },
              { title: '删除', authMark: 'delete' }
            ]
          }
        }
      ]
    }
  ]
}
