/**
 * PM2 进程管理配置（cluster 模式）
 *
 * 前置要求：
 *   - 全局安装 pm2：pnpm add -g pm2  （或 npm i -g pm2）
 *   - 先执行 pnpm build 生成 dist/
 *
 * 常用命令（package.json scripts 已内置）：
 *   pnpm pm2:start     启动（cluster 多进程）
 *   pnpm pm2:reload    零停机重载（逐个重启 worker，依赖优雅关闭）
 *   pnpm pm2:stop      停止
 *   pnpm pm2:logs      查看日志
 *
 * 注意事项：
 *   1. cluster 模式仅支持 Linux / macOS（Windows 请改用 exec_mode: 'fork'）
 *   2. instances: 'max' 表示按 CPU 核数创建 worker，实例数 × MYSQL_POOL_MAX
 *      会叠加到 MySQL 连接数，请按实例规模调小连接池上限
 *   3. kill_timeout 必须 >= 应用 SHUTDOWN_TIMEOUT_MS（默认 10s），否则
 *      pm2 会在优雅关闭完成前强杀进程
 *   4. 容器/K8s 环境无需 pm2（直接用 node dist/server.js + 编排平台探针）
 */
module.exports = {
  apps: [
    {
      name: 'fastify-template',
      script: 'dist/server.js',
      exec_mode: 'cluster',
      instances: 'max', // 或固定数字，如 4
      autorestart: true,
      watch: false,
      max_memory_restart: '512M', // 内存超限自动重启
      // 优雅关闭：pm2 发送 SIGINT 后给应用留足关闭时间（对齐 SHUTDOWN_TIMEOUT_MS=10s）
      kill_timeout: 15000,
      listen_timeout: 10000,
      // 崩溃后指数退避重启（100ms 起），避免频繁重启风暴
      exp_backoff_restart_delay: 100,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
