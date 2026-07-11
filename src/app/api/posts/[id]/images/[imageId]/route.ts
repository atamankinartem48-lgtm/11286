import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id, imageId } = await params
  const image = await db.postImage.findUnique({
    where: { id: imageId },
    select: {
      id: true,
      postId: true,
      fileId: true,
      post: { select: { channel: { select: { ownerId: true } } } },
    },
  })
  if (!image || image.postId !== id) {
    return NextResponse.json({ error: 'Изображение не найдено' }, { status: 404 })
  }
  if (image.post.channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }

  const fileId = image.fileId
  await db.postImage.delete({ where: { id: imageId } })

  // Delete the underlying file asset (cascade-safe).
  if (fileId) {
    await db.fileAsset.deleteMany({ where: { id: fileId } }).catch(() => {})
  }

  // Reindex order for remaining images.
  const remaining = await db.postImage.findMany({
    where: { postId: id },
    orderBy: { order: 'asc' },
    select: { id: true },
  })
  await Promise.all(
    remaining.map((img, idx) =>
      db.postImage.update({ where: { id: img.id }, data: { order: idx } })
    )
  )

  return NextResponse.json({ ok: true })
}
