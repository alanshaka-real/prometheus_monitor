# Deployment Guide / 部署指南

> Prometheus 集群监控管理平台 — 前端部署文档

## 目录

- [环境要求](#环境要求)
- [环境变量](#环境变量)
- [开发环境](#开发环境)
- [生产构建](#生产构建)
- [Nginx 部署](#nginx-部署)
- [Docker 部署](#docker-部署)
- [CI/CD 流水线](#cicd-流水线)
- [健康检查](#健康检查)
- [常见问题](#常见问题)

---

## 环境要求

| 软件 | 最低版本 | 推荐版本 | 说明 |
|------|----------|----------|------|
| Node.js | >= 20.19.0 | 20.x LTS | 构建与开发服务器 |
| pnpm | >= 8.8.0 | 9.x | 包管理器 (推荐，快速且节省磁盘) |
| Nginx | >= 1.20 | 1.24+ | 生产环境静态文件服务 |
| Docker | >= 20.10 | 24.x+ | 容器化部署 (可选) |

> **注意**: 本项目使用 pnpm 作为包管理器。如尚未安装，请运行 `npm install -g pnpm`。

---

## 环境变量

### 通用环境变量 (`.env`)

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_VERSION` | `3.0.1` | 应用版本号，用于缓存策略和 Store key |
| `VITE_PORT` | `3006` | 开发服务器端口 |
| `VITE_BASE_URL` | `/` | 路由基础路径（如部署在子目录 `/admin`，则设为 `/admin/`） |
| `VITE_ACCESS_MODE` | `frontend` | 权限模式：`frontend` 前端路由表 / `backend` 后端动态菜单 |
| `VITE_WITH_CREDENTIALS` | `false` | 跨域请求是否携带 Cookie（httpOnly Cookie 认证时需设为 `true`） |
| `VITE_OPEN_ROUTE_INFO` | `false` | 是否在控制台输出路由调试信息 |
| `VITE_LOCK_ENCRYPT_KEY` | `s3cur3k3y4adpro` | 锁屏密码加密密钥 |

### 开发环境 (`.env.development`)

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_BASE_URL` | `/` | 路由基础路径 |
| `VITE_API_URL` | `/` | API 请求基础路径（使用 `/` 走 Vite 代理） |
| `VITE_API_PROXY_URL` | `http://localhost:8080` | Vite 代理目标地址 |
| `VITE_DROP_CONSOLE` | `false` | 是否移除 console 输出 |

### 生产环境 (`.env.production`)

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_BASE_URL` | `/` | 路由基础路径 |
| `VITE_API_URL` | `(后端地址)` | 生产 API 地址前缀（通常留空由 Nginx 反代） |
| `VITE_DROP_CONSOLE` | `true` | 生产环境移除 console |

> **重要**: 生产部署前，请修改 `.env.production` 中的 `VITE_API_URL` 为实际后端地址，或使用 Nginx 反向代理模式（推荐）。

---

## 开发环境

### 快速开始

```bash
# 1. 克隆仓库
git clone <repository-url>
cd prometheus_monitor

# 2. 安装依赖
pnpm install

# 3. 启动开发服务器
pnpm dev

# 4. 浏览器访问
# http://localhost:3006
# 默认账号: admin / 123456
```

### 开发代理配置

开发模式下，Vite 自动代理 API 和 WebSocket 请求：

| 路径 | 目标 | 说明 |
|------|------|------|
| `/api/*` | `http://localhost:8080` | REST API 请求 |
| `/ws/*` | `http://localhost:8080` | WebSocket 连接 |

> 确保后端 Spring Boot 服务在 `localhost:8080` 上运行。

### 可用命令

```bash
pnpm dev              # 启动开发服务器 (HMR)
pnpm build            # TypeScript 类型检查 + 生产构建
pnpm serve            # 预览生产构建结果
pnpm lint             # ESLint 检查
pnpm fix              # ESLint 自动修复
pnpm lint:prettier    # Prettier 格式化
pnpm lint:stylelint   # Stylelint CSS 检查
pnpm commit           # Commitizen 交互式提交
```

---

## 生产构建

### 构建命令

```bash
# 完整构建 (类型检查 + 编译)
pnpm build

# 仅编译 (跳过类型检查, 适用于 CI 已单独检查类型)
npx vite build
```

### 构建产物

```
dist/
├── index.html              # 入口 HTML
├── assets/
│   ├── index-[hash].js     # 主 bundle
│   ├── index-[hash].css    # 主样式
│   ├── vendor-[hash].js    # 第三方库 bundle
│   └── *.js.gz             # Gzip 压缩文件
├── favicon.ico
└── ...
```

### 构建优化

- **Terser 压缩**: 自动移除 `console` 和 `debugger`
- **Gzip 预压缩**: > 10KB 的文件自动生成 `.gz`，配合 Nginx `gzip_static` 使用
- **代码分割**: 路由级别懒加载，每个页面独立 chunk
- **Tree Shaking**: Element Plus 和 ECharts 按需导入，减少体积

---

## Nginx 部署

### 基础 Nginx 配置

```nginx
server {
    listen       80;
    server_name  prometheus-monitor.example.com;

    # 前端静态文件
    root /var/www/prometheus-monitor/dist;
    index index.html;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # SPA 路由 - 所有前端路由回退到 index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 超时设置 (后端部分操作耗时较长)
        proxy_connect_timeout 60s;
        proxy_send_timeout 600s;
        proxy_read_timeout 600s;

        # 请求体大小限制 (软件包上传)
        client_max_body_size 200M;
    }

    # WebSocket 代理
    location /ws/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # WebSocket 超时 (保持长连接)
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/javascript
        application/json
        application/javascript
        application/xml
        application/xml+rss
        image/svg+xml;

    # 使用预压缩的 .gz 文件
    gzip_static on;
}
```

### HTTPS 配置 (推荐)

```nginx
server {
    listen       80;
    server_name  prometheus-monitor.example.com;
    return 301   https://$host$request_uri;
}

server {
    listen       443 ssl http2;
    server_name  prometheus-monitor.example.com;

    ssl_certificate     /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # Cookie 安全 (httpOnly Token 需要 Secure 标志)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # ... 其余配置同上
}
```

### 部署步骤

```bash
# 1. 构建
pnpm build

# 2. 拷贝到 Nginx 目录
sudo mkdir -p /var/www/prometheus-monitor
sudo cp -r dist/* /var/www/prometheus-monitor/

# 3. 拷贝 Nginx 配置
sudo cp nginx.conf /etc/nginx/conf.d/prometheus-monitor.conf

# 4. 测试配置
sudo nginx -t

# 5. 重载 Nginx
sudo nginx -s reload
```

---

## Docker 部署

### Dockerfile

在项目根目录创建 `Dockerfile`:

```dockerfile
# ============================================
# Stage 1: Build
# ============================================
FROM node:20-alpine AS builder

# 安装 pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# 依赖安装 (利用 Docker layer 缓存)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# 拷贝源码
COPY . .

# 设置生产环境变量
ARG VITE_API_URL=/
ENV VITE_API_URL=${VITE_API_URL}

# 构建
RUN pnpm build

# ============================================
# Stage 2: Serve
# ============================================
FROM nginx:1.24-alpine

# 安全加固: 移除默认页面
RUN rm -rf /usr/share/nginx/html/*

# 拷贝构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 拷贝 Nginx 配置
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:80/index.html || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### docker/nginx.conf

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # SPA 路由
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反代 (使用 Docker 网络内部域名)
    location /api/ {
        proxy_pass http://backend:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_connect_timeout 60s;
        proxy_send_timeout 600s;
        proxy_read_timeout 600s;
        client_max_body_size 200M;
    }

    # WebSocket 代理
    location /ws/ {
        proxy_pass http://backend:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_vary on;
    gzip_comp_level 6;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript image/svg+xml;
    gzip_static on;
}
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  # 前端
  frontend:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        VITE_API_URL: /
    container_name: prometheus-monitor-frontend
    ports:
      - "80:80"
    depends_on:
      backend:
        condition: service_healthy
    restart: unless-stopped
    networks:
      - prometheus-monitor

  # 后端
  backend:
    build:
      context: ../prometheus_monitor_backend
      dockerfile: Dockerfile
    container_name: prometheus-monitor-backend
    ports:
      - "8080:8080"
    environment:
      - SPRING_PROFILES_ACTIVE=prod
      - SPRING_DATASOURCE_URL=jdbc:mysql://mysql:3306/prometheus_monitor?useSSL=false&allowPublicKeyRetrieval=true
      - SPRING_DATASOURCE_USERNAME=root
      - SPRING_DATASOURCE_PASSWORD=root
    depends_on:
      mysql:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/actuator/health"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s
    restart: unless-stopped
    networks:
      - prometheus-monitor

  # MySQL
  mysql:
    image: mysql:8.0
    container_name: prometheus-monitor-mysql
    ports:
      - "3306:3306"
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: prometheus_monitor
      MYSQL_CHARACTER_SET_SERVER: utf8mb4
      MYSQL_COLLATION_SERVER: utf8mb4_unicode_ci
    volumes:
      - mysql-data:/var/lib/mysql
      - ../prometheus_monitor_backend/src/main/resources/db:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-uroot", "-proot"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 30s
    restart: unless-stopped
    networks:
      - prometheus-monitor

volumes:
  mysql-data:

networks:
  prometheus-monitor:
    driver: bridge
```

### Docker 构建与运行

```bash
# 构建镜像
docker build -t prometheus-monitor-frontend .

# 运行容器
docker run -d \
  --name prometheus-monitor-frontend \
  -p 80:80 \
  prometheus-monitor-frontend

# 使用 docker-compose 启动完整栈
docker-compose up -d

# 查看日志
docker-compose logs -f frontend

# 停止
docker-compose down
```

---

## CI/CD 流水线

### GitHub Actions 示例

在仓库根目录创建 `.github/workflows/deploy.yml`:

```yaml
name: Build & Deploy Frontend

on:
  push:
    branches: [main]
    paths:
      - 'prometheus_monitor/**'
  pull_request:
    branches: [main]
    paths:
      - 'prometheus_monitor/**'

env:
  NODE_VERSION: '20'
  PNPM_VERSION: '9'

jobs:
  # ============================================
  # Job 1: Lint & Type Check
  # ============================================
  lint:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: prometheus_monitor

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
          cache-dependency-path: prometheus_monitor/pnpm-lock.yaml

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: ESLint
        run: pnpm lint

      - name: TypeScript check
        run: npx vue-tsc --noEmit

  # ============================================
  # Job 2: Build
  # ============================================
  build:
    name: Build
    runs-on: ubuntu-latest
    needs: lint
    defaults:
      run:
        working-directory: prometheus_monitor

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
          cache-dependency-path: prometheus_monitor/pnpm-lock.yaml

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build
        env:
          VITE_API_URL: /

      - name: Upload build artifacts
        uses: actions/upload-artifact@v4
        with:
          name: dist
          path: prometheus_monitor/dist/
          retention-days: 7

  # ============================================
  # Job 3: Docker Build & Push
  # ============================================
  docker:
    name: Docker Build & Push
    runs-on: ubuntu-latest
    needs: build
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    defaults:
      run:
        working-directory: prometheus_monitor

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Login to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ secrets.REGISTRY_URL }}
          username: ${{ secrets.REGISTRY_USERNAME }}
          password: ${{ secrets.REGISTRY_PASSWORD }}

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: prometheus_monitor
          push: true
          tags: |
            ${{ secrets.REGISTRY_URL }}/prometheus-monitor-frontend:latest
            ${{ secrets.REGISTRY_URL }}/prometheus-monitor-frontend:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  # ============================================
  # Job 4: Deploy to Server
  # ============================================
  deploy:
    name: Deploy
    runs-on: ubuntu-latest
    needs: docker
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    environment: production

    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: ${{ secrets.DEPLOY_USER }}
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            cd /opt/prometheus-monitor
            docker-compose pull frontend
            docker-compose up -d frontend
            docker image prune -f
            echo "Deployment completed at $(date)"
```

### GitLab CI/CD 示例

```yaml
# .gitlab-ci.yml
stages:
  - lint
  - build
  - docker
  - deploy

variables:
  NODE_IMAGE: node:20-alpine

lint:
  stage: lint
  image: $NODE_IMAGE
  before_script:
    - corepack enable
    - cd prometheus_monitor
    - pnpm install --frozen-lockfile
  script:
    - pnpm lint
    - npx vue-tsc --noEmit
  cache:
    key: pnpm-$CI_COMMIT_REF_SLUG
    paths:
      - prometheus_monitor/node_modules/

build:
  stage: build
  image: $NODE_IMAGE
  before_script:
    - corepack enable
    - cd prometheus_monitor
    - pnpm install --frozen-lockfile
  script:
    - pnpm build
  artifacts:
    paths:
      - prometheus_monitor/dist/
    expire_in: 7 days
  cache:
    key: pnpm-$CI_COMMIT_REF_SLUG
    paths:
      - prometheus_monitor/node_modules/

docker:
  stage: docker
  image: docker:24
  services:
    - docker:24-dind
  script:
    - cd prometheus_monitor
    - docker build -t $CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHA .
    - docker push $CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHA
    - docker tag $CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHA $CI_REGISTRY_IMAGE/frontend:latest
    - docker push $CI_REGISTRY_IMAGE/frontend:latest
  only:
    - main

deploy:
  stage: deploy
  image: alpine:latest
  before_script:
    - apk add --no-cache openssh-client
  script:
    - ssh $DEPLOY_USER@$DEPLOY_HOST "cd /opt/prometheus-monitor && docker-compose pull frontend && docker-compose up -d frontend"
  only:
    - main
  environment:
    name: production
```

---

## 健康检查

### 前端健康检查

前端为纯静态 SPA，健康检查验证 `index.html` 是否可访问：

```bash
# HTTP 检查
curl -f http://localhost:80/index.html

# Docker HEALTHCHECK (已内置于 Dockerfile)
wget -qO- http://localhost:80/index.html
```

### 后端健康检查

```bash
# Spring Boot Actuator
curl -f http://localhost:8080/actuator/health
```

---

## 常见问题

### 1. 开发启动报 "Must set target or forward" 错误

**原因**: `.env.development` 文件缺失或 `VITE_API_PROXY_URL` 为空。

**解决**: 确保 `.env.development` 存在并包含：
```
VITE_API_PROXY_URL = http://localhost:8080
```

### 2. 构建时 TypeScript 类型错误

**解决**: 运行 `npx vue-tsc --noEmit` 查看具体错误，修复后重新构建。

如需跳过类型检查（紧急部署）：
```bash
npx vite build  # 仅构建，不检查类型
```

### 3. Nginx 刷新页面 404

**原因**: SPA 路由需要 fallback 到 `index.html`。

**解决**: Nginx 配置中添加：
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

### 4. WebSocket 连接失败

**原因**: Nginx 未正确配置 WebSocket 代理。

**解决**: 确保 WebSocket location 包含：
```nginx
proxy_http_version 1.1;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

### 5. 软件包上传失败 (413 Request Entity Too Large)

**原因**: Nginx 请求体大小限制。

**解决**:
```nginx
client_max_body_size 200M;
```

### 6. API 请求跨域

**开发环境**: Vite 代理自动处理，无需额外配置。

**生产环境**: 使用 Nginx 反向代理统一域名，避免跨域问题。如确需跨域：
```nginx
add_header Access-Control-Allow-Origin *;
add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS";
add_header Access-Control-Allow-Headers "Authorization, Content-Type";
```

### 7. 部署在子目录下

修改 `.env.production`:
```
VITE_BASE_URL = /admin/
```

Nginx 配置:
```nginx
location /admin/ {
    alias /var/www/prometheus-monitor/dist/;
    try_files $uri $uri/ /admin/index.html;
}
```
