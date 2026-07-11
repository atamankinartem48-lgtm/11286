import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') ?? '').trim()
  const category = (searchParams.get('category') ?? '').trim()
  const limit = Math.min(Number(searchParams.get('limit') ?? '24'), 60)
  const offset = Math.max(Number(searchParams.get('offset') ?? '0'), 0)

  const me = await getCurrentUser()

  const where: {
    isPublic: boolean
    OR?: Array<Record<string, unknown>>
    category?: string
    ownerId?: { not: string }
  } = { isPublic: true }

  if (category) where.category = category

  if (q) {
    where.OR = [
      { name: { contains: q } },
      { description: { contains: q } },
      { tags: { contains: q } },
    ]
  }

  // Hide the viewer's own channel from the discover list.
  if (me) where.ownerId = { not: me.id }

  const [channels, total] = await Promise.all([
    db.channel.findMany({
      where,
      orderBy: [{ subscriberCount: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      skip: offset,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        category: true,
        tags: true,
        avatarColor: true,
        logoFileId: true,
        backgroundFileId: true,
        subscriberCount: true,
        createdAt: true,
        owner: { select: { username: true, displayName: true } },
      },
    }),
    db.channel.count({ where }),
  ])

  const categories = await db.channel.findMany({
    where: { isPublic: true },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  })

  return NextResponse.json({
    channels: channels.map((c) => ({
      ...c,
      logoUrl: fileUrl(c.logoFileId),
      backgroundUrl: fileUrl(c.backgroundFileId),
    })),
    total,
    categories: categories.map((c) => c.category),
  })
}

