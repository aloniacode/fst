import { defineConfig } from 'drizzle-kit';

/**
 * drizzle-kit 配置
 * 使用方式：
 *   npm run db:generate  # 根据 schema 生成迁移 SQL
 *   npm run db:migrate   # 应用迁移到数据库
 *   npm run db:studio    # 打开可视化面板
 */
export default defineConfig({
  dialect: 'mysql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    host: process.env.MYSQL_HOST ?? '127.0.0.1',
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE ?? 'fastify_template',
  },
  verbose: true,
  strict: true,
});
