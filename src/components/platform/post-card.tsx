'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageCircle, Pin, Lock, MoreHorizontal,
  Trash2, Pencil, Layers,
} from 'lucide-react'
import type { Post, PostImage } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LikeButton } from '@/components/platform/like-button'
import { api } from '@/lib/api'
import { toast } from 'sonner'

function formatRelative(iso: string) {
  const now = Date.now()
  const t = new Date(iso).getTime()
  const diff = Math.max(0, now - t)
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'только что'
  if (min < 60) return `${min} мин назад`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} ч назад`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} дн назад`
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

type ImageFit = 'cover' | 'contain'
type GalleryLayout = 'auto' | 'masonry' | 'stack'

function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <img src={url} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
    </div>
  )
}

function ImgTile({
  img,
  fit,
  aspect,
  onOpen,
  overlay,
  className,
}: {
  img: PostImage
  fit: ImageFit
  aspect?: string
  onOpen: () => void
  overlay?: React.ReactNode
  className?: string
}) {
  const fitClass = fit === 'contain' ? 'object-contain bg-muted/40' : 'object-cover'
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`relative w-full overflow-hidden bg-muted block ${className ?? ''}`}
      style={aspect ? { aspectRatio: aspect } : undefined}
    >
      <img
        src={img.url}
        alt=""
        className={`absolute inset-0 h-full w-full ${fitClass} hover:scale-105 transition-transform duration-300`}
      />
      {overlay}
    </button>
  )
}

