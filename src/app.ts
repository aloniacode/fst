import Fastify, {
  LogController,
  type FastifyError,
  type FastifyInstance,
  type FastifyServerOptions,
} from 'fastify';
import { env } from './config/env.js';
import dbPlugin from './plugins/db.js';
import metricsPlugin from './plugins/metrics.js';
import rateLimitPlugin from './plugins/rate-limit.js';
import redisPlugin from './plugins/redis.js';
import securityPlugin from './plugins/security.js';
import swaggerPlugin from './plugins/swagger.js';
import { healthRoutes } from './routes/health.js';
import { userRoutes } from './routes/users.js';

/**
 * 组装 Fastify 应用（不监听端口，便于测试时注入 options 复用）
 * 生产环境最佳实践：
 * - 结构化日志（pino），敏感字段脱敏（redact）
 * - 请求 ID 贯穿日志（x-request-id）
 * - 全局 404 / 错误处理，统一错误响应格式
 */
export function buildApp(options: FastifyServerOptions = {}): FastifyInstance {
  const app = Fastify({
    // ---- pino 结构化日志 ----
    logger: {
      level: env.LOG_LEVEL,
      // 日志脱敏：避免把敏感信息写入日志
      redact: ['req.headers.authorization', 'req.headers.cookie', 'req.headers["x-api-key"]'],
      // 开发环境美化输出；生产环境输出 JSON 便于采集（ELK / Loki 等）
      transport:
        env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: { translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
            }
          : undefined,
    },
    // ---- 安全与性能 ----
    trustProxy: env.NODE_ENV === 'production', // 生产环境位于反向代理/网关之后
    bodyLimit: 1 * 1024 * 1024, // 请求体上限 1MB
    requestIdHeader: 'x-request-id', // 透传上游请求 ID，方便全链路追踪
    // ---- 网络超时（显式配置，生产建议按网关/反代对齐调整） ----
    connectionTimeout: 10_000, // TCP 建连超时（ms），防止慢连接耗尽资源
    keepAliveTimeout: 61_000, // keep-alive 空闲超时（ms），略大于反代（Nginx 默认 60s）
    requestTimeout: 30_000, // 请求超时（ms，含 body 读取），防止慢请求占用
    logController: new LogController({
      requestIdLogLabel: 'requestId',
      disableRequestLogging: false, // 保留默认请求日志（含耗时）
    }),
    ...options,
  });

  // ---- 插件注册（顺序：安全 -> 数据 -> 限流 -> 文档 -> 指标） ----
  void app.register(securityPlugin);
  void app.register(dbPlugin);
  void app.register(redisPlugin);
  void app.register(rateLimitPlugin); // 依赖 redis（跨实例限流）
  void app.register(swaggerPlugin);
  void app.register(metricsPlugin);

  // ---- 路由 ----
  void app.register(healthRoutes);
  void app.register(userRoutes, { prefix: '/api/users' });

  // ---- 404 统一响应 ----
  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      code: 'NOT_FOUND',
      message: `接口不存在: ${request.method} ${request.url}`,
    });
  });

  // ---- 全局错误处理：统一响应格式 + 记录日志 ----
  app.setErrorHandler((error, request, reply) => {
    const fastifyError = error as FastifyError;

    const statusCode = fastifyError.statusCode ?? 500;
    // 5xx 记录 error 级日志；4xx（如 429 限流）为预期行为，记录 warn 即可
    if (statusCode >= 500) {
      request.log.error({ err: error }, '请求处理失败');
    } else {
      request.log.warn({ err: error }, '请求被拒绝');
    }

    // 5xx 不向客户端暴露内部细节，仅记录日志
    const message = statusCode >= 500 ? '服务器内部错误' : fastifyError.message;
    reply.code(statusCode).send({
      code: fastifyError.code ?? 'INTERNAL_ERROR',
      message,
    });
  });

  return app;
}
