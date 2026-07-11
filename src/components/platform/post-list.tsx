'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Plus, Inbox, MessageSquareOff } from 'lucide-react'
import { api, type Post } from '@/lib/api'
import { PostCard } from '@/components/platform/post-card'
import { PostComposer } from '@/components/platform/post-composer'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

export function PostList({
  channelId,
  isOwner,
}: {
  channelId: string
  isOwner: boolean
}) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [composing, setComposing] = useState(false)
  const [editing, setEditing] = useState<Post | null>(null)

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    try {
      const statusParam = isOwner ? 'all' : 'published'
      const res = await api<{ posts: Post[] }>(
        `/api/channels/${channelId}/posts?status=${statusParam}`
      )
      setPosts(res.posts)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось загрузить посты')
    } finally {
      setLoading(false)
    }
  }, [channelId, isOwner])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const handleSaved = (post: Post) => {
    setPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === post.id)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = post
        return next
      }
      return [post, ...prev]
    })
    // Re-sort: pinned first, then by date desc.
    setPosts((prev) =>
      [...prev].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
    )
    setComposing(false)
    setEditing(null)
  }

  const handleEdit = (post: Post) => {
    setEditing(post)
    setComposing(true)
  }

  const handleDeleted = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id))
  }

  const cancelCompose = () => {
    setComposing(false)
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Посты</h2>
          <p className="text-sm text-muted-foreground">
            {isOwner ? 'Управляйте постами вашего канала' : 'Публикации канала'}
          </p>
        </div>
        {isOwner && !composing && (
          <Button onClick={() => { setEditing(null); setComposing(true) }} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Новый пост
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {composing && isOwner && (
          <motion.div
            key="composer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <PostComposer
              channelId={channelId}
              editing={editing}
              onSaved={handleSaved}
              onCancel={cancelCompose}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Posts */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-32 w-full rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center text-center text-muted-foreground">
            <Inbox className="h-9 w-9 mb-3 opacity-50" />
            <p className="font-medium">Постов пока нет</p>
            <p className="text-sm">
              {isOwner ? 'Создайте первый пост — нажмите «Новый пост».' : 'В этом канале ещё нет публикаций.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <PostCard
                post={p}
                isOwner={isOwner}
                onEdit={handleEdit}
                onDeleted={handleDeleted}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
