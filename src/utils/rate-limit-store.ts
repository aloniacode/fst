import type { FastifyRateLimitStore, FastifyRateLimitStoreCtor } from '@fastify/rate-limit';
import type { Redis } from 'ioredis';

/**
 * 降级限流存储（fail-open）
 *
 * 策略：
 * - Redis 可用：跨实例计数（INCR + EXPIRE NX），PM2 cluster / 多实例下全局生效
 * - Redis 故障：回退进程内存计数（限流精度短暂降级，但业务不受影响）
 *
 * 前提：ioredis 需配置 enableOfflineQueue: false（见 plugins/redis.ts），
 * 否则 Redis 断开时命令会排队挂起，无法快速触发降级。
 */
export function createDegradedRateLimitStore(redis: Redis): FastifyRateLimitStoreCtor {
  return class DegradedStore implements FastifyRateLimitStore {
    /** Redis 客户端（由闭包注入，rate-limit 的 store 构造器不传依赖） */
    private readonly redisClient: Redis = redis;

    /** 内存计数兜底：key -> { 计数, 过期时间戳 }，窗口过期条目惰性清理 */
    private memory = new Map<string, { count: number; expiresAt: number }>();

    incr(
      key: string,
      callback: (error: Error | null, result?: { current: number; ttl: number }) => void,
      timeWindow: number,
    ): void {
      const ttlSeconds = Math.max(1, Math.ceil(timeWindow / 1000));

      this.redisClient
        .multi()
        .incr(key)
        .expire(key, ttlSeconds, 'NX')
        .exec()
        .then(async (results: [Error | null, unknown][] | null) => {
          // Redis 断开时 exec 可能 resolve 空结果/命令级错误，同样视为不可用 -> 降级
          const first = results?.[0] as [Error | null, unknown] | undefined;
          if (!first || first[0]) {
            this.memoryIncr(key, timeWindow, callback);
            return;
          }
          const current = Number(first[1] ?? 0);
          const ttl = await this.redisClient.ttl(key);
          callback(null, { current, ttl: ttl * 1000 });
        })
        .catch(() => {
          // Redis 故障 -> 回退内存计数（fail-open）
          this.memoryIncr(key, timeWindow, callback);
        });
    }

    child(): FastifyRateLimitStore {
      return this;
    }

    private memoryIncr(
      key: string,
      timeWindow: number,
      callback: (error: Error | null, result?: { current: number; ttl: number }) => void,
    ): void {
      const now = Date.now();
      const entry = this.memory.get(key);
      if (!entry || entry.expiresAt <= now) {
        this.memory.set(key, { count: 1, expiresAt: now + timeWindow });
        callback(null, { current: 1, ttl: timeWindow });
        return;
      }
      entry.count += 1;
      callback(null, { current: entry.count, ttl: entry.expiresAt - now });
    }
  };
}
