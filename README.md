# Fastify Web 后端服务模板

统一技术栈、开箱即用的 Node.js 后端服务模板，面向生产环境设计。

<p>
  <img alt="Node" src="https://img.shields.io/badge/Node-%3E%3D20-339933?logo=nodedotjs&logoColor=white" />
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-%3E%3D9-F69220?logo=pnpm&logoColor=white" />
  <img alt="Fastify" src="https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue" />
</p>

**技术栈**：Fastify 5 · TypeScript 6 · Pino 10 · Zod 4 · Drizzle ORM 0.45（MySQL 8）· ioredis 6（Redis 7）· @fastify/swagger 9 · fastify-metrics · @fastify/rate-limit
**包管理器**：pnpm（`packageManager` 已固定）

## ✨ 特性

| 能力 | 说明 |
| --- | --- |
| 🚀 类型安全 | 全链路 TypeScript strict；zod 校验环境变量与请求 DTO（schema 即类型） |
| 🗄️ 数据层 | Drizzle ORM + mysql2 连接池，迁移生成/应用开箱即用（`drizzle-kit`） |
| 🧱 缓存 | ioredis 客户端，指数退避重连，断线不崩溃 |
| 📄 API 文档 | 路由 schema 自动生成 OpenAPI 3 文档（`/docs` Swagger UI） |
| 🛡️ 安全 | helmet 响应头、CORS、日志敏感字段脱敏、非 root 容器运行 |
| 🚦 限流 | @fastify/rate-limit，Redis 跨实例计数，故障自动降级内存（fail-open） |
| 📊 可观测性 | pino 结构化日志（JSON）、`x-request-id` 全链路透传、健康检查探针、Prometheus 指标（`/metrics`） |
| 🕊️ 优雅关闭 | SIGTERM/SIGINT → 停止接收新请求 → 等待在途请求 → 关闭连接池 → 超时兜底 |
| ⚙️ 进程管理 | 内置 PM2 cluster 配置（多核利用、零停机 reload） |
| 🧪 单元测试 | Vitest 开箱即用（`app.inject()` 全栈测试，无需真实端口/依赖） |
| 📐 代码规范 | ESLint 9+ flat config + Prettier（`pnpm lint` / `pnpm format`） |

## 📁 目录结构

```
fst/
├── src/
│   ├── config/
│   │   └── env.ts              # zod 环境变量校验（启动 fail-fast）
│   ├── db/
│   │   ├── schema.ts           # Drizzle 表定义（示例 users 表）
│   │   └── client.ts           # mysql2 连接池 + drizzle 实例
│   ├── plugins/
│   │   ├── db.ts               # 挂载 fastify.db（onClose 关闭连接池）
│   │   ├── redis.ts            # 挂载 fastify.redis（onClose 断开连接）
│   │   ├── rate-limit.ts       # 限流（Redis 优先，故障降级内存）
│   │   ├── metrics.ts          # /metrics Prometheus 指标
│   │   ├── swagger.ts          # /docs Swagger UI（可开关）
│   │   └── security.ts         # helmet + cors
│   ├── routes/
│   │   ├── health.ts           # GET /health 依赖连通性探针
│   │   └── users.ts            # 示例 CRUD（zod 校验 + drizzle 操作）
│   ├── utils/
│   │   ├── validation.ts       # zod 请求解析工具
│   │   └── rate-limit-store.ts # 降级限流存储（Redis 故障回退内存）
│   ├── app.ts                  # buildApp()：组装插件/路由/错误处理
│   ├── app.test.ts             # Vitest 示例测试（app.inject 全栈）
│   └── server.ts               # 启动入口 + 优雅关闭
├── drizzle/                    # drizzle-kit 生成的迁移文件
├── vitest.config.ts            # Vitest 配置（含测试环境变量注入）
├── eslint.config.js            # ESLint flat config（TS + Prettier 兼容）
├── .prettierrc.json            # Prettier 配置
├── tsconfig.build.json         # 生产构建配置（排除 *.test.ts）
├── docker-compose.yml          # 本地 MySQL + Redis
├── Dockerfile                  # pnpm 多阶段构建，非 root 运行
├── drizzle.config.ts           # drizzle-kit 配置
├── ecosystem.config.cjs        # PM2 cluster 进程配置
├── pnpm-workspace.yaml         # pnpm 构建脚本白名单
└── .env.example                # 环境变量模板
```

