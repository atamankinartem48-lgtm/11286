import sharp from 'sharp'
import { db } from '@/lib/db'

const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

export type StoredFile = {
  id: string
  mimeType: string
  size: number
}

/**
 * Process an uploaded image with Sharp and store the optimized WebP bytes
 * directly in the database (FileAsset table). Returns the created asset id.
 *
 * - resizeWidth: max width in pixels (keeps aspect ratio).
 * - quality: WebP quality (1-100).
 */
export async function storeImage(
  file: File,
  options: { resizeWidth?: number; quality?: number } = {}
): Promise<StoredFile> {
  const { resizeWidth = 1200, quality = 80 } = options

  if (!ACCEPTED.has(file.type)) {
    throw new Error('Допустимы только JPG, PNG, WEBP, GIF')
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Файл больше 8 МБ')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  let processed: Buffer
  try {
    processed = await sharp(buffer)
      .resize({ width: resizeWidth, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer()
  } catch {
    throw new Error('Не удалось обработать изображение')
  }

  const asset = await db.fileAsset.create({
    data: {
      filename: file.name || 'image',
      mimeType: 'image/webp',
      size: processed.length,
      data: processed,
    },
  })

  return { id: asset.id, mimeType: 'image/webp', size: processed.length }
}

/** Build the public URL for a file asset id. */
export function fileUrl(fileId: string | null | undefined): string | null {
  if (!fileId) return null
  return `/api/files/${fileId}`
}
