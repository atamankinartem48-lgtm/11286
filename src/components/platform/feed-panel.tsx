'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Loader2, Inbox, TrendingUp, Clock, MessageCircle, X,
  Sparkles, Hash, SlidersHorizontal,
} from 'lucide-react'
import { api, type Post } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PostCard } from '@/components/platform/post-card'
import { toast } from 'sonner'

type FeedPost = Post & {
  channel: {
    id: string
    name: string
    slug: string
    avatarColor: string
    logoUrl: string | null
    category: string
    owner: { username: string; displayName: string | null }
  }
}

type FeedResponse = {
  posts: FeedPost[]
  total: number
  categories: string[]
}

type Sort = 'recent' | 'popular' | 'discussed'

const SORTS: { value: Sort; label: string; icon: React.ReactNode }[] = [
  { value: 'recent', label: 'Новые', icon: <Clock className="h-3.5 w-3.5" /> },
  { value: 'popular', label: 'Популярные', icon: <TrendingUp className="h-3.5 w-3.5" /> },
  { value: 'discussed', label: 'Обсуждаемые', icon: <MessageCircle className="h-3.5 w-3.5" /> },
]

export function FeedPanel() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  const [data, setData] = useState<FeedResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300)
    return () => clearTimeout(t)
  }, [query])

  const fetchFeed = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (debounced) params.set('q', debounced)
      if (category) params.set('category', category)
      params.set('sort', sort)
      params.set('limit', '30')
      const res = await api<FeedResponse>(`/api/feed?${params.toString()}`)
      setData(res)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось загрузить ленту')
    } finally {
      setLoading(false)
    }
  }, [debounced, category, sort])

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  const posts = data?.posts ?? []
  const categories = data?.categories ?? []
  const total = data?.total ?? 0

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of posts) {
      for (const t of p.tags.split(',').map((s) => s.trim()).filter(Boolean)) {
        counts.set(t, (counts.get(t) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([t]) => t)
  }, [posts])

  const visiblePosts = useMemo(() => {
    if (activeTags.length === 0) return posts
    return posts.filter((p) => {
      const tags = p.tags.split(',').map((s) => s.trim()).filter(Boolean)
      return activeTags.every((at) => tags.includes(at))
    })
  }, [posts, activeTags])

  const toggleTag = (t: string) => {
    setActiveTags((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    )
  }

  const clearFilters = () => {
    setQuery('')
    setCategory('')
    setActiveTags([])
    setSort('recent')
  }

  const hasFilters = query || category || activeTags.length > 0 || sort !== 'recent'

  // ---------- Filters sidebar content (shared desktop/mobile) ----------
  const FiltersContent = (
    <div className="space-y-5">
      {/* Sort */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Сортировка</p>
        <div className="flex flex-col gap-1">
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setSort(s.value)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors text-left ${
                sort === s.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {s.icon}
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Категории</p>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setCategory('')}
              className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm transition-colors text-left ${
                category === '' ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-accent'
              }`}
            >
              Все
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm transition-colors text-left ${
                  category === c ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-accent'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Trending tags */}
      {trendingTags.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Hash className="h-3 w-3" />Популярные теги
          </p>
          <div className="flex flex-wrap gap-1.5">
            {trendingTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleTag(t)}
                className={`rounded-full px-2.5 py-1 text-xs border transition-colors ${
                  activeTags.includes(t)
                    ? 'bg-secondary text-secondary-foreground border-secondary'
                    : 'bg-background hover:bg-accent border-border text-muted-foreground'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active tags */}
      {activeTags.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Активные теги</p>
          <div className="flex flex-wrap gap-1.5">
            {activeTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleTag(t)}
                className="inline-flex items-center gap-1 rounded-full bg-secondary text-secondary-foreground px-2.5 py-1 text-xs"
              >
                #{t}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-3 w-3" />Сбросить все фильтры
        </button>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Лента постов</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Все публикации со всех публичных каналов.
        </p>
      </div>

      {/* Search bar (always visible, full width) */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию, тексту или тегам постов…"
          className="pl-9 pr-9 h-11"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Очистить"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Mobile filters toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Фильтры
          {hasFilters && <span className="h-2 w-2 rounded-full bg-primary" />}
        </button>
        {mobileFiltersOpen && (
          <div className="mt-3 rounded-xl border bg-card p-4">
            {FiltersContent}
          </div>
        )}
      </div>

      {/* Main: sidebar + feed */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-6">
            {FiltersContent}
          </div>
        </aside>

        {/* Feed column */}
        <div className="min-w-0 space-y-3">
          {/* Result count */}
          {!loading && (
            <p className="text-sm text-muted-foreground">
              {visiblePosts.length === total ? (
                <>Найдено постов: <span className="font-medium text-foreground">{total}</span></>
              ) : (
                <>Показано <span className="font-medium text-foreground">{visiblePosts.length}</span> из {total}</>
              )}
            </p>
          )}

          {/* Posts */}
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-md" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-40 w-full rounded-lg" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : visiblePosts.length === 0 ? (
            <Card>
              <CardContent className="py-16 flex flex-col items-center text-center text-muted-foreground">
                <Inbox className="h-10 w-10 mb-3 opacity-50" />
                <p className="font-medium">Посты не найдены</p>
                <p className="text-sm">
                  {hasFilters ? 'Попробуйте изменить запрос или сбросить фильтры.' : 'Пока ни один канал не опубликовал посты.'}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-3 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />Сбросить фильтры
                  </button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {visiblePosts.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Channel badge above the post card */}
                    <Link
                      href={`/c/${p.channel.slug}`}
                      className="inline-flex items-center gap-2 mb-1.5 ml-0.5 group"
                    >
                      {p.channel.logoUrl ? (
                        <img
                          src={p.channel.logoUrl}
                          alt={p.channel.name}
                          className="h-5 w-5 rounded object-cover ring-1 ring-border"
                        />
                      ) : (
                        <div
                          className="flex h-5 w-5 items-center justify-center rounded text-[9px] font-bold text-white"
                          style={{ backgroundColor: p.channel.avatarColor }}
                        >
                          {p.channel.name.trim().charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                      <span className="text-xs font-medium group-hover:underline truncate max-w-[180px]">
                        {p.channel.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground truncate hidden sm:inline">
                        @{p.channel.owner.username}
                      </span>
                    </Link>
                    <PostCard post={p} isOwner={false} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Load more hint */}
          {!loading && visiblePosts.length > 0 && visiblePosts.length >= 30 && (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground">
                Показаны первые {visiblePosts.length} постов. Уточните поиск, чтобы увидеть больше.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