## 🚀 快速开始

**前置要求**：Node.js ≥ 20、pnpm ≥ 9（建议 11+，`corepack enable` 或独立安装均可）、Docker（可选，用于本地依赖）

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地 MySQL + Redis（若本机已有可跳过）
pnpm docker:up

# 3. 配置环境变量
cp .env.example .env

# 4. 初始化数据库表结构（首次）
pnpm db:generate && pnpm db:migrate

# 5. 启动开发服务（tsx watch 热重载）
pnpm dev
```

服务启动后：

| 地址 | 说明 |
| --- | --- |
| `http://localhost:3000/health` | 健康检查（含 DB / Redis 连通性） |
| `http://localhost:3000/docs` | Swagger UI 文档（`/docs/json` 为 OpenAPI 原始 JSON） |
| `http://localhost:3000/metrics` | Prometheus 指标（供监控系统拉取） |
| `http://localhost:3000/api/users` | 示例 CRUD 接口 |

## 🧪 API 示例（users CRUD）

```bash
# 创建用户 → 201
curl -X POST http://localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"张三","email":"zhangsan@example.com"}'

# 用户列表（分页）→ 200
curl 'http://localhost:3000/api/users?page=1&pageSize=20'

# 用户详情 → 200 / 404
curl http://localhost:3000/api/users/1

# 更新用户 → 200（email 冲突返回 409）
curl -X PUT http://localhost:3000/api/users/1 \
  -H 'Content-Type: application/json' \
  -d '{"name":"李四"}'

# 删除用户 → 200
curl -X DELETE http://localhost:3000/api/users/1
```

**统一响应格式**：成功返回数据本身；失败统一为 `{ code, message, issues? }`，如：

```json
{
  "code": "VALIDATION_ERROR",
  "message": "请求体校验失败",
  "issues": [{ "path": "email", "message": "邮箱格式不正确" }]
}
```

## 📦 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 开发模式（tsx watch 热重载） |
| `pnpm build` | 生产构建（tsc 编译到 `dist/`） |
| `pnpm start` | 运行编译产物（`node dist/server.js`） |
| `pnpm typecheck` | 仅类型检查 |
| `pnpm test` | 运行测试（Vitest） |
| `pnpm test:watch` | 监听模式运行测试 |
| `pnpm test:coverage` | 运行测试并生成覆盖率报告（`coverage/`） |
| `pnpm lint` / `pnpm lint:fix` | ESLint 检查 / 自动修复 |
| `pnpm format` / `pnpm format:check` | Prettier 格式化 / 检查 |
| `pnpm db:generate` | 生成迁移 SQL 到 `drizzle/` |
| `pnpm db:migrate` | 应用迁移到数据库 |
| `pnpm db:studio` | Drizzle Studio 可视化面板 |
| `pnpm docker:up` / `docker:down` | 启动 / 停止本地 MySQL + Redis |
| `pnpm pm2:start` / `pm2:reload` / `pm2:stop` | PM2 启动 / 零停机重载 / 停止 |
| `pnpm pm2:logs` / `pm2:status` | PM2 日志 / 状态 |

## 🧪 单元测试（Vitest）

模板默认集成 **Vitest 4**，示例测试见 `src/app.test.ts`（5 个用例，全部通过）。

```bash
pnpm test            # 单次运行
pnpm test:watch      # 监听模式
pnpm test:coverage   # 覆盖率报告（v8 provider，输出到 coverage/）
```

**设计要点**

