import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';
import { parse } from '../utils/validation.js';

// ============ DTO 定义（zod，业务层校验） ============

const CreateUserBody = z.object({
  name: z.string().trim().min(1, '用户名不能为空').max(64, '用户名不能超过 64 个字符'),
  email: z.string().trim().email('邮箱格式不正确').max(255, '邮箱不能超过 255 个字符'),
});

const UpdateUserBody = z.object({
  name: z.string().trim().min(1, '用户名不能为空').max(64, '用户名不能超过 64 个字符').optional(),
  email: z.string().trim().email('邮箱格式不正确').max(255, '邮箱不能超过 255 个字符').optional(),
});

const IdParam = z.string().regex(/^\d+$/, 'id 必须为正整数').transform(Number);

const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ============ 通用响应结构（JSON Schema，用于 Swagger 文档） ============

const userResponse = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    name: { type: 'string' },
    email: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
} as const;

const errorResponse = (code: string) => ({
  type: 'object',
  properties: {
    code: { type: 'string', example: code },
    message: { type: 'string' },
    // 校验失败时的字段级错误明细（需在 schema 中声明，否则会被序列化器剔除）
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          message: { type: 'string' },
        },
      },
    },
  },
});

/**
 * 示例业务路由：users CRUD
 * 演示 zod（请求校验）+ drizzle（数据库操作）的组合用法
 */
export const userRoutes: FastifyPluginAsync = async (fastify) => {
  // ---------- 列表（分页） ----------
  fastify.get(
    '/',
    {
      schema: {
        tags: ['users'],
        summary: '用户列表（分页）',
        response: {
          200: {
            type: 'object',
            properties: {
              items: { type: 'array', items: userResponse },
              total: { type: 'number' },
              page: { type: 'number' },
              pageSize: { type: 'number' },
            },
          },
          400: errorResponse('VALIDATION_ERROR'),
        },
      },
    },
    async (request, reply) => {
      const parsed = parse(ListQuery, request.query);
      if (!parsed.ok) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '查询参数校验失败',
          issues: parsed.issues,
        });
      }
      const { page, pageSize } = parsed.data;

      const [items, total] = await Promise.all([
        fastify.db
          .select()
          .from(users)
          .orderBy(users.id)
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        fastify.db
          .select({ count: users.id })
          .from(users)
          .then((r) => r.length),
      ]);

      return reply.send({ items, total, page, pageSize });
    },
  );

  // ---------- 详情 ----------
  fastify.get(
    '/:id',
    {
      schema: {
        tags: ['users'],
        summary: '用户详情',
        response: {
          200: userResponse,
          400: errorResponse('VALIDATION_ERROR'),
          404: errorResponse('USER_NOT_FOUND'),
        },
      },
    },
    async (request, reply) => {
      const parsed = parse(z.object({ id: IdParam }), request.params);
      if (!parsed.ok) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '路径参数校验失败',
          issues: parsed.issues,
        });
      }

      const [user] = await fastify.db
        .select()
        .from(users)
        .where(eq(users.id, parsed.data.id))
        .limit(1);
      if (!user) {
        return reply
          .code(404)
          .send({ code: 'USER_NOT_FOUND', message: `用户 ${parsed.data.id} 不存在` });
      }
      return reply.send(user);
    },
  );

  // ---------- 创建 ----------
  fastify.post(
    '/',
    {
      schema: {
        tags: ['users'],
        summary: '创建用户',
        response: {
          201: userResponse,
          400: errorResponse('VALIDATION_ERROR'),
          409: errorResponse('EMAIL_EXISTS'),
        },
      },
    },
    async (request, reply) => {
      const parsed = parse(CreateUserBody, request.body);
      if (!parsed.ok) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '请求体校验失败',
          issues: parsed.issues,
        });
      }

      try {
        // $returningId() 返回主键数组：{ id: number }[]
        const rows = await fastify.db.insert(users).values(parsed.data).$returningId();
        const newId = rows[0]?.id;
        if (newId === undefined) {
          throw new Error('插入用户后未获取到主键');
        }

        const [created] = await fastify.db.select().from(users).where(eq(users.id, newId)).limit(1);
        return reply.code(201).send(created);
      } catch (err) {
        // 唯一约束冲突（email 重复）
        if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
          return reply.code(409).send({ code: 'EMAIL_EXISTS', message: '该邮箱已被使用' });
        }
        throw err;
      }
    },
  );

  // ---------- 更新 ----------
  fastify.put(
    '/:id',
    {
      schema: {
        tags: ['users'],
        summary: '更新用户',
        response: {
          200: userResponse,
          400: errorResponse('VALIDATION_ERROR'),
          404: errorResponse('USER_NOT_FOUND'),
          409: errorResponse('EMAIL_EXISTS'),
        },
      },
    },
    async (request, reply) => {
      const params = parse(z.object({ id: IdParam }), request.params);
      const body = parse(UpdateUserBody, request.body);
      if (!params.ok || !body.ok) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '参数校验失败',
          issues: [...(params.ok ? [] : params.issues), ...(body.ok ? [] : body.issues)],
        });
      }

      // 至少更新一个字段（过滤掉 zod optional 产生的 undefined）
      const data: Partial<{ name: string; email: string }> = {};
      if (body.data.name !== undefined) data.name = body.data.name;
      if (body.data.email !== undefined) data.email = body.data.email;
      if (Object.keys(data).length === 0) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '至少需要提供一个待更新字段',
        });
      }

      try {
        // 先确认存在（避免方言差异依赖 affectedRows 语义）
        const [existing] = await fastify.db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, params.data.id))
          .limit(1);
        if (!existing) {
          return reply
            .code(404)
            .send({ code: 'USER_NOT_FOUND', message: `用户 ${params.data.id} 不存在` });
        }

        await fastify.db.update(users).set(data).where(eq(users.id, params.data.id));

        const [user] = await fastify.db
          .select()
          .from(users)
          .where(eq(users.id, params.data.id))
          .limit(1);
        return reply.send(user);
      } catch (err) {
        if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
          return reply.code(409).send({ code: 'EMAIL_EXISTS', message: '该邮箱已被使用' });
        }
        throw err;
      }
    },
  );

  // ---------- 删除 ----------
  fastify.delete(
    '/:id',
    {
      schema: {
        tags: ['users'],
        summary: '删除用户',
        response: {
          200: { type: 'object', properties: { deleted: { type: 'boolean' } } },
          400: errorResponse('VALIDATION_ERROR'),
          404: errorResponse('USER_NOT_FOUND'),
        },
      },
    },
    async (request, reply) => {
      const parsed = parse(z.object({ id: IdParam }), request.params);
      if (!parsed.ok) {
        return reply.code(400).send({
          code: 'VALIDATION_ERROR',
          message: '路径参数校验失败',
          issues: parsed.issues,
        });
      }

      const [existing] = await fastify.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, parsed.data.id))
        .limit(1);
      if (!existing) {
        return reply
          .code(404)
          .send({ code: 'USER_NOT_FOUND', message: `用户 ${parsed.data.id} 不存在` });
      }

      await fastify.db.delete(users).where(eq(users.id, parsed.data.id));
      return reply.send({ deleted: true });
    },
  );
};
