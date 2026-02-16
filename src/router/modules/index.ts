import { AppRouteRecord } from '@/types/router'
import { settingsRoutes } from './system'
import { prometheusRoutes, distributeRoutes } from './prometheus'

/**
 * 导出所有模块化路由
 */
export const routeModules: AppRouteRecord[] = [
  prometheusRoutes,
  distributeRoutes,
  settingsRoutes
]