- **零外部依赖**：通过 fastify `app.inject()` 走完整路由栈（插件 → 校验 → 错误处理），不监听端口、不需要 MySQL/Redis（依赖不可用仅降级，测试据此断言 `/health` 返回 `degraded`）。
- **环境变量注入**：`vitest.config.ts` 在测试前注入 `MYSQL_DATABASE`/`NODE_ENV` 等（`src/config/env.ts` 模块加载时即校验）。
- **构建隔离**：`tsconfig.build.json` 排除 `*.test.ts`，生产构建产物不含测试代码（`pnpm build` 已切换）。
- **扩展测试**：在 `src/` 下新建 `*.test.ts` 即可被自动收集；也可在 `test/` 目录组织，调整 `vitest.config.ts` 的 `include`。

## 🔧 环境变量

所有环境变量通过 `src/config/env.ts` 的 zod schema 校验，**缺失或非法时启动即失败**。完整清单见 `.env.example`：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` / `test` / `production` |
| `HOST` / `PORT` | `0.0.0.0` / `3000` | 监听地址 |
| `LOG_LEVEL` | `info` | pino 日志级别 |
| `MYSQL_HOST` / `MYSQL_PORT` | `127.0.0.1` / `3306` | MySQL 连接 |
| `MYSQL_USER` / `MYSQL_PASSWORD` | `root` / 空 | MySQL 凭据 |
| `MYSQL_DATABASE` | **必填** | 数据库名 |
| `MYSQL_POOL_MAX` | `10` | 连接池上限（生产建议 10~20） |
| `REDIS_HOST` / `REDIS_PORT` | `127.0.0.1` / `6379` | Redis 连接 |
| `REDIS_PASSWORD` / `REDIS_DB` | 空 / `0` | Redis 凭据与库 |
| `SWAGGER_ENABLED` | `true` | 生产环境建议关闭 |
| `SHUTDOWN_TIMEOUT_MS` | `10000` | 优雅关闭超时（pm2 `kill_timeout` 需 ≥ 该值） |
| `RATE_LIMIT_MAX` | `100` | 每 IP 每窗口最大请求数（限流） |
| `RATE_LIMIT_WINDOW_MS` | `60000` | 限流窗口（毫秒） |
| `METRICS_ENABLED` | `true` | Prometheus 指标开关（`GET /metrics`） |

## 🛡️ 生产环境最佳实践（已内置）

1. **优雅关闭**：`server.ts` 监听 `SIGTERM`/`SIGINT`，经 `app.close()` 停止接收新请求、等待在途请求完成、触发各插件 `onClose`（MySQL 池关闭、Redis 断开），超时由 `SHUTDOWN_TIMEOUT_MS` 兜底强制退出，防重复触发。
2. **结构化日志**：pino 输出 JSON（开发环境 `pino-pretty` 美化）；`Authorization`/`Cookie`/`x-api-key` 等敏感字段 redact 脱敏；请求 ID 透传 `x-request-id`，全链路可追踪。
3. **健康探针**：`GET /health` 实测 DB `SELECT 1` 与 Redis `PING`（各 2s 超时），依赖故障返回 503 `degraded`，可直接接入 K8s liveness/readiness。
4. **统一错误格式**：全局错误处理器与 404 处理器统一返回 `{ code, message }`，5xx 不泄漏内部细节。
5. **启动即校验**：环境变量经 zod 校验，配置错误启动即失败，避免带病上线。
6. **安全基线**：helmet 响应头、CORS 白名单（生产建议配置具体域名）、`trustProxy` 生产开启、非 root 容器用户、`STOPSIGNAL SIGTERM`。
7. **校验分工**：路由请求校验用 zod（DTO 即类型，可组合复用）；Swagger 文档由 fastify 路由 schema（JSON Schema）自动生成，互不干扰。
8. **显式超时**：`app.ts` 显式配置 `connectionTimeout`（TCP 建连 10s）、`keepAliveTimeout`（61s，略大于反代）、`requestTimeout`（请求 30s），防止慢连接/慢请求耗尽资源。
9. **限流防护**：`@fastify/rate-limit` 基于 Redis 跨实例计数；**Redis 故障时自动降级进程内存计数（fail-open）**，限流能力短暂降级但不影响业务。
10. **监控指标**：`fastify-metrics` 暴露 `GET /metrics`（进程、HTTP 请求数/延迟等 Prometheus 指标），生产接入 Prometheus + Grafana + 告警。
11. **代码规范**：ESLint flat config + Prettier 统一风格；`pnpm lint`、`pnpm format` 纳入提交前检查（建议配合 husky + lint-staged）。

## 🎯 开发最佳实践：复杂计算与共享状态

> 面向「事件循环不被阻塞」与「多进程/多实例数据一致性」两个核心问题。模板已内置 Redis 与 MySQL，下述模式可直接落地。

### 1️⃣ 避免复杂计算阻塞事件循环

Node.js 是**单线程事件循环**：任何同步的 CPU 密集操作（大数组排序、复杂 JSON、加密、正则回溯）都会**卡住所有请求**。判断依据：单个请求耗时的 99% 若都花在同步计算上，就该改造。

**红线清单（避免同步执行）**

- ❌ 同步 `JSON.parse`/`JSON.stringify` 超大对象（改用流式或 `stream-json`）
- ❌ 危险正则的线性回溯（如嵌套 `(a+)+$`，防 ReDoS）
- ❌ 长时间同步循环 / 深度递归
- ❌ 在请求处理器里做批量数据处理（导入、导出、重算）

**处理策略（按计算量递增）**

| 场景 | 方案 |
| --- | --- |
| 轻量（<5ms/批） | 分批处理 + `setImmediate` 让出事件循环 |
| 中等（5~500ms） | `worker_threads` 线程池（推荐 **piscina**） |
| 重量（>500ms / 高频） | 独立 worker 服务 + 消息队列（Redis Stream / BullMQ） |

**分批让出事件循环**（模板可直接复用）：

```ts
/** 分批处理大数组，每批之间让出事件循环，避免长时间阻塞 */
export async function processInChunks<T, R>(
  items: T[],
  handler: (item: T) => Promise<R>,
  chunkSize = 100,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    results.push(...(await Promise.all(chunk.map(handler))));
    await new Promise((resolve) => setImmediate(resolve)); // 让出事件循环
  }
  return results;
}
```

**worker_threads 线程池**（CPU 密集任务，生产推荐 `pnpm add piscina` 自动复用线程）：

```ts
// cpu-heavy.ts —— worker 文件（独立线程中执行）
import { parentPort, workerData } from 'node:worker_threads';
const result = heavyComputation(workerData); // CPU 密集计算
parentPort!.postMessage(result);

