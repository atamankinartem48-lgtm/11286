import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { storeImage } from '@/lib/file-storage'

const MAX_IMAGES_PER_POST = 10

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params
  const post = await db.post.findUnique({
    where: { id },
    select: { id: true, channel: { select: { ownerId: true } } },
  })
  if (!post) return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })
  if (post.channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }

  const count = await db.postImage.count({ where: { postId: id } })
  if (count >= MAX_IMAGES_PER_POST) {
    return NextResponse.json({ error: `Максимум ${MAX_IMAGES_PER_POST} изображений на пост` }, { status: 400 })
  }

  let formData: FormData
  try { formData = await req.formData() } catch {
    return NextResponse.json({ error: 'Ожидается multipart-форма' }, { status: 400 })
  }
  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Файл не найден' }, { status: 400 })
  }

  let stored
  try {
    stored = await storeImage(file, { resizeWidth: 1200, quality: 80 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка загрузки' },
      { status: 400 }
    )
  }

  const order = count
  const image = await db.postImage.create({
    data: { postId: post.id, fileId: stored.id, order },
  })

  return NextResponse.json({
    image: {
      id: image.id,
      fileId: stored.id,
      url: `/api/files/${stored.id}`,
      order: image.order,
    },
  })
}
