'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Users, Calendar, Plus, Check, AtSign, Link as LinkIcon, Lock, Eye,
  ArrowLeft,
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { api, formatSubscribers } from '@/lib/api'
import { PostList } from '@/components/platform/post-list'
import { toast } from 'sonner'

export type ChannelViewData = {
  id: string
  name: string
  slug: string
  description: string
  category: string
  tags: string
  avatarColor: string
  logoUrl: string | null
  backgroundUrl: string | null
  isPublic: boolean
  subscriberCount: number
  createdAt: string
  owner: { id: string; username: string; displayName: string | null }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

export function ChannelView({
  channel,
  isOwner = false,
}: {
  channel: ChannelViewData
  isOwner?: boolean
}) {
  const [subscribed, setSubscribed] = useState(false)
  const [subscribing, setSubscribing] = useState(false)
  const [subscriberCount, setSubscriberCount] = useState(channel.subscriberCount)

  const isOwn = isOwner
  const tagList = channel.tags.split(',').map((t) => t.trim()).filter(Boolean)
  const initial = channel.name.trim().charAt(0).toUpperCase() || '?'

  const handleSubscribe = async () => {
    setSubscribing(true)
    try {
      const res = await api<{ subscribed: boolean; subscriberCount: number }>(
        `/api/channels/${channel.id}/subscribe`,
        { method: 'POST' }
      )
      setSubscribed(true)
      setSubscriberCount(res.subscriberCount)
      toast.success('Вы подписались на канал')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось подписаться')
    } finally {
      setSubscribing(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            К ленте каналов
          </Link>
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border bg-card overflow-hidden shadow-sm"
      >
        {/* Banner */}
        <div
          className="relative h-40 sm:h-56 w-full"
          style={
            channel.backgroundUrl
              ? undefined
              : { background: `linear-gradient(135deg, ${channel.avatarColor}, ${channel.avatarColor}aa)` }
          }
        >
          {channel.backgroundUrl && (
            <img src={channel.backgroundUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
          {/* Category pill on banner */}
          <div className="absolute top-4 left-4">
            <span className="inline-flex items-center rounded-full bg-black/40 backdrop-blur px-3 py-1 text-xs font-medium text-white border border-white/15">
              {channel.category}
            </span>
          </div>
        </div>

        {/* Header */}
        <div className="px-5 sm:px-8 -mt-14 sm:-mt-16 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
            <div
              className="flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-2xl text-4xl sm:text-5xl font-bold text-white ring-4 ring-background shadow-xl overflow-hidden"
              style={channel.logoUrl ? undefined : { backgroundColor: channel.avatarColor }}
            >
              {channel.logoUrl ? (
                <img src={channel.logoUrl} alt={channel.name} className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight truncate">{channel.name}</h1>
                {channel.isPublic ? (
                  <Badge variant="secondary" className="gap-1"><Eye className="h-3 w-3" />Публичный</Badge>
                ) : (
                  <Badge variant="outline" className="gap-1"><Lock className="h-3 w-3" />Приватный</Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1.5">
                <span className="flex items-center gap-1 truncate">
                  <AtSign className="h-3.5 w-3.5" />
                  {channel.owner.username}
                </span>
                <span className="flex items-center gap-1 truncate">
                  <LinkIcon className="h-3.5 w-3.5" />
                  /c/{channel.slug}
                </span>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-6 pb-5 border-b">
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">{subscriberCount}</span>
              <span className="text-sm text-muted-foreground">{formatSubscribers(subscriberCount).replace(/^\d+\s/, '')}</span>
            </span>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              Создан {formatDate(channel.createdAt)}
            </span>
          </div>

          {/* Description */}
          <div className="py-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Описание</h2>
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
              {channel.description || 'Описание не задано.'}
            </p>
          </div>

          {/* Tags */}
          {tagList.length > 0 && (
            <div className="pb-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Теги</h2>
              <div className="flex flex-wrap gap-1.5">
                {tagList.map((t) => (
                  <Badge key={t} variant="secondary" className="text-sm">#{t}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Action card */}
      <div className="mt-4">
        {isOwn ? (
          <div className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground flex items-center justify-between">
            <span>Это ваш канал</span>
            <Button asChild size="sm" variant="outline">
              <Link href="/my-channel">Редактировать</Link>
            </Button>
          </div>
        ) : (
          <Button
            onClick={handleSubscribe}
            disabled={subscribing || subscribed}
            className="w-full h-12"
            size="lg"
            variant={subscribed ? 'outline' : 'default'}
          >
            {subscribing ? (
              <>Подписка…</>
            ) : subscribed ? (
              <><Check className="h-4 w-4" />Вы подписаны</>
            ) : (
              <><Plus className="h-4 w-4" />Подписаться на канал</>
            )}
          </Button>
        )}
      </div>

      {/* Posts */}
      <div className="mt-8">
        <PostList channelId={channel.id} isOwner={isOwn} />
      </div>
    </div>
  )
}