// 调用方：单次任务创建 worker；高频场景改用 piscina 线程池避免频繁创建开销
import { Worker } from 'node:worker_threads';
export function runHeavyTask(payload: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./cpu-heavy.ts', import.meta.url), { workerData: payload });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) reject(new Error(`worker 异常退出（code=${code}）`));
    });
  });
}
```

> 注：worker 文件在开发（tsx）与生产（tsc 编译后）均可加载；若使用 piscina，worker 文件导出处理函数即可，线程池自动复用。

**定位阻塞点**：`node --cpu-prof dist/server.js` 跑一段时间后用 Chrome DevTools 分析火焰图；或接入事件循环延迟监控（如 `@fastify/metrics` / clinic.js）。

### 2️⃣ 跨线程/跨实例数据访问

**核心事实**：PM2 cluster 的每个 worker、多副本部署的每个实例，都是**独立进程、不共享内存**——进程内变量、内存缓存、单机定时器在 worker 之间互不可见。

**共享状态一律外置**：

| 数据 | 存储位置 | 说明 |
| --- | --- | --- |
| 会话/登录态 | Redis（或 JWT 无状态） | 进程内存 session 在多实例下会丢 |
| 热点数据缓存 | Redis `GET/SET EX` | 见下方缓存模式 |
| 计数/限流 | Redis `INCR + EXPIRE` | 跨实例计数 |
| 互斥/任务调度 | Redis 分布式锁 `SET NX PX` | 见下方锁模式 |
| 持久化数据 | MySQL（模板已集成） | 最终一致性的权威来源 |
| 跨实例通知 | Redis `PUBLISH/SUBSCRIBE` | 如刷新缓存事件 |

**Redis 缓存模式**（防穿透：空值也缓存短 TTL）：

```ts
async function getUserCached(id: number) {
  const key = `user:${id}`;
  const cached = await fastify.redis.get(key);
  if (cached) return JSON.parse(cached);

  const [user] = await fastify.db.select().from(users).where(eq(users.id, id)).limit(1);
  await fastify.redis.set(key, JSON.stringify(user), 'EX', 300); // 5 分钟
  return user ?? null;
}
```

**Redis 分布式锁**（跨实例互斥，如定时任务/幂等处理）：

```ts
/** SET NX PX + Lua 校验释放：保证同一时刻只有一个实例执行 task */
export async function withDistributedLock<T>(
  fastify: FastifyInstance,
  key: string,
  ttlMs: number,
  task: () => Promise<T>,
): Promise<T | null> {
  const lockKey = `lock:${key}`;
  const token = crypto.randomUUID();
  const acquired = await fastify.redis.set(lockKey, token, 'PX', ttlMs, 'NX');
  if (!acquired) return null; // 其他实例持有锁

  try {
    return await task();
  } finally {
    // Lua 原子释放：仅当 token 匹配时删除，防止误删他人锁（锁过期后）
    const script = `
      if redis.call('get', KEYS[1]) == ARGV[1] then
        return redis.call('del', KEYS[1])
      else
        return 0
      end`;
    await fastify.redis.eval(script, 1, lockKey, token);
  }
}
```

**典型陷阱**

1. **定时任务重复执行**：PM2 cluster 下每个 worker 都会跑 `setInterval` → 任务内必须用分布式锁（或单独部署调度服务）。
2. **进程内存缓存不一致**：多实例各自缓存，数据更新后互相看不见 → 缓存外置 Redis + 更新时主动失效（`DEL` 或 `PUBLISH` 通知）。
3. **内存队列丢数据**：进程重启即丢 → 用 Redis List/Stream 做持久化队列。
4. **PM2 reload 状态丢失**：`pm2 reload` 会逐个重启 worker，任何依赖进程内存的状态都会短暂丢失 → 无状态化设计。
5. **连接数叠加**：实例数 × `MYSQL_POOL_MAX` 为 MySQL 总连接数，多实例部署需相应调小连接池或提升 MySQL 上限。

**设计原则**：业务代码遵循「无状态 + 幂等」——请求间不依赖进程内存；写操作可重入；状态只存在于 Redis / MySQL。这样任意扩容缩容、任意实例重启都不影响正确性。

## 🚀 部署

### 方式一：PM2 cluster（裸机 / VM）

多核利用 + 崩溃自愈 + 零停机重载，配置见 `ecosystem.config.cjs`：

```bash
pnpm add -g pm2    # 全局安装 pm2（一次性）
pnpm build && pnpm pm2:start   # 构建并启动
pnpm pm2:reload                # 发版零停机重载
pnpm pm2:logs                  # 查看日志
```

注意事项：

1. **cluster 模式仅支持 Linux/macOS**（pm2 限制）。Windows 本地开发请将 `ecosystem.config.cjs` 中 `exec_mode` 改为 `fork`，或直接 `pnpm dev`。
2. **连接数叠加**：`instances: 'max'` 时，worker 数 × `MYSQL_POOL_MAX` 为实际 MySQL 连接数（如 4 核 × 10 = 40 连接），按实例规模调整连接池上限。
3. **kill_timeout 已对齐**：配置 15s ≥ `SHUTDOWN_TIMEOUT_MS`（10s），保证 pm2 等待应用完成优雅关闭后再强杀。
4. **日志轮转**：pino JSON 输出到 stdout 由 pm2 收集；长时间运行建议安装 `pm2-logrotate`。

### 方式二：Docker（多阶段构建）

```bash
# 构建镜像（pnpm corepack + 三段式：build / prod-deps / runner）
docker build -t fastify-template .

