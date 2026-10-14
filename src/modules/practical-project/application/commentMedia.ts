import type { MediaStorage } from '../infrastructure/mediaStorage'

type CommentWithMedia = {
  mediaObjectKey: string | null
  mediaKind: string | null
  mediaMimeType: string | null
  mediaFileName: string | null
}

export async function withCommentMediaUrls<T extends CommentWithMedia>(comments: T[], storage: MediaStorage) {
  return Promise.all(comments.map(async ({ mediaObjectKey, mediaKind, mediaMimeType, mediaFileName, ...comment }) => ({
    ...comment,
    media: mediaObjectKey && mediaKind && mediaMimeType
      ? {
        kind: mediaKind,
        mimeType: mediaMimeType,
        fileName: mediaFileName || 'Tệp đính kèm',
        ...(await storage.createReadUrl(mediaObjectKey, 60 * 60)),
      }
      : null,
  })))
}
