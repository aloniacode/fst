import type { FastifyPluginAsync } from 'fastify';
import { sql } from 'drizzle-orm';

/** 给异步检查加超时，避免依赖挂起时探针无响应 */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`${label} 检查超时(${ms}ms)`)), ms);
    }),
  ]);
}

/**
 * 健康检查路由
 * GET /health —— 探活 + 依赖连通性检查（DB / Redis）
 * 适合接入 K8s liveness/readiness 探针
 */
export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get(
    '/health',
    {
      schema: {
        tags: ['system'],
        summary: '健康检查（含 DB / Redis 连通性）',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['ok', 'degraded'] },
              uptime: { type: 'number' },
              timestamp: { type: 'string' },
              checks: {
                type: 'object',
                additionalProperties: { type: 'string', enum: ['up', 'down'] },
              },
            },
          },
          503: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['degraded'] },
              uptime: { type: 'number' },
              timestamp: { type: 'string' },
              checks: {
                type: 'object',
                additionalProperties: { type: 'string', enum: ['up', 'down'] },
              },
            },
          },
        },
      },
    },
    async (_request, reply) => {
      const checks: Record<string, 'up' | 'down'> = {};

      // DB 连通性：SELECT 1（2s 超时）
      try {
        await withTimeout(fastify.db.execute(sql`SELECT 1`), 2000, 'DB');
        checks.db = 'up';
      } catch (err) {
        fastify.log.error({ err }, '健康检查: DB 不可用');
        checks.db = 'down';
      }

      // Redis 连通性：PING（2s 超时）
      try {
        await withTimeout(fastify.redis.ping(), 2000, 'Redis');
        checks.redis = 'up';
      } catch (err) {
        fastify.log.error({ err }, '健康检查: Redis 不可用');
        checks.redis = 'down';
      }

      const healthy = Object.values(checks).every((s) => s === 'up');
      const body = {
        status: healthy ? ('ok' as const) : ('degraded' as const),
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        checks,
      };
      return reply.code(healthy ? 200 : 503).send(body);
    },
  );
};