# 运行（通过 -e 注入环境变量，或使用你的编排平台）
docker run -d --name fst \
  -e NODE_ENV=production \
  -e MYSQL_DATABASE=your_db \
  -e MYSQL_PASSWORD=your_pass \
  -p 3000:3000 \
  fastify-template
```

### 方式三：Kubernetes / 容器编排

容器环境**无需 pm2**：直接用 `node dist/server.js`，由编排平台负责副本数、滚动更新与存活/就绪探针（`/health` 已就绪）。

## 🧩 扩展指南

- **新增路由**：在 `src/routes/` 下新建文件导出 `FastifyPluginAsync`，在 `app.ts` 中 `register` 并指定 `prefix`。
- **新增插件**：在 `src/plugins/` 下新建，用 `fastify-plugin` 包装（跳过封装边界），需要关闭资源时添加 `onClose` 钩子。
- **新增表**：在 `src/db/schema.ts` 定义后执行 `pnpm db:generate && pnpm db:migrate`。
- **单元测试**：已内置 Vitest 4（见「🧪 单元测试」章节）；`buildApp()` 设计为不绑定端口，天然适配 `app.inject()` 测试。

**认证/授权（JWT）扩展说明**：模板暂未接入鉴权，但已预留扩展点，接入只需三步：

1. 安装：`pnpm add @fastify/jwt`（或 `@fastify/auth` + `@fastify/jwt` 组合）。
2. 在 `src/plugins/` 新建 auth 插件：`fastify.register(jwt, { secret: env.JWT_SECRET })`，注册顺序放在路由之前；`env.ts` 增加 `JWT_SECRET`（valibot/zod 校验）与 `JWT_EXPIRES_IN` 配置。
3. 定义全局 `onRequest`/`preHandler` 钩子校验 `Authorization: Bearer`（`request.jwtVerify()`），或按路由分组（插件注册的 `{ prefix }` 作用域）局部开启；Swagger 的 `bearerAuth` 安全方案已就绪，配合 `@fastify/swagger` 可在 `/docs` 中直接"Authorize"调试。

> 限流已按 IP 生效；接入鉴权后如需按用户维度限流，可将 `rate-limit.ts` 的 `keyGenerator` 改为从 token 中取用户 ID。

## 🔀 切换指南

> 以下为可选迁移路径。模板默认技术栈为 **MySQL + zod**，按需迁移时参考本节对照改造。

### 🗄️ 切换数据库到 PostgreSQL

涉及 4 个文件：`src/db/schema.ts`、`src/db/client.ts`、`drizzle.config.ts`、`src/config/env.ts`（路由代码基本无需改动，因为已统一走 `fastify.db` 且查询先查后改，与方言无关）。

**1. 替换依赖**

```bash
pnpm remove mysql2
pnpm add drizzle-orm pg
pnpm add -D @types/pg
```

**2. `src/db/schema.ts`**：`mysql-core` → `pg-core`

```ts
// 之前（mysql-core）
import { index, int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';
export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  // ...
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

// 之后（pg-core）
import { index, pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core';
export const users = pgTable('users', {
  id: serial('id').primaryKey(),                       // 自增主键
  // ...
  updatedAt: timestamp('updated_at').defaultNow().notNull(), // ⚠️ pg 无 onUpdateNow，需在应用层更新
});
```

**3. `src/db/client.ts`**：驱动从 `mysql2/promise` 换为 `pg` 的 `Pool`

```ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export const pgPool = new Pool({
  host: env.PG_HOST,
  port: env.PG_PORT,
  user: env.PG_USER,
  password: env.PG_PASSWORD,
  database: env.PG_DATABASE,
  max: env.PG_POOL_MAX,               // ⚠️ pg 用 max 代替 connectionLimit
  connectionTimeoutMillis: 3000,      // ⚠️ pg 用 connectionTimeoutMillis 代替 connectTimeout
});
export const db = drizzle(pgPool, { schema, logger: env.NODE_ENV === 'development' });
```

**4. `drizzle.config.ts`**：`dialect` 改为 `postgresql`，连接信息建议收敛为 `DATABASE_URL`

```ts
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:5432/fastify_template',
  },
});
```

**5. 环境变量**：建议将 `MYSQL_*` 重命名为 `PG_*` 或改用 `DATABASE_URL`，并同步更新 `src/config/env.ts`（zod schema）与 `.env.example`。

**⚠️ 其他差异**

| 项 | MySQL | PostgreSQL |
| --- | --- | --- |
| 驱动选项 | `connectionLimit` / `connectTimeout` | `max` / `connectionTimeoutMillis` |
| 自增主键 | `int().autoincrement()` | `serial()` 或 `integer().generatedAlwaysAsIdentity()` |
| 自动更新时间 | `timestamp().onUpdateNow()` | 无内置，应用层 `set` |
| insert 取回主键 | `.insert().$returningId()` | `.insert().returning({ id: users.id })` |
| 迁移文件 | 已有 mysql 迁移 | 切换后建议清空 `drizzle/` 重新 `pnpm db:generate` |
| docker-compose | `mysql:8.4` | 替换为 `postgres:16-alpine` |

### ✅ 校验库切换回 Valibot

模板默认用 **zod** 做环境变量与请求 DTO 校验。若团队偏好 valibot（体积更小、性能接近），可按本节切换。涉及 4 个文件：`src/config/env.ts`、`src/utils/validation.ts`、`src/routes/users.ts`、`package.json`。

**1. 替换依赖**

```bash
pnpm remove zod
pnpm add valibot
```

**2. `src/utils/validation.ts`**：解析工具改为 valibot 泛型 schema（`parse()` 的返回值结构保持不变，路由代码无需改动）

```ts
import * as v from 'valibot';
import type { GenericSchema } from 'valibot';

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; issues: { path: string; message: string }[] };

