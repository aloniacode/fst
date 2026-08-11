import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import * as schema from './schema.js';

/**
 * MySQL 连接池（mysql2 + drizzle-orm）
 * 连接池生命周期由 plugins/db.ts 管理（onClose 时关闭）
 */
export const mysqlPool = mysql.createPool({
  host: env.MYSQL_HOST,
  port: env.MYSQL_PORT,
  user: env.MYSQL_USER,
  password: env.MYSQL_PASSWORD,
  database: env.MYSQL_DATABASE,
  connectionLimit: env.MYSQL_POOL_MAX,
  charset: 'utf8mb4',
  // 连接超时控制在 3s 内，避免依赖故障时请求被长时间挂起（尤其影响健康检查探针）
  connectTimeout: 3000,
  // 生产环境建议开启：
  // enableKeepAlive: true,
  // keepAliveInitialDelay: 0,
});

export const db = drizzle(mysqlPool, {
  schema,
  mode: 'default',
  // 开发环境打印 SQL，生产环境关闭
  logger: env.NODE_ENV === 'development',
});
