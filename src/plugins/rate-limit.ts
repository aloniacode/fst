import fp from 'fastify-plugin';
import rateLimit from '@fastify/rate-limit';
import { env } from '../config/env.js';
import { createDegradedRateLimitStore } from '../utils/rate-limit-store.js';

/**
 * 限流插件（@fastify/rate-limit）
 *
 * - 默认每 IP 每窗口 max 次（RATE_LIMIT_MAX / RATE_LIMIT_WINDOW_MS），超限返回 429
 * - 存储：自定义降级 store —— Redis 可用时跨实例计数（cluster 下全局生效），
 *   Redis 故障时自动回退进程内存计数（fail-open，业务不中断）
 * - 白名单/自定义 key 可按需扩展（如登录接口更严格、内部接口豁免）
 */
export default fp(
  async (fastify) => {
    await fastify.register(rateLimit, {
      max: env.RATE_LIMIT_MAX,
      timeWindow: env.RATE_LIMIT_WINDOW_MS,
      store: createDegradedRateLimitStore(fastify.redis),
      // 429 响应与全局错误格式保持一致
      // 注意：需带 statusCode，因为该对象会被 fastify 作为错误抛出，
      // 由全局错误处理器读取 statusCode 决定响应码
      errorResponseBuilder: (_request, context) => ({
        statusCode: context.statusCode, // 429（封禁时为 403）
        code: 'RATE_LIMIT_EXCEEDED',
        message: `请求过于频繁，请稍后重试（${context.max} 次 / ${context.after}）`,
      }),
    });

    fastify.log.info(
      { max: env.RATE_LIMIT_MAX, windowMs: env.RATE_LIMIT_WINDOW_MS },
      '限流已启用（Redis 优先，故障降级内存）',
    );
  },
  { name: 'rate-limit', dependencies: ['redis'] },
);