export function parse<TInput, TOutput>(
  schema: GenericSchema<TInput, TOutput>,
  input: unknown,
): ParseResult<TOutput> {
  const result = v.safeParse(schema, input);
  if (result.success) return { ok: true, data: result.output };
  return {
    ok: false,
    issues: result.issues.map((i) => ({
      path: i.path?.map((p) => String(p.key)).join('.') ?? '',
      message: i.message,
    })),
  };
}
```

**3. `src/config/env.ts`**：schema 语法对照

```ts
// 之前（zod）
NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
PORT: z.coerce.number().int().min(1).max(65535).default(3000),
SWAGGER_ENABLED: z.string().transform((s) => s === 'true' || s === '1').default('true'),

// 之后（valibot）
NODE_ENV: v.optional(v.picklist(['development', 'test', 'production']), 'development'),
PORT: v.optional(v.pipe(v.string(), v.transform(Number), v.integer(), v.minValue(1), v.maxValue(65535)), '3000'),
SWAGGER_ENABLED: v.optional(v.pipe(v.string(), v.transform((s) => s === 'true' || s === '1')), 'true'),
```

解析入口：`EnvSchema.safeParse(process.env)` → `v.safeParse(schema, process.env)`，失败分支取 `result.issues`（`i.path.map(p => String(p.key))` 替代 `i.path.join('.')`）。

**4. `src/routes/users.ts`**：DTO 定义语法对照

```ts
// 之前（zod）
const CreateUserBody = z.object({
  name: z.string().trim().min(1, '用户名不能为空').max(64, '用户名不能超过 64 个字符'),
  email: z.string().trim().email('邮箱格式不正确').max(255, '邮箱不能超过 255 个字符'),
});
const IdParam = z.string().regex(/^\d+$/, 'id 必须为正整数').transform(Number);

