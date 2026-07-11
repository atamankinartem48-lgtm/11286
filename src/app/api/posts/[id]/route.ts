import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

export const dynamic = 'force-dynamic'

function mapPostImages<T extends { images: Array<{ id: string; fileId: string; order: number }> }>(post: T) {
  return {
    ...post,
    images: post.images.map((img) => ({
      id: img.id,
      fileId: img.fileId,
      url: fileUrl(img.fileId),
      order: img.order,
    })),
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const post = await db.post.findUnique({
    where: { id },
    include: {
      images: { orderBy: { order: 'asc' }, select: { id: true, fileId: true, order: true } },
      channel: { select: { id: true, slug: true, name: true, ownerId: true } },
    },
  })
  if (!post) return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })

  const me = await getCurrentUser()
  // Drafts are only visible to the channel owner.
  if (post.status === 'draft') {
    if (!me || me.id !== post.channel.ownerId) {
      return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })
    }
  }
  let liked = false
  if (me) {
    const existing = await db.like.findUnique({
      where: { userId_postId: { userId: me.id, postId: id } },
      select: { id: true },
    })
    liked = !!existing
  }
  return NextResponse.json({ post: { ...mapPostImages(post), liked } })
}

const UpdateSchema = z.object({
  title: z.string().max(120).optional(),
  content: z.string().max(8000).optional(),
  tags: z.string().max(200).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  background: z.enum(['none', 'solid', 'gradient']).optional(),
  textAlign: z.enum(['left', 'center']).optional(),
  layout: z.enum(['classic', 'media-top', 'media-left', 'media-right', 'media-bg']).optional(),
  imageFit: z.enum(['cover', 'contain']).optional(),
  galleryLayout: z.enum(['auto', 'masonry', 'stack']).optional(),
  status: z.enum(['published', 'draft']).optional(),
  pinned: z.boolean().optional(),
  commentsEnabled: z.boolean().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params
  const post = await db.post.findUnique({
    where: { id },
    select: { channelId: true, channel: { select: { ownerId: true } } },
  })
  if (!post) return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })
  if (post.channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
  }
  const parsed = UpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Ошибка валидации' }, { status: 400 })
  }

  const updated = await db.post.update({
    where: { id },
    data: parsed.data,
    include: { images: { orderBy: { order: 'asc' }, select: { id: true, fileId: true, order: true } } },
  })
  let liked = false
  const existing = await db.like.findUnique({
    where: { userId_postId: { userId: user.id, postId: id } },
    select: { id: true },
  })
  liked = !!existing
  return NextResponse.json({ post: { ...mapPostImages(updated), liked } })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params
  const post = await db.post.findUnique({
    where: { id },
    select: { channel: { select: { ownerId: true } } },
  })
  if (!post) return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })
  if (post.channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }

  await db.post.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
