import fp from 'fastify-plugin';
import { db, mysqlPool } from '../db/client.js';

declare module 'fastify' {
  interface FastifyInstance {
    /** drizzle ORM 实例，业务代码中通过 fastify.db 访问 */
    db: typeof db;
  }
}

/**
 * 数据库插件：将 drizzle 实例挂载到 fastify 实例
 * 使用 fastify-plugin 跳过封装边界，使 fastify.db 在所有作用域可用
 */
export default fp(
  async (fastify) => {
    fastify.decorate('db', db);

    // 优雅关闭：停止接受新请求后，等待连接池中的连接释放并关闭
    fastify.addHook('onClose', async () => {
      await mysqlPool.end();
      fastify.log.info('MySQL 连接池已关闭');
    });
  },
  { name: 'db' },
);
