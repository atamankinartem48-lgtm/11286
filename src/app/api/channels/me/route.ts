import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
  }
  const channel = await db.channel.findUnique({
    where: { ownerId: user.id },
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
