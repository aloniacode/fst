import fp from 'fastify-plugin';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import { env } from '../config/env.js';

/**
 * 安全插件：helmet（安全响应头）+ cors（跨域）
 * 生产环境请将 cors 的 origin 配置为具体域名白名单，而非 true
 */
export default fp(
  async (fastify) => {
    await fastify.register(helmet, {
      contentSecurityPolicy: false, // API 服务通常不需要 CSP，如需可开启
    });

    await fastify.register(cors, {
      // 开发环境放开跨域；生产环境应改为具体来源，例如 ['https://admin.example.com']
      origin: env.NODE_ENV === 'production' ? false : true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });
  },
  { name: 'security' },
);
