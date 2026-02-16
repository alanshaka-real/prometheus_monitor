import { AppRouteRecord } from '@/types/router'

export const distributeRoutes: AppRouteRecord = {
  name: 'Distribute',
  path: '/distribute',
  component: '/index/index',
  meta: {
    title: 'menus.distribute.title',
    icon: 'ri:send-plane-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'machines',
      name: 'DistributeMachines',
      component: '/prometheus/distribute/machines',
      meta: { title: 'menus.distribute.machines', icon: 'ri:hard-drive-2-line', keepAlive: true }
    },
    {
      path: 'deploy',
      name: 'DistributeDeploy',
      component: '/prometheus/distribute/deploy',
      meta: { title: 'menus.distribute.deploy', icon: 'ri:rocket-line' }
    },
    {
      path: 'tasks',
      name: 'DistributeTasks',
      component: '/prometheus/distribute/tasks',
      meta: { title: 'menus.distribute.tasks', icon: 'ri:task-line', keepAlive: true }
    },
    {
      path: 'software',
      name: 'DistributeSoftware',
      component: '/prometheus/distribute/software',
      meta: { title: 'menus.distribute.software', icon: 'ri:archive-line', keepAlive: true }
    }
  ]
}

export const prometheusRoutes: AppRouteRecord = {
  name: 'Prometheus',
  path: '/prometheus',
  component: '/index/index',
  meta: {
    title: 'menus.prometheus.title',
    icon: 'ri:radar-line',
    roles: ['R_SUPER', 'R_ADMIN', 'R_USER']
  },
  children: [
    // 数据源管理
    {
      path: 'datasource',
      name: 'PrometheusDatasource',
      meta: {
        title: 'menus.prometheus.datasource.title',
        icon: 'ri:database-2-line'
      },
      children: [
        {
          path: 'instance',
          name: 'PrometheusInstance',
          component: '/prometheus/datasource/instance',
          meta: { title: 'menus.prometheus.datasource.instance', icon: 'ri:database-line', keepAlive: true }
        },
        {
          path: 'exporter',
          name: 'PrometheusExporter',
          component: '/prometheus/datasource/exporter',
          meta: { title: 'menus.prometheus.datasource.exporter', icon: 'ri:plug-line', keepAlive: true }
        },
        {
          path: 'metadata',
          name: 'PrometheusMetadata',
          component: '/prometheus/datasource/metadata',
          meta: { title: 'menus.prometheus.datasource.metadata', icon: 'ri:file-info-line', keepAlive: true }
        }
      ]
    },
    // 可视化仪表盘
    {
      path: 'dashboard',
      name: 'PrometheusDashboard',
      meta: {
        title: 'menus.prometheus.dashboard.title',
        icon: 'ri:dashboard-3-line'
      },
      children: [
        {
          path: 'list',
          name: 'PrometheusDashboardList',
          component: '/prometheus/dashboard/index',
          meta: { title: 'menus.prometheus.dashboard.list', icon: 'ri:list-check-line', keepAlive: true }
        },
        {
          path: 'editor/:id?',
          name: 'PrometheusDashboardEditor',
          component: '/prometheus/dashboard/editor',
          meta: { title: 'menus.prometheus.dashboard.editor', isHide: true }
        },
        {
          path: 'viewer/:id',
          name: 'PrometheusDashboardViewer',
          component: '/prometheus/dashboard/viewer',
          meta: { title: 'menus.prometheus.dashboard.viewer', isHide: true }
        },
        {
          path: 'template',
          name: 'PrometheusDashboardTemplate',
          component: '/prometheus/dashboard/template',
          meta: { title: 'menus.prometheus.dashboard.template', icon: 'ri:layout-grid-line', keepAlive: true }
        },
        {
          path: 'bigscreen',
          name: 'PrometheusBigscreen',
          component: '/prometheus/dashboard/bigscreen',
          meta: { title: 'menus.prometheus.dashboard.bigscreen', icon: 'ri:tv-line' }
        }
      ]
    },
    // 指标查询
    {
      path: 'query',
      name: 'PrometheusQuery',
      component: '/prometheus/query',
      meta: {
        title: 'menus.prometheus.query',
        icon: 'ri:search-eye-line',
        keepAlive: true
      }
    },
    // 告警管理
    {
      path: 'alert',
      name: 'PrometheusAlert',
      meta: {
        title: 'menus.prometheus.alert.title',
        icon: 'ri:alarm-warning-line'
      },
      children: [
        {
          path: 'rules',
          name: 'PrometheusAlertRules',
          component: '/prometheus/alert/rules',
          meta: { title: 'menus.prometheus.alert.rules', icon: 'ri:error-warning-line', keepAlive: true }
        },
        {
          path: 'history',
          name: 'PrometheusAlertHistory',
          component: '/prometheus/alert/history',
          meta: { title: 'menus.prometheus.alert.history', icon: 'ri:history-line', keepAlive: true }
        },
        {
          path: 'silence',
          name: 'PrometheusAlertSilence',
          component: '/prometheus/alert/silence',
          meta: { title: 'menus.prometheus.alert.silence', icon: 'ri:volume-mute-line', keepAlive: true }
        },
        {
          path: 'notification',
          name: 'PrometheusAlertNotification',
          component: '/prometheus/alert/notification',
          meta: { title: 'menus.prometheus.alert.notification', icon: 'ri:notification-line', keepAlive: true }
        }
      ]
    },
    // 集群管理
    {
      path: 'cluster',
      name: 'PrometheusCluster',
      meta: {
        title: 'menus.prometheus.cluster.title',
        icon: 'ri:server-line'
      },
      children: [
        {
          path: 'manage',
          name: 'PrometheusClusterManage',
          component: '/prometheus/cluster/manage',
          meta: { title: 'menus.prometheus.cluster.manage', icon: 'ri:stack-line', keepAlive: true }
        },
        {
          path: 'topology',
          name: 'PrometheusClusterTopology',
          component: '/prometheus/cluster/topology',
          meta: { title: 'menus.prometheus.cluster.topology', icon: 'ri:mind-map-line', keepAlive: true }
        },
        {
          path: 'nodes',
          name: 'PrometheusClusterNodes',
          component: '/prometheus/cluster/nodes',
          meta: { title: 'menus.prometheus.cluster.nodes', icon: 'ri:cpu-line', keepAlive: true }
        },
        {
          path: 'health',
          name: 'PrometheusClusterHealth',
          component: '/prometheus/cluster/health',
          meta: { title: 'menus.prometheus.cluster.health', icon: 'ri:heart-pulse-line', keepAlive: true }
        }
      ]
    },
    // 监控工作台
    {
      path: 'workbench',
      name: 'PrometheusWorkbench',
      meta: {
        title: 'menus.prometheus.workbench.title',
        icon: 'ri:computer-line'
      },
      children: [
        {
          path: 'list',
          name: 'PrometheusWorkbenchList',
          component: '/prometheus/workbench',
          meta: { title: 'menus.prometheus.workbench.list', icon: 'ri:folder-line', keepAlive: true }
        },
        {
          path: 'create',
          name: 'PrometheusWorkbenchCreate',
          component: '/prometheus/workbench/create',
          meta: { title: 'menus.prometheus.workbench.create', isHide: true }
        },
        {
          path: ':id',
          name: 'PrometheusWorkbenchDetail',
          component: '/prometheus/workbench/detail',
          meta: { title: 'menus.prometheus.workbench.detail', isHide: true }
        },
        {
          path: ':id/settings',
          name: 'PrometheusWorkbenchSettings',
          component: '/prometheus/workbench/create',
          meta: { title: 'menus.prometheus.workbench.settings', isHide: true }
        }
      ]
    },
  ]
}