// 之后（valibot）
const CreateUserBody = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1, '用户名不能为空'), v.maxLength(64, '用户名不能超过 64 个字符')),
  email: v.pipe(v.string(), v.trim(), v.email('邮箱格式不正确'), v.maxLength(255, '邮箱不能超过 255 个字符')),
});
const IdParam = v.pipe(v.string(), v.regex(/^\d+$/, 'id 必须为正整数'), v.transform(Number));
```

分页参数对应写法：

```ts
const ListQuery = v.object({
  page: v.optional(v.pipe(v.string(), v.transform(Number), v.integer(), v.minValue(1)), '1'),
  pageSize: v.optional(
    v.pipe(v.string(), v.transform(Number), v.integer(), v.minValue(1), v.maxValue(100)),
    '20',
  ),
});
```

**常用 API 对照表**

| 场景 | zod | valibot |
| --- | --- | --- |
| 对象 schema | `z.object({...})` | `v.object({...})` |
| 枚举 | `z.enum([...])` | `v.picklist([...])` |
| 可选字段 | `schema.optional()` | `v.optional(schema)` |
| 字符串转数字 | `z.coerce.number()` | `v.pipe(v.string(), v.transform(Number))` |
| 类型推断 | `z.infer<typeof S>` | `v.InferOutput<typeof S>` |
| 安全解析 | `schema.safeParse(input)` | `v.safeParse(schema, input)` |

**⚠️ 注意**：`parse()` 工具的输出结构 `{ ok, data | issues }` 保持不变，因此 `src/routes/users.ts` 中各 handler 的校验逻辑（`if (!parsed.ok) return reply.code(400)...`）**无需改动**，只替换 DTO 定义即可。

## 🧭 待办与路线图

当前模板的可上线度约 80%。以下为尚未落地、按优先级排序的增强项（随业务接入按需实施）：

| 优先级 | 事项 | 说明 |
| --- | --- | --- |
| P0 | 真实环境联调 | ⚠️ **最高优先**：users CRUD 的 DB 读写、迁移、事务尚未在真实 MySQL/Redis 上跑通，上线前必须 `docker compose up` + `db:migrate` 完整验证 |
| P0 | 认证/授权 | 暂缓接入，扩展步骤见「🧩 扩展指南」；接入 `@fastify/jwt` + 用户体系 + 路由守卫 |
| P0 | CI/CD | 暂缓接入；上线前建议补 GitHub Actions 流水线（typecheck → lint → test → build → Docker 构建推送 → 部署） |
| P1 | 集成测试 | 真实依赖下的 CRUD/迁移测试 + 覆盖率门槛（如 ≥80%），当前示例测试以应用层为主 |
| P1 | 分布式追踪 | OpenTelemetry 接入（`x-request-id` 已就绪，可扩展为 trace-id） |
| P1 | K8s 部署清单 | Deployment/Service/探针/HPA 示例 YAML |
| P1 | 日志采集 | pino JSON 已输出 stdout，接入 Loki/ELK 即可（PM2 场景建议 `pm2-logrotate`） |
| P2 | 缓存抽象层 | 缓存穿透/雪崩防护落地为可复用代码（当前最佳实践章节提供模式） |
| P2 | 任务队列 | 重计算/异步任务建议 BullMQ（Redis Stream 存储） |
| P2 | 压测基线 | autocannon 压测报告 + 容量规划 |

> 说明：JWT 与 CI/CD 为**有意暂缓**（避免模板强绑定特定方案），扩展点均已预留。

## ❓ FAQ

**Q：本地没有 Docker，如何调试？**
服务无需 MySQL/Redis 也可启动（依赖故障仅降级，不崩溃），`/health` 会如实报告 `down`；完整联调请用 `pnpm docker:up` 或指向已有实例。

**Q：pnpm 安装时提示忽略构建脚本？**
pnpm 11 默认拦截依赖的 postinstall，模板已在 `pnpm-workspace.yaml` 放行 `esbuild`（tsx/drizzle-kit 需要）；新增依赖若需要构建脚本，在该文件 `allowBuilds` 下追加。

**Q：Windows 上 pm2 cluster 报错？**
pm2 cluster 仅支持 Linux/macOS，Windows 将 `exec_mode` 改为 `fork`。

**Q：为什么 TypeScript 锁定 6.0.3 而不是最新版？**
typescript-eslint（ESLint 的 TS 解析器）目前仅支持 `<6.1.0`，尚未跟进 TS 7。为启用 ESLint 类型检查，模板将 `typescript` 锁定为 `6.0.3`（对项目代码无影响）；待生态支持后升级即可。

## 📄 License

MIT
