const SERVER_RUNTIME_ENV_KEYS = [
  'ENABLE_LEGACY_TOOLS',
  'MANAGEMENT_V2_WRITE',
  'MANAGEMENT_V2_READ',
  'MANAGEMENT_V2_UI',
  'AUTH_SECRET',
  'TURSO_URL',
  'TURSO_AUTH_TOKEN',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'OPENROUTER_BASE_URL',
  'GOOGLE_TTS_API_KEY',
  'TTS_VOICE',
  'TTS_LANGUAGE',
  'VBEE_APP_ID',
  'VBEE_ACCESS_TOKEN',
  'VBEE_VOICE_CODE',
  'VBEE_TTS_SPEED',
  'DEEPSEEK_API_KEY',
  'AI_TUTOR_ENABLED',
  'ADMIN_USERNAME',
  'ADMIN_PASSWORD',
  'ADMIN_BOOTSTRAP_USERNAME',
  'ADMIN_BOOTSTRAP_PASSWORD',
  'RESEND_API_KEY',
  'RESEND_FROM_EMAIL',
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'PRACTICAL_MEDIA_BUCKET_NAME',
] as const

export function sanitizedProductionBuildEnv(
  source: NodeJS.ProcessEnv,
  publicVars: Readonly<Record<string, string>>,
): NodeJS.ProcessEnv {
  const env = { ...source }
  SERVER_RUNTIME_ENV_KEYS.forEach((key) => delete env[key])

  for (const [key, value] of Object.entries(publicVars)) {
    if (key.startsWith('NEXT_PUBLIC_')) env[key] = value
  }
  env.NEXT_PUBLIC_APP_MODE = 'production'
  return env
}