function Gallery({
  images,
  fit = 'cover',
  variant = 'grid',
  galleryLayout = 'auto',
}: {
  images: PostImage[]
  fit?: ImageFit
  variant?: 'grid' | 'hero' | 'side' | 'bg'
  galleryLayout?: GalleryLayout
}) {
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [carouselIdx, setCarouselIdx] = useState(0)
  const [stackIdx, setStackIdx] = useState(0)
  if (images.length === 0) return null

  const openAt = (i: number) => setLightbox(images[i].url)

  // Hero: single big image (used by media-top with 1 image, or any single image).
  if (variant === 'hero' || images.length === 1) {
    return (
      <>
        <ImgTile img={images[0]} fit={fit} aspect="16 / 9" onOpen={() => openAt(0)} />
        {lightbox && <Lightbox url={lightbox} onClose={() => setLightbox(null)} />}
      </>
    )
  }

  // bg: background carousel for media-bg layout — lets the user switch the
  // background image via dots when there are multiple images.
  if (variant === 'bg') {
    const count = images.length
    const go = (dir: number) => setCarouselIdx((i) => (i + dir + count) % count)
    return (
      <>
        <div className="absolute inset-0 overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.img
              key={carouselIdx}
              src={images[carouselIdx].url}
              alt=""
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); go(-1) }}
                className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
                aria-label="Предыдущее фото"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); go(1) }}
                className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
                aria-label="Следующее фото"
              >
                ›
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setCarouselIdx(i) }}
                    className={`h-2 rounded-full transition-all ${
                      i === carouselIdx ? 'w-5 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
                    }`}
                    aria-label={`Фото ${i + 1}`}
                  />
                ))}
              </div>
              <span className="absolute top-3 right-3 rounded-full bg-black/50 text-white text-xs px-2 py-0.5">
                {carouselIdx + 1} / {count}
              </span>
            </>
          )}
        </div>
        {lightbox && <Lightbox url={lightbox} onClose={() => setLightbox(null)} />}
      </>
    )
  }

  // Side: vertical strip (media-left/right on desktop).
  if (variant === 'side') {
    return (
      <>
        <div className="flex flex-col gap-1">
          {images.slice(0, 4).map((img, i) => {
            const isLast = i === 3 && images.length > 4
            return (
              <ImgTile
                key={img.id}
                img={img}
                fit={fit}
                aspect="4 / 3"
                onOpen={() => openAt(i)}
                overlay={
                  isLast ? (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-semibold text-lg">
                      +{images.length - 4}
                    </div>
                  ) : null
                }
              />
            )
          })}
        </div>
        {lightbox && <Lightbox url={lightbox} onClose={() => setLightbox(null)} />}
      </>
    )
  }

  // ---------- Multi-image layouts ----------
  const count = images.length
  // `auto` picks the best layout based on count:
  //   2-4 → masonry (compact), 5+ → stack (cleaner for many images).
  const mode: GalleryLayout =
    galleryLayout === 'auto'
      ? count >= 5
        ? 'stack'
        : 'masonry'
      : galleryLayout

  // Stack: interactive deck of cards — click a card to bring it to the front,
  // use ‹ › arrows to cycle. Up to 4 visible cards fanned bottom-right.
  if (mode === 'stack') {
    const showCount = Math.min(4, count)
    // Order so the active card is on top, others fan behind it.
    const order = images.slice(0, showCount).map((_, i) => i)
    // Reorder so active is last in render (highest z-index via DOM order + z).
    const sorted = order
      .map((i) => ({ img: images[i], originalIndex: i }))
      .sort((a, b) => {
        // active last (on top), others keep relative order behind.
        if (a.originalIndex === stackIdx) return 1
        if (b.originalIndex === stackIdx) return -1
        return b.originalIndex - a.originalIndex // newer on top of older behind
      })
    const offset = 14
    const go = (dir: number) =>
      setStackIdx((i) => (i + dir + count) % count)

    return (
      <>
        <div
          className="relative"
          style={{
            paddingRight: offset * (showCount - 1) + 6,
            paddingBottom: offset * (showCount - 1) + 6,
          }}
        >
          {/* The active image as a large card */}
          <div
            className="relative w-full rounded-xl overflow-hidden bg-muted"
            style={{ aspectRatio: '1 / 1', boxShadow: '0 10px 28px rgba(0,0,0,0.30)' }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.img
                key={stackIdx}
                src={images[stackIdx].url}
                alt=""
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
              />
            </AnimatePresence>
            {/* Tap to open full view */}
            <button
              type="button"
              onClick={() => openAt(stackIdx)}
              className="absolute inset-0 z-[1]"
              aria-label="Открыть фото"
            />
            {/* Prev / next */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); go(-1) }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors z-10"
                  aria-label="Предыдущее"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); go(1) }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors z-10"
                  aria-label="Следующее"
                >
                  ›
                </button>
                <span className="absolute top-2 right-2 z-10 rounded-full bg-black/60 text-white text-xs px-2 py-0.5 flex items-center gap-1 pointer-events-none">
                  <Layers className="h-3 w-3" /> {stackIdx + 1}/{count}
                </span>
              </>
            )}
          </div>

          {/* Fanned thumbnails behind / to the bottom-right */}
          {count > 1 && (
            <div className="absolute inset-0 pointer-events-none" aria-hidden>
              {sorted
                .filter((s) => s.originalIndex !== stackIdx)
                .map((s, i) => {
                  const back = i + 1 // 1..N behind
                  return (
                    <div
                      key={s.img.id}
                      className="absolute top-0 left-0 w-full rounded-xl overflow-hidden bg-muted"
                      style={{
                        aspectRatio: '1 / 1',
                        transform: `translate(${back * offset}px, ${back * offset}px)`,
                        zIndex: showCount - back,
                        boxShadow: '0 6px 16px rgba(0,0,0,0.25)',
                        border: '2px solid var(--background)',
                        opacity: 0.92,
                      }}
                    >
                      <img
                        src={s.img.url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </div>
                  )
                })}
            </div>
          )}

          {/* Clickable thumbnails strip below to jump to a specific image */}
          {count > 1 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setStackIdx(i)}
                  className={`relative h-12 w-12 shrink-0 rounded-md overflow-hidden bg-muted transition-all ${
                    i === stackIdx ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105' : 'opacity-60 hover:opacity-100'
                  }`}
                  aria-label={`Фото ${i + 1}`}
                  aria-current={i === stackIdx}
                >
                  <img src={img.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        {lightbox && <Lightbox url={lightbox} onClose={() => setLightbox(null)} />}
      </>
    )
  }

  // Masonry (default): CSS columns with natural image heights.
  return (
    <>
      <div className="columns-2 gap-1 rounded-lg overflow-hidden bg-muted/30 [&>*]:mb-1 [&>*]:break-inside-avoid">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => openAt(i)}
            className="relative w-full overflow-hidden bg-muted block"
          >
            <img
              src={img.url}
              alt=""
              className={`w-full h-auto ${fit === 'contain' ? 'object-contain' : 'object-cover'} hover:scale-105 transition-transform duration-300`}
            />
          </button>
        ))}
      </div>
      {lightbox && <Lightbox url={lightbox} onClose={() => setLightbox(null)} />}
    </>
  )
}

