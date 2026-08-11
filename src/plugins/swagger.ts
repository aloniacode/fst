import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { env } from '../config/env.js';

/**
 * Swagger 文档插件
 * - 访问地址：GET /docs（Swagger UI），GET /docs/json（OpenAPI JSON）
 * - 生产环境通过 SWAGGER_ENABLED=false 关闭
 */
export default fp(
  async (fastify) => {
    if (!env.SWAGGER_ENABLED) {
      fastify.log.info('Swagger 文档已禁用（SWAGGER_ENABLED=false）');
      return;
    }

    await fastify.register(swagger, {
      openapi: {
        info: {
          title: 'Fastify Template API',
          description:
            'Fastify 后端服务模板：fastify + typescript + pino + zod + drizzle(mysql) + redis',
          version: '1.0.0',
        },
        servers: [{ url: `http://${env.HOST}:${env.PORT}` }],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
    });

    await fastify.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: false,
      },
      staticCSP: true,
    });

    fastify.log.info('Swagger UI 已挂载: /docs');
  },
  { name: 'swagger' },
);
