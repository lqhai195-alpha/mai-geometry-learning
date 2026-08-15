import { getCloudflareContext } from '@opennextjs/cloudflare'

export function runtimeEnvValue(name: string): string | undefined {
  const processValue = process.env[name]?.trim()
  if (processValue) return processValue

  try {
    const { env } = getCloudflareContext()
    const bindingValue = (env as Record<string, unknown>)[name]
    return typeof bindingValue === 'string' && bindingValue.trim()
      ? bindingValue.trim()
      : undefined
  } catch {
    return undefined
  }
}
