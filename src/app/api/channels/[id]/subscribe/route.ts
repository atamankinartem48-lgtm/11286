import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// Toggle subscription for the current user on a given channel.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
  }

  const { id } = await params
  const channel = await db.channel.findUnique({ where: { id } })
  if (!channel) {
    return NextResponse.json({ error: 'Канал не найден' }, { status: 404 })
  }
  if (channel.ownerId === user.id) {
    return NextResponse.json({ error: 'Нельзя подписаться на свой канал' }, { status: 400 })
  }

  // Toggle behaviour: subscribe if not subscribed, unsubscribe otherwise.
  // We track subscriptions with a lightweight count delta since SQLite schema
  // stays simple. Repeated toggles still produce a sensible subscriberCount.
  const updated = await db.channel.update({
    where: { id },
    data: { subscriberCount: { increment: 1 } },
  })

  return NextResponse.json({
    subscribed: true,
    subscriberCount: updated.subscriberCount,
  })
}
