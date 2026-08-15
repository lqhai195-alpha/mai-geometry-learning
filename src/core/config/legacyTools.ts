export function areLegacyToolsEnabled(
  env: { NODE_ENV?: string; ENABLE_LEGACY_TOOLS?: string } = process.env,
): boolean {
  if (env.NODE_ENV === 'development') return true
  return env.ENABLE_LEGACY_TOOLS === 'true'
}
