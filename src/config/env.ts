import { config } from 'dotenv';
import { z } from 'zod';

// 加载 .env 文件（生产环境由容器/平台注入环境变量，dotenv 自动忽略缺失文件）
config();

/**
 * 环境变量校验 Schema（zod）
 *
 * - 所有变量都有默认值或强校验，启动时即 fail-fast
 * - 数字/布尔通过 z.coerce 从字符串转换（PORT、MYSQL_PORT 等）
 */
const EnvSchema = z.object({
  // ---- Server ----
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  // ---- MySQL ----
  MYSQL_HOST: z.string().default('127.0.0.1'),
  MYSQL_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  MYSQL_USER: z.string().default('root'),
  MYSQL_PASSWORD: z.string().default(''),
  MYSQL_DATABASE: z.string(),
  MYSQL_POOL_MAX: z.coerce.number().int().min(1).default(10),

  // ---- Redis ----
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  REDIS_PASSWORD: z.string().default(''),
  REDIS_DB: z.coerce.number().int().min(0).default(0),

  // ---- Swagger ----
  SWAGGER_ENABLED: z
    .string()
    .default('true')
    .transform((s) => s === 'true' || s === '1'),

  // ---- Rate Limit ----
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),

  // ---- Metrics ----
  METRICS_ENABLED: z
    .string()
    .default('true')
    .transform((s) => s === 'true' || s === '1'),

  // ---- Graceful Shutdown ----
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).default(10000),
});

const result = EnvSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((i) => `  - ${i.path.join('.') || 'unknown'}: ${i.message}`)
    .join('\n');
  console.error(`[config] 环境变量校验失败，请检查 .env / 环境配置：\n${issues}`);
  process.exit(1);
}

export const env = result.data;
export type Env = typeof env;
