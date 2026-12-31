import type { AdapterField, AdapterManifest } from '../../../core/types.ts'
import { lt } from '../../../shared/localized.ts'
import { DEFAULT_PUBLIC_SEARXNG_CONFIG } from './schema.ts'

const fields: readonly AdapterField[] = [
  { kind: 'boolean', key: 'enabled', label: lt('Enable public SearXNG pool', '启用公共 SearXNG 池'), default: true, group: 'connection' },
  { kind: 'text', key: 'feedUrl', label: lt('Instance feed URL', '实例列表 URL'), default: DEFAULT_PUBLIC_SEARXNG_CONFIG.feedUrl, group: 'connection' },
  { kind: 'number', key: 'maxInstances', label: lt('Maximum instances', '最大实例数'), min: 1, max: 100, step: 1, default: DEFAULT_PUBLIC_SEARXNG_CONFIG.maxInstances, group: 'behavior' },
  { kind: 'number', key: 'maxAttempts', label: lt('Attempts per query', '每次查询尝试数'), min: 1, max: 8, step: 1, default: DEFAULT_PUBLIC_SEARXNG_CONFIG.maxAttempts, group: 'behavior' },
  { kind: 'number', key: 'timeoutMs', label: lt('Per-instance timeout', '单实例超时'), min: 1_000, max: 30_000, step: 500, default: DEFAULT_PUBLIC_SEARXNG_CONFIG.timeoutMs, unit: 'ms', group: 'advanced' },
  { kind: 'number', key: 'cacheTtlMs', label: lt('Instance cache TTL', '实例缓存 TTL'), min: 0, max: 86_400_000, step: 1_000, default: DEFAULT_PUBLIC_SEARXNG_CONFIG.cacheTtlMs, unit: 'ms', group: 'advanced' },
  { kind: 'tags', key: 'engines', label: lt('Engines (optional)', '引擎（可选）'), placeholder: 'google, yandex, baidu', group: 'behavior' },
]

export const publicSearxngManifest: AdapterManifest = {
  kind: 'search',
  id: 'public-searxng',
  privacy: 'shared-proxy',
  label: lt('Public SearXNG Pool', '公共 SearXNG 池'),
  description: lt('Round-robin across healthy public SearXNG instances from the searx.space feed. Operators can see queries; privacy-policy signals are unverified preferences.', '在 searx.space 的健康公共 SearXNG 实例间轮询。实例运营者能看到查询；隐私政策信号只是未经验证的偏好。'),
  notice: lt('Shared third-party proxies. This is not a private tier. Use only after consent; never send sensitive queries.', '共享第三方代理，不属于私有层。仅在同意后使用；不要发送敏感查询。'),
  groups: [
    { id: 'connection', label: lt('Connection', '连接') },
    { id: 'behavior', label: lt('Pool behavior', '池行为') },
    { id: 'advanced', label: lt('Advanced', '高级'), advanced: true },
  ],
  fields,
  defaults: DEFAULT_PUBLIC_SEARXNG_CONFIG as unknown as Record<string, never>,
  capabilities: ['json', 'probe', 'cache'],
}
