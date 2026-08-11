import { buildApp } from './app.js';
import { env } from './config/env.js';

/**
 * 服务启动入口
 *
 * 优雅关闭流程（生产环境最佳实践）：
 * 1. 收到 SIGTERM/SIGINT 后停止接收新连接（fastify.close 自动处理）
 * 2. 等待进行中的请求处理完成（可配置 connectionTimeout）
 * 3. 依次触发各插件的 onClose 钩子（MySQL 连接池关闭、Redis 断开）
 * 4. 超过 SHUTDOWN_TIMEOUT_MS 未完成则强制退出，避免无限挂起
 */
async function main(): Promise<void> {
  const app = buildApp();

  app.addHook('onReady', async () => {
    app.log.info('应用已就绪，开始接受请求');
  });

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
  } catch (err) {
    app.log.error({ err }, '服务启动失败');
    process.exit(1);
  }

  // ---------- 优雅关闭 ----------
  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) return; // 防重复触发（如 SIGINT + SIGTERM 同时到达）
    shuttingDown = true;
    app.log.info({ signal }, '收到退出信号，开始优雅关闭...');

    // 超时兜底：unref 使其不阻塞进程退出
    const forceExit = setTimeout(() => {
      app.log.error({ timeoutMs: env.SHUTDOWN_TIMEOUT_MS }, '优雅关闭超时，强制退出');
      process.exit(1);
    }, env.SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    app
      .close() // -> 停止接收新请求 -> 等待进行中请求完成 -> 触发所有 onClose 钩子
      .then(() => {
        app.log.info('服务已优雅关闭，进程退出');
        process.exit(0);
      })
      .catch((err: unknown) => {
        app.log.error({ err }, '优雅关闭过程中发生错误');
        process.exit(1);
      });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // 兜底：记录未捕获异常/未处理拒绝（生产环境建议接入告警/APM）
  process.on('unhandledRejection', (reason) => {
    app.log.error({ reason }, '未处理的 Promise rejection');
  });
  process.on('uncaughtException', (err) => {
    app.log.error({ err }, '未捕获的异常');
  });
}

void main();
