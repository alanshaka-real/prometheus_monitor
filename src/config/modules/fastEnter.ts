/**
 * 快速入口配置
 * 包含：应用列表、快速链接等配置
 */
import type { FastEnterConfig } from '@/types/config'

const fastEnterConfig: FastEnterConfig = {
  // 显示条件（屏幕宽度）
  minWidth: 1200,
  // 应用列表
  applications: [
    {
      name: '实例管理',
      description: 'Prometheus 实例连接与配置',
      icon: 'ri:database-line',
      iconColor: '#377dff',
      enabled: true,
      order: 1,
      routeName: 'PrometheusInstance'
    },
    {
      name: 'Exporter 管理',
      description: '采集器注册与状态管理',
      icon: 'ri:plug-line',
      iconColor: '#13DEB9',
      enabled: true,
      order: 2,
      routeName: 'PrometheusExporter'
    },
    {
      name: '指标查询',
      description: 'PromQL 查询与数据探索',
      icon: 'ri:search-eye-line',
      iconColor: '#7A7FFF',
      enabled: true,
      order: 3,
      routeName: 'PrometheusQuery'
    },
    {
      name: '仪表盘',
      description: '可视化监控面板',
      icon: 'ri:dashboard-3-line',
      iconColor: '#ff3b30',
      enabled: true,
      order: 4,
      routeName: 'PrometheusDashboardList'
    },
    {
      name: '告警规则',
      description: '告警规则配置与管理',
      icon: 'ri:error-warning-line',
      iconColor: '#ffb100',
      enabled: true,
      order: 5,
      routeName: 'PrometheusAlertRules'
    },
    {
      name: '部署安装',
      description: '组件远程部署安装',
      icon: 'ri:rocket-line',
      iconColor: '#38C0FC',
      enabled: true,
      order: 6,
      routeName: 'DistributeDeploy'
    },
    {
      name: '大屏监控',
      description: '全局监控大屏',
      icon: 'ri:tv-line',
      iconColor: '#FB7299',
      enabled: true,
      order: 7,
      routeName: 'PrometheusBigscreen'
    },
    {
      name: '主机管理',
      description: '目标机器管理与检测',
      icon: 'ri:hard-drive-2-line',
      iconColor: '#ff6b6b',
      enabled: true,
      order: 8,
      routeName: 'DistributeMachines'
    }
  ],
  // 快速链接
  quickLinks: [
    {
      name: '软件包管理',
      enabled: true,
      order: 1,
      routeName: 'DistributeSoftware'
    },
    {
      name: '任务记录',
      enabled: true,
      order: 2,
      routeName: 'DistributeTasks'
    },
    {
      name: '告警历史',
      enabled: true,
      order: 3,
      routeName: 'PrometheusAlertHistory'
    },
    {
      name: '全局配置',
      enabled: true,
      order: 4,
      routeName: 'SettingsGlobal'
    },
    {
      name: '操作审计',
      enabled: true,
      order: 5,
      routeName: 'SettingsAudit'
    },
    {
      name: '个人中心',
      enabled: true,
      order: 6,
      routeName: 'UserCenter'
    }
  ]
}

export default Object.freeze(fastEnterConfig)
