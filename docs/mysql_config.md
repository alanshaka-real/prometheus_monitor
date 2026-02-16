# 数据库配置信息

## 说明

当前版本为纯前端 Mock 数据模式，无需数据库。以下为后续接入后端时的数据库设计参考。

## 推荐数据库

- **MySQL 8.0+** 或 **PostgreSQL 14+**
- 时序数据建议使用 Prometheus 自身 TSDB 或 VictoriaMetrics

## 核心表设计

### prometheus_instances
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) PK | 实例ID |
| name | VARCHAR(100) | 实例名称 |
| url | VARCHAR(255) | Prometheus URL |
| status | ENUM | online/offline/unknown |
| group_name | VARCHAR(50) | 分组名称 |
| scrape_interval | VARCHAR(10) | 采集间隔 |
| retention_time | VARCHAR(10) | 保留时间 |
| version | VARCHAR(20) | 版本号 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### alert_rules
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) PK | 规则ID |
| name | VARCHAR(100) | 规则名称 |
| group_name | VARCHAR(50) | 分组 |
| expr | TEXT | PromQL 表达式 |
| duration | VARCHAR(10) | 持续时间 |
| severity | ENUM | info/warning/error/critical |
| status | ENUM | enabled/disabled |
| annotations | JSON | 摘要和描述 |
| created_at | DATETIME | 创建时间 |

### dashboards
| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(36) PK | 仪表盘ID |
| name | VARCHAR(100) | 名称 |
| description | TEXT | 描述 |
| panels | JSON | 面板配置 |
| tags | JSON | 标签数组 |
| created_by | VARCHAR(36) | 创建人 |
| created_at | DATETIME | 创建时间 |

### users / roles / audit_logs
参见 `src/types/prometheus/permission.ts` 类型定义
