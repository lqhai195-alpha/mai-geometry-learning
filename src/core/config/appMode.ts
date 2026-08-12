export type AppMode = 'development' | 'preview' | 'production'

export function getAppMode(): AppMode {
  const configured = process.env.NEXT_PUBLIC_APP_MODE
  if (configured === 'preview' || configured === 'production' || configured === 'development') {
    return configured
  }
  return process.env.NODE_ENV === 'production' ? 'production' : 'development'
}

export function isPublicPreview(): boolean {
  return getAppMode() === 'preview'
}
