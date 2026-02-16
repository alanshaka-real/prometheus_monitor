# 贡献指南

感谢你对 Prometheus Monitor 前端项目的关注！欢迎提交 Issue 和 Pull Request。

## 开发环境搭建

```bash
# 1. Fork 并克隆项目
git clone https://github.com/<your-username>/prometheus_monitor.git
cd prometheus_monitor

# 2. 安装依赖
pnpm install

# 3. 启动开发服务器
pnpm dev
```

## 分支规范

| 分支 | 说明 |
|------|------|
| `master` | 主分支，保持稳定可发布状态 |
| `feature/*` | 新功能分支 |
| `fix/*` | Bug 修复分支 |
| `refactor/*` | 重构分支 |

## 提交规范

本项目使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范，配合 `commitizen` + `cz-git` 工具。

```bash
# 推荐使用交互式提交
pnpm commit
```

提交类型：

| 类型 | 说明 |
|------|------|
| `feat` | 新功能 |
| `fix` | Bug 修复 |
| `docs` | 文档变更 |
| `style` | 代码格式（不影响功能） |
| `refactor` | 重构 |
| `perf` | 性能优化 |
| `test` | 测试 |
| `chore` | 构建/工具变更 |

## 代码规范

提交前会自动运行 `lint-staged`，也可手动执行：

```bash
pnpm lint        # ESLint 检查
pnpm fix         # ESLint 自动修复
pnpm lint:prettier    # Prettier 格式化
pnpm lint:stylelint   # Stylelint 检查
```

## 目录约定

- 新页面放在 `src/views/prometheus/<module>/` 下
- 新组件放在 `src/components/prometheus/` 下
- API 接口放在 `src/api/prometheus/` 下
- 类型定义放在 `src/types/prometheus/` 下
- Pinia Store 放在 `src/store/modules/prometheus/` 下
- 路由配置在 `src/router/modules/prometheus.ts` 中

## Pull Request

1. 确保代码通过 `pnpm lint` 检查
2. 确保项目可以正常 `pnpm build`
3. 在 PR 描述中清楚说明改动内容和原因
4. 如有 UI 变更，请附上截图
