import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

export const dynamic = 'force-dynamic'

type Sort = 'recent' | 'popular' | 'discussed'

// GET /api/feed?q=&category=&sort=recent|popular|discussed&limit=20&offset=0
// Returns published posts from ALL public channels (excludes drafts & private channels).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') ?? '').trim()
  const category = (searchParams.get('category') ?? '').trim()
  const tag = (searchParams.get('tag') ?? '').trim()
  const sort = (searchParams.get('sort') ?? 'recent') as Sort
  const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? '20'), 1), 60)
  const offset = Math.max(Number(searchParams.get('offset') ?? '0'), 0)

  const me = await getCurrentUser()

  type Where = {
    status: string
    channel: { isPublic: boolean; category?: string }
    OR?: Array<Record<string, unknown>>
  }
  const where: Where = {
    status: 'published',
    channel: { isPublic: true },
  }
  if (category) where.channel.category = category

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { content: { contains: q } },
      { tags: { contains: q } },
    ]
  }
  if (tag) {
    const q2 = tag
    where.OR = [
      { title: { contains: q2 } },
      { content: { contains: q2 } },
      { tags: { contains: q2 } },
    ]
  }

  const orderBy: Record<string, 'desc' | 'asc'>[] =
    sort === 'popular'
      ? [{ likeCount: 'desc' }, { createdAt: 'desc' }]
      : sort === 'discussed'
        ? [{ commentsEnabled: 'desc' }, { likeCount: 'desc' }, { createdAt: 'desc' }]
        : [{ pinned: 'desc' }, { createdAt: 'desc' }]

  const [posts, total] = await Promise.all([
    db.post.findMany({
      where,
      orderBy,
      take: limit,
      skip: offset,
      include: {
        images: {
          orderBy: { order: 'asc' },
          select: { id: true, fileId: true, order: true },
        },
        channel: {
          select: {
            id: true,
            name: true,
            slug: true,
            avatarColor: true,
            logoFileId: true,
            category: true,
            owner: { select: { username: true, displayName: true } },
          },
        },
      },
    }),
    db.post.count({ where }),
  ])

  // Fetch the current user's liked post ids in this set (for the heart state).
  const postIds = posts.map((p) => p.id)
  let likedIds = new Set<string>()
  if (me && postIds.length > 0) {
    const likes = await db.like.findMany({
      where: { userId: me.id, postId: { in: postIds } },
      select: { postId: true },
    })
    likedIds = new Set(likes.map((l) => l.postId))
  }

  // Distinct categories for the filter chips.
  const categoryRows = await db.channel.findMany({
    where: { isPublic: true },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  })

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      channelId: p.channelId,
      title: p.title,
      content: p.content,
      tags: p.tags,
      accentColor: p.accentColor,
      background: p.background,
      textAlign: p.textAlign,
      layout: p.layout,
      imageFit: p.imageFit,
      galleryLayout: p.galleryLayout,
      status: p.status,
      pinned: p.pinned,
      commentsEnabled: p.commentsEnabled,
      likeCount: p.likeCount,
      liked: likedIds.has(p.id),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      images: p.images.map((img) => ({
        id: img.id,
        fileId: img.fileId,
        url: fileUrl(img.fileId),
        order: img.order,
      })),
      channel: {
        ...p.channel,
        logoUrl: fileUrl(p.channel.logoFileId),
      },
    })),
    total,
    categories: categoryRows.map((c) => c.category),
  })
}
