import { runtimeEnvValue } from '@/core/config/runtimeEnv'

export const LEARNING_SESSION_COOKIE = 'mai_learning_session'
export const LEARNING_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8

const MINIMUM_SECRET_LENGTH = 32

export function getSessionSecret(): string | null {
  const secret = runtimeEnvValue('AUTH_SECRET')
  return secret && secret.length >= MINIMUM_SECRET_LENGTH ? secret : null
}

export function isSessionSecurityConfigured(): boolean {
  return getSessionSecret() !== null
}
