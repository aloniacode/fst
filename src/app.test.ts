import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';

/**
 * 应用级测试：通过 fastify app.inject() 走完整路由栈（插件/校验/错误处理）
 * 无需真实监听端口，也无需 MySQL/Redis（依赖不可用仅降级，测试据此断言）
 */
describe('App', () => {
  let app: FastifyInstance;

  beforeAll(() => {
    app = buildApp({ logger: false });
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health 返回探针结构（无外部依赖时 degraded）', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(503);
    const body = res.json();
    expect(body.status).toBe('degraded');
    expect(body.checks).toMatchObject({ db: 'down', redis: 'down' });
    expect(typeof body.uptime).toBe('number');
  });

  it('未知路由返回统一 404 格式', async () => {
    const res = await app.inject({ method: 'GET', url: '/no-such-route' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('POST /api/users 校验失败返回 400 + issues 明细（zod 链路）', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/users',
      payload: { name: '', email: 'bad-email' },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'name' }),
        expect.objectContaining({ path: 'email' }),
      ]),
    );
  });

  it('GET /api/users 非法分页参数返回 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/users?page=0' });
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('VALIDATION_ERROR');
  });

  it('GET /docs 返回 Swagger UI（默认开启）', async () => {
    const res = await app.inject({ method: 'GET', url: '/docs' });
    expect(res.statusCode).toBe(200);
  });
});
