'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Search, Loader2, Users, Inbox, ArrowUpRight } from 'lucide-react'
import { api, formatSubscribers, type DiscoverChannel } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

type DiscoverResponse = {
  channels: DiscoverChannel[]
  total: number
  categories: string[]
}

const ACCENT: Record<string, string> = {
  Music: 'from-pink-500/15 to-rose-500/5',
  Gaming: 'from-violet-500/15 to-purple-500/5',
  Tech: 'from-cyan-500/15 to-sky-500/5',
  Art: 'from-amber-500/15 to-orange-500/5',
  Education: 'from-emerald-500/15 to-teal-500/5',
  News: 'from-slate-500/15 to-gray-500/5',
  Lifestyle: 'from-rose-500/15 to-pink-500/5',
  Sports: 'from-lime-500/15 to-green-500/5',
  Business: 'from-stone-500/15 to-neutral-500/5',
  General: 'from-emerald-500/15 to-teal-500/5',
}

export function DiscoverPanel() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [category, setCategory] = useState<string>('')
  const [data, setData] = useState<DiscoverResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300)
    return () => clearTimeout(t)
  }, [query])

  const fetchChannels = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (debounced) params.set('q', debounced)
      if (category) params.set('category', category)
      params.set('limit', '30')
      const res = await api<DiscoverResponse>(`/api/channels?${params.toString()}`)
      setData(res)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось загрузить каналы')
    } finally {
      setLoading(false)
    }
  }, [debounced, category])

  useEffect(() => {
    fetchChannels()
  }, [fetchChannels])

  const channels = data?.channels ?? []
  const categories = data?.categories ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Лента каналов</h1>
        <p className="text-muted-foreground mt-1">
          Открывайте каналы других пользователей. Нажмите на канал, чтобы посмотреть подробнее.
        </p>
      </div>

      {/* Search + filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию, описанию или тегам…"
            className="pl-9 h-11"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`rounded-full px-3 py-1.5 text-sm border transition-colors ${
              category === ''
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background hover:bg-accent border-border'
            }`}
          >
            Все
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-sm border transition-colors ${
                category === c
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background hover:bg-accent border-border'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-24 w-full rounded-none" />
              <CardContent className="p-4 pt-0 space-y-3">
                <div className="flex items-end gap-3 -mt-8">
                  <Skeleton className="h-14 w-14 rounded-2xl ring-2 ring-background" />
                  <div className="space-y-2 flex-1 pb-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-6 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : channels.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center text-center text-muted-foreground">
            <Inbox className="h-10 w-10 mb-3 opacity-50" />
            <p className="font-medium">Каналы не найдены</p>
            <p className="text-sm">Попробуйте изменить запрос или категорию.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Найдено каналов: <span className="font-medium text-foreground">{data?.total ?? 0}</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {channels.map((c, idx) => {
              const accent = ACCENT[c.category] ?? ACCENT.General
              const tagList = c.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3)
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                >
                  <Link href={`/c/${c.slug}`} className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl">
                    <Card className="h-full overflow-hidden border-border/70 group-hover:shadow-lg group-hover:-translate-y-1 group-hover:border-primary/30 transition-all duration-200">
                      <CardContent className="p-0 flex flex-col h-full">
                        {/* Banner with subtle accent tint */}
                        <div className="relative h-24 w-full">
                          {c.backgroundUrl ? (
                            <img
                              src={c.backgroundUrl}
                              alt=""
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className={`absolute inset-0 bg-gradient-to-br ${accent}`}
                              style={{ backgroundColor: c.backgroundUrl ? undefined : c.avatarColor }}
                            >
                              <div
                                className="absolute inset-0 opacity-90"
                                style={{ background: `linear-gradient(135deg, ${c.avatarColor}, ${c.avatarColor}99)` }}
                              />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                          {/* Category chip */}
                          <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-black/40 backdrop-blur px-2.5 py-0.5 text-[11px] font-medium text-white border border-white/15">
                            {c.category}
                          </span>
                          {/* Open icon */}
                          <span className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 backdrop-blur text-white opacity-0 group-hover:opacity-100 transition-opacity">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>

                        <div className="p-4 pt-0 flex flex-col flex-1">
                          <div className="flex items-end gap-3 -mt-9 relative z-10">
                            {c.logoUrl ? (
                              <img
                                src={c.logoUrl}
                                alt={c.name}
                                className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-4 ring-background shadow-md transition-transform group-hover:scale-105"
                              />
                            ) : (
                              <div
                                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white ring-4 ring-background shadow-md transition-transform group-hover:scale-105"
                                style={{ backgroundColor: c.avatarColor }}
                              >
                                {c.name.trim().charAt(0).toUpperCase() || '?'}
                              </div>
                            )}
                            <div className="min-w-0 flex-1 pb-1.5">
                              <h3 className="font-semibold truncate leading-tight">{c.name}</h3>
                              <p className="text-xs text-muted-foreground truncate mt-0.5">
                                @{c.owner.username}
                              </p>
                            </div>
                          </div>

                          <p className="text-sm text-muted-foreground mt-3 line-clamp-2 flex-1 leading-relaxed">
                            {c.description || 'Описание не задано.'}
                          </p>

                          {tagList.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {tagList.map((t) => (
                                <Badge key={t} variant="secondary" className="text-[11px] font-normal">#{t}</Badge>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/60">
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Users className="h-3.5 w-3.5" />
                              {formatSubscribers(c.subscriberCount)}
                            </span>
                            <span className="text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                              Открыть →
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
