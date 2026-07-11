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

// GET /api/channels/[id]/posts?status=published|all
// - published: only published posts (visible to everyone)
// - all: only the channel owner sees drafts too
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { searchParams } = new URL(req.url)
  const statusParam = searchParams.get('status') ?? 'published'

  const channel = await db.channel.findUnique({ where: { id }, select: { id: true, ownerId: true } })
  if (!channel) return NextResponse.json({ error: 'Канал не найден' }, { status: 404 })

  const me = await getCurrentUser()
  const isOwner = me?.id === channel.ownerId

  const where: { channelId: string; status?: string } = { channelId: id }
  if (!isOwner || statusParam !== 'all') where.status = 'published'

  const posts = await db.post.findMany({
    where,
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    include: { images: { orderBy: { order: 'asc' }, select: { id: true, fileId: true, order: true } } },
  })

  // Fetch the current user's liked post ids in this set.
  const postIds = posts.map((p) => p.id)
  let likedIds = new Set<string>()
  if (me && postIds.length > 0) {
    const likes = await db.like.findMany({
      where: { userId: me.id, postId: { in: postIds } },
      select: { postId: true },
    })
    likedIds = new Set(likes.map((l) => l.postId))
  }

  return NextResponse.json({
    posts: posts.map((p) => ({
      ...mapPostImages(p),
      liked: likedIds.has(p.id),
    })),
  })
}

const CreateSchema = z.object({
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

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params
  const channel = await db.channel.findUnique({ where: { id }, select: { ownerId: true } })
  if (!channel) return NextResponse.json({ error: 'Канал не найден' }, { status: 404 })
  if (channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  }

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
  }
  const parsed = CreateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Ошибка валидации' }, { status: 400 })
  }

  const data = {
    channelId: id,
    title: parsed.data.title ?? '',
    content: parsed.data.content ?? '',
    tags: parsed.data.tags ?? '',
    accentColor: parsed.data.accentColor ?? '#10b981',
    background: parsed.data.background ?? 'none',
    textAlign: parsed.data.textAlign ?? 'left',
    layout: parsed.data.layout ?? 'classic',
    imageFit: parsed.data.imageFit ?? 'cover',
    galleryLayout: parsed.data.galleryLayout ?? 'auto',
    status: parsed.data.status ?? 'published',
    pinned: parsed.data.pinned ?? false,
    commentsEnabled: parsed.data.commentsEnabled ?? true,
  }

  if (!data.title.trim() && !data.content.trim()) {
    return NextResponse.json({ error: 'Добавьте заголовок или текст' }, { status: 400 })
  }

  const post = await db.post.create({
    data,
    include: { images: { orderBy: { order: 'asc' }, select: { id: true, fileId: true, order: true } } },
  })
  return NextResponse.json({ post: { ...mapPostImages(post), liked: false } })
}
