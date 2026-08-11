# ---- 基础镜像：启用 pnpm（corepack） ----
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# ---- 构建阶段：安装全量依赖 + 编译 ----
FROM base AS build
WORKDIR /app

# 先复制依赖清单，利用 Docker 层缓存
# 注：使用普通 install（不用 --frozen-lockfile），以便在 lockfile 未含最新 devDependencies 时自动补齐
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install

COPY tsconfig.json ./
COPY tsconfig.build.json ./
COPY src ./src
RUN pnpm build

# ---- 生产依赖阶段：仅安装运行时依赖 ----
FROM base AS prod-deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod

# ---- 运行阶段：仅保留生产依赖与编译产物 ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

# 非 root 运行（生产安全实践）
USER node
EXPOSE 3000

# 优雅关闭：Docker stop 时向容器发送 SIGTERM，由 server.ts 处理
STOPSIGNAL SIGTERM

CMD ["node", "dist/server.js"]
