import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ user: null, channel: null })

  const channel = await db.channel.findUnique({
    where: { ownerId: user.id },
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
    },
  })

  return NextResponse.json({
    user,
    channel: channel
      ? {
          ...channel,
          logoUrl: fileUrl(channel.logoFileId),
          backgroundUrl: fileUrl(channel.backgroundFileId),
        }
      : null,
  })
}