function renderContent(text: string) {
  const lines = text.split('\n')
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    return (
      <p key={i} className={i > 0 ? 'mt-2' : ''}>
        {parts.map((p, j) => {
          if (p.startsWith('**') && p.endsWith('**')) {
            return <strong key={j}>{p.slice(2, -2)}</strong>
          }
          return <span key={j}>{p}</span>
        })}
      </p>
    )
  })
}

export function PostCard({
  post,
  isOwner,
  onEdit,
  onDeleted,
}: {
  post: Post
  isOwner: boolean
  onEdit?: (post: Post) => void
  onDeleted?: (id: string) => void
}) {
  const [liked, setLiked] = useState(post.liked ?? false)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [deleting, setDeleting] = useState(false)
  const [liking, setLiking] = useState(false)

  const tagList = post.tags.split(',').map((t) => t.trim()).filter(Boolean)
  const hasBg = post.background !== 'none'
  const hasImages = post.images.length > 0
  const fit = post.imageFit

  const cardStyle: React.CSSProperties = hasBg
    ? post.background === 'gradient'
      ? { background: `linear-gradient(135deg, ${post.accentColor}, ${post.accentColor}77)` }
      : { backgroundColor: `${post.accentColor}1a` }
    : {}

  const like = async () => {
    if (liking) return
    setLiking(true)
    // Optimistic toggle.
    const prevLiked = liked
    setLiked(!prevLiked)
    setLikeCount((c) => c + (prevLiked ? -1 : 1))
    try {
      const res = await api<{ likeCount: number; liked: boolean }>(`/api/posts/${post.id}/like`, { method: 'POST' })
      setLikeCount(res.likeCount)
      setLiked(res.liked)
    } catch {
      // Revert optimistic update on error.
      setLiked(prevLiked)
      setLikeCount((c) => c + (prevLiked ? 1 : -1))
      toast.error('Не удалось поставить лайк')
    } finally {
      setLiking(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api(`/api/posts/${post.id}`, { method: 'DELETE' })
      toast.success('Пост удалён')
      onDeleted?.(post.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось удалить')
    } finally {
      setDeleting(false)
    }
  }

  const align = post.textAlign === 'center' ? 'text-center' : 'text-left'
  const onDark = post.background === 'gradient'
  const layout = post.layout
  const isMediaBg = layout === 'media-bg' && hasImages

  // ---------- Header (shared) ----------
  const Header = (
    <div className="flex items-center justify-between gap-3 mb-3">
      <div className="flex items-center gap-2 flex-wrap">
        {post.pinned && (
          <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
            <Pin className="h-3 w-3" />Закреплён
          </Badge>
        )}
        {post.status === 'draft' && (
          <Badge variant="outline" className="gap-1">
            <Lock className="h-3 w-3" />Черновик
          </Badge>
        )}
        <span className={`text-xs ${onDark || isMediaBg ? 'text-white/80' : 'text-muted-foreground'}`}>
          {formatRelative(post.createdAt)}
        </span>
      </div>
      {isOwner && (onEdit || onDeleted) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className={`h-8 w-8 ${onDark || isMediaBg ? 'text-white/80 hover:bg-white/10' : 'text-muted-foreground'}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(post)}>
                <Pencil className="h-4 w-4 mr-2" />Редактировать
              </DropdownMenuItem>
            )}
            {onDeleted && (
              <DropdownMenuItem onClick={handleDelete} disabled={deleting} className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />Удалить
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )

  // ---------- Text block (title + content) ----------
  const TextBlock = (
    <div className={isMediaBg ? 'relative z-10 p-3.5' : ''}>
      {post.title && (
        <h3 className={`font-bold text-base leading-tight mb-1.5 ${align} ${onDark || isMediaBg ? 'text-white' : ''}`}>
          {post.title}
        </h3>
      )}
      {post.content && (
        <div className={`text-sm leading-relaxed whitespace-pre-wrap ${align} ${onDark || isMediaBg ? 'text-white/90' : 'text-foreground/90'}`}>
          {renderContent(post.content)}
        </div>
      )}
    </div>
  )

  // ---------- Tags ----------
  const Tags = tagList.length > 0 ? (
    <div className="flex flex-wrap gap-1 mt-2">
      {tagList.map((t) => (
        <Badge key={t} variant="secondary" className={`text-[11px] px-1.5 py-0 ${onDark || isMediaBg ? 'bg-white/20 text-white hover:bg-white/20' : ''}`}>
          #{t}
        </Badge>
      ))}
    </div>
  ) : null

  // ---------- Footer ----------
  const Footer = (
    <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-border/40">
      <LikeButton
        liked={liked}
        likeCount={likeCount}
        onToggle={like}
        disabled={liking}
        variant={onDark || isMediaBg ? 'onDark' : 'default'}
      />
      <span className={`flex items-center gap-1.5 text-sm ${onDark || isMediaBg ? 'text-white/80' : 'text-muted-foreground'}`}>
        <MessageCircle className="h-4 w-4" />
        {post.commentsEnabled ? 'Комментарии' : 'Выключены'}
      </span>
    </div>
  )

  // ========== media-bg: image as full-bleed background ==========
  if (isMediaBg) {
    return (
      <article className="relative rounded-2xl border border-border/70 overflow-hidden shadow-sm min-h-[280px]">
        <Gallery images={post.images} fit="cover" variant="bg" galleryLayout={post.galleryLayout} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/30 pointer-events-none" />
        <div className="relative z-10 p-3.5 flex flex-col min-h-[240px]">
          {Header}
          <div className="flex-1">
            {TextBlock}
            {Tags}
          </div>
          {Footer}
        </div>
      </article>
    )
  }

  // ========== media-top: image above text (full bleed, no padding around image) ==========
  if (layout === 'media-top' && hasImages) {
    return (
      <article
        className="rounded-2xl border border-border/70 overflow-hidden shadow-sm"
        style={cardStyle}
      >
        <div className="h-1.5 w-full" style={{ backgroundColor: post.accentColor }} />
        {/* First image as hero, rest below in the chosen gallery layout. */}
        <Gallery images={post.images} fit={fit} variant="hero" galleryLayout={post.galleryLayout} />
        <div className="p-3.5">
          {Header}
          {TextBlock}
          {post.images.length > 1 && (
            <div className="mt-3">
              <Gallery images={post.images.slice(1)} fit={fit} variant="grid" galleryLayout={post.galleryLayout} />
            </div>
          )}
          {Tags}
          {Footer}
        </div>
      </article>
    )
  }

  // ========== media-left / media-right: side-by-side on desktop, stacked on mobile ==========
  if ((layout === 'media-left' || layout === 'media-right') && hasImages) {
    const isLeft = layout === 'media-left'
    return (
      <article
        className="rounded-2xl border border-border/70 overflow-hidden shadow-sm"
        style={cardStyle}
      >
        <div className="h-1.5 w-full" style={{ backgroundColor: post.accentColor }} />
        {/* Desktop: 2-col. Mobile: stacked (image first regardless of side). */}
        <div className="flex flex-col md:grid md:grid-cols-2">
          <div className={`bg-muted ${isLeft ? 'md:order-1' : 'md:order-2'}`}>
            <Gallery images={post.images} fit={fit} variant="side" galleryLayout={post.galleryLayout} />
          </div>
          <div className={`p-3.5 flex flex-col ${isLeft ? 'md:order-2' : 'md:order-1'}`}>
            {Header}
            {TextBlock}
            {Tags}
            <div className="mt-auto">{Footer}</div>
          </div>
        </div>
      </article>
    )
  }

  // ========== classic (default) ==========
  return (
    <article
      className="rounded-2xl border border-border/70 overflow-hidden shadow-sm"
      style={cardStyle}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: post.accentColor }} />
      <div className="p-3.5">
        {Header}
        {TextBlock}
        {hasImages && (
          <div className="mt-3">
            <Gallery images={post.images} fit={fit} variant="grid" galleryLayout={post.galleryLayout} />
          </div>
        )}
        {Tags}
        {Footer}
      </div>
    </article>
  )
}
