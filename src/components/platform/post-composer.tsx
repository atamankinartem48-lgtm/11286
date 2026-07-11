'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Loader2, X, Upload, ImagePlus, Pin, PinOff, MessageCircle, AlignLeft,
  AlignCenter, Eye, EyeOff, Sparkles, Save, Trash2,
  LayoutTemplate, ImageUp, Square, RectangleHorizontal, RectangleVertical,
  Image as ImageIcon, Maximize2, GalleryVertical, Layers,
} from 'lucide-react'
import { api, type Post } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'

const ACCENT_PALETTE = [
  '#10b981', '#f97316', '#eab308', '#ef4444', '#ec4899',
  '#a855f7', '#06b6d4', '#14b8a6', '#84cc16', '#6366f1',
]

const BG_OPTIONS: { value: 'none' | 'solid' | 'gradient'; label: string; desc: string }[] = [
  { value: 'none', label: 'Без фона', desc: 'Чистая карточка' },
  { value: 'solid', label: 'Заливка', desc: 'Тонкий цветной тон' },
  { value: 'gradient', label: 'Градиент', desc: 'Яркий акцент' },
]

const LAYOUT_OPTIONS: {
  value: Post['layout']
  label: string
  desc: string
  icon: React.ReactNode
}[] = [
  { value: 'classic', label: 'Классика', desc: 'Текст, затем фото', icon: <LayoutTemplate className="h-4 w-4" /> },
  { value: 'media-top', label: 'Фото сверху', desc: 'Большое фото над текстом', icon: <RectangleHorizontal className="h-4 w-4" /> },
  { value: 'media-left', label: 'Фото слева', desc: 'Фото и текст рядом', icon: <RectangleHorizontal className="h-4 w-4 rotate-90" /> },
  { value: 'media-right', label: 'Фото справа', desc: 'Текст и фото рядом', icon: <RectangleHorizontal className="h-4 w-4 -rotate-90" /> },
  { value: 'media-bg', label: 'Фото-фон', desc: 'Текст поверх фото', icon: <Maximize2 className="h-4 w-4" /> },
]

const FIT_OPTIONS: { value: Post['imageFit']; label: string; desc: string }[] = [
  { value: 'cover', label: 'Заполнение', desc: 'Обрезать по рамке' },
  { value: 'contain', label: 'Вписать', desc: 'Показать целиком' },
]

const GALLERY_OPTIONS: {
  value: Post['galleryLayout']
  label: string
  desc: string
  icon: React.ReactNode
}[] = [
  { value: 'auto', label: 'Авто', desc: 'Каскад ≤4, стопка 5+', icon: <Sparkles className="h-4 w-4" /> },
  { value: 'masonry', label: 'Каскад', desc: 'Как Pinterest', icon: <GalleryVertical className="h-4 w-4" /> },
  { value: 'stack', label: 'Стопка', desc: 'Интерактивная колода', icon: <Layers className="h-4 w-4" /> },
]

