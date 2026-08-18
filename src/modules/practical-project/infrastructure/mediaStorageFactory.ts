import { getCloudflareContext } from '@opennextjs/cloudflare'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import { LocalMediaStorage } from './localMediaStorage'
import { MediaStorageConfigurationError, type MediaStorage } from './mediaStorage'
import { R2MediaStorage, type R2BucketLike } from './r2MediaStorage'

export function getPracticalMediaStorage(): MediaStorage {
  const accountId = runtimeEnvValue('R2_ACCOUNT_ID')
  const accessKeyId = runtimeEnvValue('R2_ACCESS_KEY_ID')
  const secretAccessKey = runtimeEnvValue('R2_SECRET_ACCESS_KEY')
  const bucketName = runtimeEnvValue('PRACTICAL_MEDIA_BUCKET_NAME')
  let bucket: R2BucketLike | null = null
  try {
    const { env } = getCloudflareContext()
    bucket = ((env as Record<string, unknown>).PRACTICAL_MEDIA as R2BucketLike | undefined) ?? null
  } catch {
    bucket = null
  }

  if (accountId && accessKeyId && secretAccessKey && bucketName && bucket) {
    return new R2MediaStorage({ accountId, accessKeyId, secretAccessKey, bucketName, bucket })
  }
  if (process.env.NODE_ENV !== 'production') return new LocalMediaStorage()
  throw new MediaStorageConfigurationError('Kho lưu trữ bài thực hành chưa được cấu hình.')
}
