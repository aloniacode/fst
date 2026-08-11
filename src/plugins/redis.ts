import fp from 'fastify-plugin';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';

declare module 'fastify' {
  interface FastifyInstance {
    /** ioredis 客户端，业务代码中通过 fastify.redis 访问 */
    redis: Redis;
  }
}

/**
 * Redis 插件：创建 ioredis 客户端并挂载到 fastify 实例
 * - 启动时即建立连接（生产环境建议配合依赖检查使用）
 * - 连接错误只记录日志不崩溃（redis 断线会自动重连）
 */
export default fp(
  async (fastify) => {
    const redis = new Redis({
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: env.REDIS_PASSWORD || undefined,
      db: env.REDIS_DB,
      maxRetriesPerRequest: 3,
      // 关键：Redis 断开时命令不排队，立即失败（让调用方快速降级，如限流回退内存计数）
      enableOfflineQueue: false,
      enableReadyCheck: true,
      // 断线重连策略：指数退避 1s -> 2s -> 4s ... 上限 30s
      retryStrategy(times: number) {
        return Math.min(times * 1000, 30_000);
      },
    });

    redis.on('error', (err: Error) => {
      fastify.log.error({ err }, 'Redis 连接错误');
    });
    redis.on('ready', () => {
      fastify.log.info('Redis 已连接');
    });
    redis.on('close', () => {
      fastify.log.warn('Redis 连接已关闭');
    });

    fastify.decorate('redis', redis);

    // 优雅关闭：断开 redis 连接
    fastify.addHook('onClose', async () => {
      redis.disconnect();
      fastify.log.info('Redis 连接已断开');
    });
  },
  { name: 'redis' },
);