export function PostComposer({
  channelId,
  editing,
  onSaved,
  onCancel,
}: {
  channelId: string
  editing: Post | null
  onSaved: (post: Post) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')
  const [accentColor, setAccentColor] = useState('#10b981')
  const [background, setBackground] = useState<'none' | 'solid' | 'gradient'>('none')
  const [textAlign, setTextAlign] = useState<'left' | 'center'>('left')
  const [layout, setLayout] = useState<Post['layout']>('classic')
  const [imageFit, setImageFit] = useState<Post['imageFit']>('cover')
  const [galleryLayout, setGalleryLayout] = useState<Post['galleryLayout']>('auto')
  const [status, setStatus] = useState<'published' | 'draft'>('published')
  const [pinned, setPinned] = useState(false)
  const [commentsEnabled, setCommentsEnabled] = useState(true)
  const [images, setImages] = useState<Post['images']>([])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setTitle(editing.title)
      setContent(editing.content)
      setTags(editing.tags)
      setAccentColor(editing.accentColor)
      setBackground(editing.background)
      setTextAlign(editing.textAlign)
      setLayout(editing.layout)
      setImageFit(editing.imageFit)
      setGalleryLayout(editing.galleryLayout)
      setStatus(editing.status)
      setPinned(editing.pinned)
      setCommentsEnabled(editing.commentsEnabled)
      setImages(editing.images)
    } else {
      setTitle(''); setContent(''); setTags('')
      setAccentColor('#10b981'); setBackground('none'); setTextAlign('left')
      setLayout('classic'); setImageFit('cover'); setGalleryLayout('auto')
      setStatus('published'); setPinned(false); setCommentsEnabled(true)
      setImages([])
    }
  }, [editing])

  const uploadImage = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      // If editing an existing post, upload to that post immediately.
      // If creating a new post, we save it first (as draft if needed), then upload.
      let postId = editing?.id
      if (!postId) {
        // Create a draft shell to attach images to.
        const created = await api<{ post: Post }>(`/api/channels/${channelId}/posts`, {
          method: 'POST',
          body: JSON.stringify({ title: title || '', content: content || '', status: 'draft' }),
        })
        postId = created.post.id
        // Switch to edit mode silently by mutating editing via onSaved later; for now keep local.
        // We'll treat subsequent saves as updates.
        editingRef.current = created.post
      }
      const res = await fetch(`/api/posts/${postId}/images`, {
        method: 'POST',
        body: fd,
        credentials: 'same-origin',
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Не удалось загрузить')
      setImages((prev) => [...prev, data.image])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка загрузки')
    } finally {
      setUploading(false)
    }
  }

  const editingRef = useRef<Post | null>(editing)
  useEffect(() => { editingRef.current = editing }, [editing])

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    files.forEach(uploadImage)
    e.target.value = ''
  }

  const removeImage = async (imageId: string) => {
    const postId = editingRef.current?.id
    if (!postId) {
      setImages((prev) => prev.filter((i) => i.id !== imageId))
      return
    }
    try {
      await api(`/api/posts/${postId}/images/${imageId}`, { method: 'DELETE' })
      setImages((prev) => prev.filter((i) => i.id !== imageId))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось удалить')
    }
  }

  const handleSave = async (publishAs: 'published' | 'draft') => {
    if (!title.trim() && !content.trim() && images.length === 0) {
      toast.error('Добавьте заголовок, текст или изображение')
      return
    }
    setSaving(true)
    const payload = {
      title, content, tags,
      accentColor, background, textAlign, layout, imageFit, galleryLayout,
      status: publishAs,
      pinned, commentsEnabled,
    }
    try {
      const postId = editingRef.current?.id
      let saved: Post
      if (postId) {
        const res = await api<{ post: Post }>(`/api/posts/${postId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        saved = res.post
      } else {
        const res = await api<{ post: Post }>(`/api/channels/${channelId}/posts`, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        saved = res.post
      }
      onSaved(saved)
      toast.success(publishAs === 'published' ? 'Пост опубликован' : 'Сохранено в черновики')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось сохранить')
    } finally {
      setSaving(false)
    }
  }

  const onDark = background === 'gradient'

  return (
    <Card className="overflow-hidden">
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
      <CardContent className="p-0">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
          <p className="font-medium text-sm">
            {editing ? 'Редактирование поста' : 'Новый пост'}
          </p>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Live preview */}
        <div className="p-4 bg-muted/20 border-b">
          <div
            className="rounded-xl border overflow-hidden"
            style={
              background === 'gradient'
                ? { background: `linear-gradient(135deg, ${accentColor}, ${accentColor}77)` }
                : background === 'solid'
                  ? { backgroundColor: `${accentColor}14` }
                  : { backgroundColor: 'var(--background)' }
            }
          >
            <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />
            <div className="p-4">
              {title && (
                <h3 className={`font-bold text-lg leading-tight mb-1 ${textAlign === 'center' ? 'text-center' : ''} ${onDark ? 'text-white' : ''}`}>
                  {title}
                </h3>
              )}
              {content && (
                <p className={`text-sm whitespace-pre-wrap ${textAlign === 'center' ? 'text-center' : ''} ${onDark ? 'text-white/90' : 'text-muted-foreground'}`}>
                  {content.slice(0, 240)}{content.length > 240 ? '…' : ''}
                </p>
              )}
              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-1 mt-2">
                  {images.slice(0, 3).map((img) => (
                    <div key={img.id} className="relative aspect-square rounded overflow-hidden bg-muted">
                      <img src={img.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
              {!title && !content && images.length === 0 && (
                <p className={`text-sm ${onDark ? 'text-white/60' : 'text-muted-foreground'} ${textAlign === 'center' ? 'text-center' : ''}`}>
                  Предпросмотр появится здесь…
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="p-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="post-title">Заголовок</Label>
            <Input
              id="post-title"
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="О чём ваш пост?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-content">Текст</Label>
            <Textarea
              id="post-content"
              value={content}
              maxLength={8000}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Поделитесь мыслями… Можно использовать **жирный** текст"
              rows={5}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTextAlign('left')}
                  className={`p-1.5 rounded ${textAlign === 'left' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent text-muted-foreground'}`}
                  aria-label="По левому краю"
                >
                  <AlignLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setTextAlign('center')}
                  className={`p-1.5 rounded ${textAlign === 'center' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent text-muted-foreground'}`}
                  aria-label="По центру"
                >
                  <AlignCenter className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">{content.length}/8000</p>
            </div>
          </div>

          {/* Images */}
          <div className="space-y-2">
            <Label>Изображения</Label>
            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {images.map((img, i) => (
                  <div key={img.id} className="relative group aspect-square rounded-lg overflow-hidden border bg-muted">
                    <img src={img.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="absolute top-1 left-1 text-[10px] bg-black/60 text-white rounded px-1.5 py-0.5">{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={uploading || images.length >= 10}
              className="gap-1.5 w-full"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {images.length >= 10 ? 'Максимум 10 изображений' : 'Добавить изображения'}
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-tags">Теги (через запятую)</Label>
            <Input
              id="post-tags"
              value={tags}
              maxLength={200}
              onChange={(e) => setTags(e.target.value)}
              placeholder="новости, обновление, идея"
            />
          </div>

          {/* Accent color */}
          <div className="space-y-2">
            <Label>Акцентный цвет</Label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  aria-label={c}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${accentColor === c ? 'border-foreground scale-110' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Background style */}
          <div className="space-y-2">
            <Label>Стиль фона</Label>
            <div className="grid grid-cols-3 gap-2">
              {BG_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setBackground(o.value)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${background === o.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'}`}
                >
                  <p className="text-sm font-medium">{o.label}</p>
                  <p className="text-[11px] text-muted-foreground">{o.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Layout */}
          <div className="space-y-2">
            <Label>Расположение элементов</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LAYOUT_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setLayout(o.value)}
                  className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors ${layout === o.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'}`}
                >
                  <span className={layout === o.value ? 'text-primary' : 'text-muted-foreground'}>{o.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-tight">{o.label}</span>
                    <span className="block text-[11px] text-muted-foreground leading-tight">{o.desc}</span>
                  </span>
                </button>
              ))}
            </div>
            {layout !== 'classic' && images.length === 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Этот макет требует хотя бы одно изображение.
              </p>
            )}
            {layout === 'media-bg' && images.length > 1 && (
              <p className="text-xs text-muted-foreground">
                Фото будут переключаться стрелками на фоне поста.
              </p>
            )}
            {layout === 'media-top' && images.length > 1 && (
              <p className="text-xs text-muted-foreground">
                Первое фото — крупно сверху, остальные — ниже в выбранной раскладке.
              </p>
            )}
            {(layout === 'media-left' || layout === 'media-right') && images.length > 4 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                В боковой колонке поместится до 4 фото, остальные — в просмотре по клику.
              </p>
            )}
          </div>

          {/* Image fit (only when images exist) */}
          {images.length > 0 && (
            <div className="space-y-2">
              <Label>Как вписывать изображения</Label>
              <div className="grid grid-cols-2 gap-2">
                {FIT_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setImageFit(o.value)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${imageFit === o.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'}`}
                  >
                    <span className="block text-sm font-medium">{o.label}</span>
                    <span className="block text-[11px] text-muted-foreground">{o.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Gallery layout (only when 2+ images) */}
          {images.length >= 2 && (
            <div className="space-y-2">
              <Label>Раскладка нескольких изображений</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GALLERY_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setGalleryLayout(o.value)}
                    className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors ${galleryLayout === o.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'}`}
                  >
                    <span className={galleryLayout === o.value ? 'text-primary' : 'text-muted-foreground'}>{o.icon}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-tight">{o.label}</span>
                      <span className="block text-[11px] text-muted-foreground leading-tight">{o.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Toggles */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setPinned(!pinned)}
              className={`w-full flex items-center justify-between rounded-lg border p-3 transition-colors ${pinned ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/20' : 'hover:bg-accent'}`}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                {pinned ? <Pin className="h-4 w-4 text-amber-600" /> : <PinOff className="h-4 w-4 text-muted-foreground" />}
                Закрепить вверху канала
              </span>
              <Switch checked={pinned} onCheckedChange={setPinned} />
            </button>

            <button
              type="button"
              onClick={() => setCommentsEnabled(!commentsEnabled)}
              className="w-full flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-accent"
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <MessageCircle className="h-4 w-4 text-muted-foreground" />
                Разрешить комментарии
              </span>
              <Switch checked={commentsEnabled} onCheckedChange={setCommentsEnabled} />
            </button>

            <button
              type="button"
              onClick={() => setStatus(status === 'published' ? 'draft' : 'published')}
              className={`w-full flex items-center justify-between rounded-lg border p-3 transition-colors ${status === 'draft' ? 'border-muted-foreground/30 bg-muted/30' : 'hover:bg-accent'}`}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                {status === 'published' ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                {status === 'published' ? 'Виден всем' : 'Черновик (только вам)'}
              </span>
              <Switch checked={status === 'published'} onCheckedChange={(v) => setStatus(v ? 'published' : 'draft')} />
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSave('draft')}
              disabled={saving}
              className="flex-1 gap-1.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Черновик
            </Button>
            <Button
              type="button"
              onClick={() => handleSave('published')}
              disabled={saving}
              className="flex-1 gap-1.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Опубликовать
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
