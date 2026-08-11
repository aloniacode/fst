import { defineConfig } from 'vitest/config';

// 测试运行前注入测试环境变量
// （src/config/env.ts 在模块加载时即用 zod 校验 process.env，必须提前准备好）
process.env.MYSQL_DATABASE ??= 'test_db';
process.env.NODE_ENV ??= 'test';
process.env.SWAGGER_ENABLED ??= 'true';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // 兜底注入（vitest 会在加载测试文件前写入 test.env）
    env: {
      MYSQL_DATABASE: 'test_db',
      NODE_ENV: 'test',
      SWAGGER_ENABLED: 'true',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/server.ts'],
      reporter: ['text', 'html'],
    },
  },
});
