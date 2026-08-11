import fp from 'fastify-plugin';
// fastify-metrics 为 CJS 包（module.exports = { default: plugin }）：
// NodeNext 下 default import 得到 module.exports 整体，需再取 .default
import metricsModule from 'fastify-metrics';
import { env } from '../config/env.js';

const metricsPlugin = metricsModule.default;

/**
 * 指标插件（fastify-metrics，基于 prom-client）
 *
 * - GET /metrics 暴露 Prometheus 文本格式指标（进程、HTTP 请求数/延迟等）
 * - 生产环境接入 Prometheus 拉取 + Grafana 大盘 + 告警规则
 * - 通过 METRICS_ENABLED 开关（默认开启）
 */
export default fp(
  async (fastify) => {
    if (!env.METRICS_ENABLED) {
      fastify.log.info('Metrics 已禁用（METRICS_ENABLED=false）');
      return;
    }

    await fastify.register(metricsPlugin, {
      endpoint: '/metrics',
    });

    fastify.log.info('Metrics 已挂载: GET /metrics');
  },
  { name: 'metrics' },
);
