import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fileUrl } from '@/lib/file-storage'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const channel = await db.channel.findUnique({
    where: { slug },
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
      isPublic: true,
      subscriberCount: true,
      createdAt: true,
      owner: { select: { id: true, username: true, displayName: true } },
    },
  })
  if (!channel) {
    return NextResponse.json({ error: 'Канал не найден' }, { status: 404 })
  }
  return NextResponse.json({
    channel: {
      ...channel,
      logoUrl: fileUrl(channel.logoFileId),
      backgroundUrl: fileUrl(channel.backgroundFileId),
    },
  })
}
