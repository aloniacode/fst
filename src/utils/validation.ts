import type { z } from 'zod';

export type ParseResult<T> =
  { ok: true; data: T } | { ok: false; issues: { path: string; message: string }[] };

/**
 * 基于 zod 的请求参数解析工具
 * 校验失败返回 issues 明细（不抛异常，由调用方决定如何响应）
 * 输出类型由 schema 推导：z.infer<TSchema>
 */
export function parse<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: unknown,
): ParseResult<z.infer<TSchema>> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  return {
    ok: false,
    issues: result.error.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    })),
  };
}
