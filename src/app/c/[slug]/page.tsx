import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'
import { AppShell } from '@/components/platform/app-shell'
import { ChannelView, type ChannelViewData } from '@/components/platform/channel-view'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const channel = await db.channel.findUnique({
    where: { slug },
    select: { name: true, description: true },
  })
  if (!channel) return { title: 'Канал не найден — TVWave' }
  return {
    title: `${channel.name} — TVWave`,
    description: channel.description || `Канал ${channel.name} на платформе TVWave`,
  }
}

export default async function ChannelPage({ params }: Props) {
  const { slug } = await params
  const [channel, me] = await Promise.all([
    db.channel.findUnique({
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
        ownerId: true,
        owner: { select: { id: true, username: true, displayName: true } },
      },
    }),
    getCurrentUser(),
  ])

  if (!channel) notFound()

  const isOwner = me?.id === channel.ownerId

  const viewData: ChannelViewData = {
    ...channel,
    logoUrl: fileUrl(channel.logoFileId),
    backgroundUrl: fileUrl(channel.backgroundFileId),
  }

  return (
    <AppShell>
      <ChannelView channel={viewData} isOwner={isOwner} />
    </AppShell>
  )
}
