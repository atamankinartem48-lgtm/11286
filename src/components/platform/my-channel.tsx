'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Loader2, Save, Eye, EyeOff, Users, Calendar, Link as LinkIcon,
  Trash2, Upload, ImagePlus, ExternalLink,
} from 'lucide-react'
import { useAuth } from '@/stores/auth-store'
import { api, formatSubscribers, type MyChannel } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { toast } from 'sonner'

const CATEGORIES = [
  'General', 'Music', 'Gaming', 'Tech', 'Art',
  'Education', 'News', 'Lifestyle', 'Sports', 'Business',
]

const PALETTE = [
  '#10b981', '#f97316', '#eab308', '#ef4444', '#ec4899',
  '#a855f7', '#06b6d4', '#14b8a6', '#84cc16', '#6366f1',
]

export function MyChannelPanel() {
  const { channel, setChannel } = useAuth()

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('General')
  const [tags, setTags] = useState('')
  const [avatarColor, setAvatarColor] = useState('#10b981')
  const [isPublic, setIsPublic] = useState(true)
  const [saving, setSaving] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingBg, setUploadingBg] = useState(false)

  const logoInputRef = useRef<HTMLInputElement>(null)
  const bgInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (channel) {
      setName(channel.name)
      setSlug(channel.slug)
      setDescription(channel.description)
      setCategory(channel.category)
      setTags(channel.tags)
      setAvatarColor(channel.avatarColor)
      setIsPublic(channel.isPublic)
      setLogoUrl(channel.logoUrl)
      setBackgroundUrl(channel.backgroundUrl)
      setHydrated(true)
    }
  }, [channel])

  if (!channel) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-3" />
          Загрузка канала…
        </CardContent>
      </Card>
    )
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api<{ channel: MyChannel }>(`/api/channels/${channel.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name, slug, description, category, tags, avatarColor, isPublic,
        }),
      })
      setChannel(res.channel)
      toast.success('Канал обновлён')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось сохранить')
    } finally {
      setSaving(false)
    }
  }

  const uploadImage = async (type: 'logo' | 'background', file: File) => {
    if (type === 'logo') setUploadingLogo(true)
    else setUploadingBg(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/channels/${channel.id}/upload?type=${type}`, {
        method: 'POST',
        body: fd,
        credentials: 'same-origin',
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(
          data && typeof data === 'object' && 'error' in data
            ? String((data as { error: unknown }).error)
            : 'Не удалось загрузить изображение'
        )
      }
      const updated = (data as { channel: MyChannel }).channel
      setChannel(updated)
      setLogoUrl(updated.logoUrl)
      setBackgroundUrl(updated.backgroundUrl)
      toast.success(type === 'logo' ? 'Логотип обновлён' : 'Фон обновлён')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка загрузки')
    } finally {
      if (type === 'logo') setUploadingLogo(false)
      else setUploadingBg(false)
    }
  }

  const removeImage = async (type: 'logo' | 'background') => {
    try {
      const res = await fetch(`/api/channels/${channel.id}/upload?type=${type}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error('Не удалось удалить')
      const updated = (data as { channel: MyChannel }).channel
      setChannel(updated)
      setLogoUrl(updated.logoUrl)
      setBackgroundUrl(updated.backgroundUrl)
      toast.success(type === 'logo' ? 'Логотип удалён' : 'Фон удалён')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка')
    }
  }

  const onLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) uploadImage('logo', f)
    e.target.value = ''
  }
  const onBgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) uploadImage('background', f)
    e.target.value = ''
  }

  const dirty =
    hydrated &&
    (name !== channel.name ||
      slug !== channel.slug ||
      description !== channel.description ||
      category !== channel.category ||
      tags !== channel.tags ||
      avatarColor !== channel.avatarColor ||
      isPublic !== channel.isPublic)

  const previewInitial = (name || '?').trim().charAt(0).toUpperCase()

  // ---------- Live preview (used in both columns) ----------
  const PreviewCard = (
    <motion.div
      key={`${avatarColor}-${name}-${logoUrl}-${backgroundUrl}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-xl border bg-card overflow-hidden shadow-sm"
    >
      <div className="relative h-28 sm:h-32 w-full bg-gradient-to-r from-emerald-100 to-teal-100 dark:from-emerald-950 dark:to-teal-950">
        {backgroundUrl && (
          <img src={backgroundUrl} alt="Фон канала" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>
      <div className="p-4 pt-0">
        <div className="flex items-end gap-4 -mt-10 relative z-10">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Логотип канала"
              className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-background shadow-sm"
            />
          ) : (
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl font-bold text-white shadow-sm ring-2 ring-background"
              style={{ backgroundColor: avatarColor }}
            >
              {previewInitial}
            </div>
          )}
          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold truncate text-lg">{name || 'Без названия'}</h3>
              {isPublic ? (
                <Badge variant="secondary" className="gap-1"><Eye className="h-3 w-3" />Публичный</Badge>
              ) : (
                <Badge variant="outline" className="gap-1"><EyeOff className="h-3 w-3" />Приватный</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <LinkIcon className="h-3 w-3" />/c/{slug || 'slug'}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-3 line-clamp-3">
          {description || 'Описание не задано.'}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <Badge variant="outline">{category}</Badge>
          {tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4).map((t) => (
            <Badge key={t} variant="secondary">#{t}</Badge>
          ))}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{formatSubscribers(channel.subscriberCount)}</span>
        </div>
      </div>
    </motion.div>
  )

  // ---------- Media uploads ----------
  const MediaCard = (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Логотип и фон</CardTitle>
        <CardDescription>Загрузите изображения с компьютера — они видны всем.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <input ref={logoInputRef} type="file" accept="image/*" hidden onChange={onLogoChange} />
        <input ref={bgInputRef} type="file" accept="image/*" hidden onChange={onBgChange} />

        {/* Logo */}
        <div className="flex items-center gap-4">
          {logoUrl ? (
            <img src={logoUrl} alt="Логотип" className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-border" />
          ) : (
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white"
              style={{ backgroundColor: avatarColor }}
            >
              {previewInitial}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Логотип</p>
            <p className="text-xs text-muted-foreground mb-2">Квадрат, до 8 МБ. Обрежется до 512×512.</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo} className="gap-1.5">
                {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {logoUrl ? 'Заменить' : 'Загрузить'}
              </Button>
              {logoUrl && (
                <Button type="button" variant="ghost" size="sm" onClick={() => removeImage('logo')} className="gap-1.5 text-muted-foreground">
                  <Trash2 className="h-4 w-4" />Удалить
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="h-px bg-border" />

        {/* Background */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Фоновое изображение</p>
            {backgroundUrl && (
              <Button type="button" variant="ghost" size="sm" onClick={() => removeImage('background')} className="gap-1.5 text-muted-foreground h-7">
                <Trash2 className="h-3.5 w-3.5" />Удалить
              </Button>
            )}
          </div>
          <div className="rounded-lg border overflow-hidden bg-muted/40">
            <div className="relative h-24 w-full bg-gradient-to-r from-emerald-100 to-teal-100 dark:from-emerald-950 dark:to-teal-950">
              {backgroundUrl && (
                <img src={backgroundUrl} alt="Фон" className="absolute inset-0 h-full w-full object-cover" />
              )}
              {!backgroundUrl && (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => bgInputRef.current?.click()} disabled={uploadingBg} className="gap-1.5">
              {uploadingBg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {backgroundUrl ? 'Заменить' : 'Загрузить'}
            </Button>
            <p className="text-xs text-muted-foreground">Широкий баннер, до 8 МБ. Обрежется до 1600×500.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  // ---------- Settings form ----------
  const SettingsCard = (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Настройки канала</CardTitle>
        <CardDescription>Название, описание, категория и видимость.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="ch-name">Название</Label>
            <Input id="ch-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Мой крутой канал" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ch-slug">Адрес канала</Label>
            <div className="flex items-center rounded-md border focus-within:ring-2 focus-within:ring-ring">
              <span className="pl-3 pr-1 text-sm text-muted-foreground select-none">/c/</span>
              <Input
                id="ch-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="my-channel"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ch-desc">Описание</Label>
          <Textarea id="ch-desc" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder="О чём ваш канал?" rows={3} />
          <p className="text-xs text-muted-foreground text-right">{description.length}/500</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="ch-cat">Категория</Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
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
          <div className="space-y-2">
            <Label htmlFor="ch-tags">Теги (через запятую)</Label>
            <Input id="ch-tags" value={tags} maxLength={120} onChange={(e) => setTags(e.target.value)} placeholder="музыка, подкаст, обзоры" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Цвет аватара</Label>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAvatarColor(c)}
                aria-label={`Цвет ${c}`}
                className={`h-9 w-9 rounded-full border-2 transition-transform ${
                  avatarColor === c ? 'border-foreground scale-110' : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          {logoUrl && (
            <p className="text-xs text-muted-foreground">Цвет используется, только если логотип не загружен.</p>
          )}
        </div>

        <div className="flex items-center justify-between rounded-lg border p-4">
          <div>
            <Label htmlFor="ch-public" className="cursor-pointer">Публичный канал</Label>
            <p className="text-sm text-muted-foreground">Виден в списке каналов для поиска.</p>
          </div>
          <Switch id="ch-public" checked={isPublic} onCheckedChange={setIsPublic} />
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Создан {new Date(channel.createdAt).toLocaleDateString('ru-RU')}
          </p>
          <Button onClick={handleSave} disabled={saving || !dirty}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Сохранить
          </Button>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left column: sticky preview + media (desktop) */}
      <div className="lg:col-span-5 space-y-6">
        <div className="lg:sticky lg:top-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2 hidden lg:flex">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Превью канала
              </p>
              <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-muted-foreground">
                <Link href={`/c/${channel.slug}`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Открыть страницу
                </Link>
              </Button>
            </div>
            {PreviewCard}
            <Button asChild variant="outline" size="sm" className="w-full mt-3 gap-1.5 lg:hidden">
              <Link href={`/c/${channel.slug}`}>
                <ExternalLink className="h-3.5 w-3.5" />
                Открыть страницу канала
              </Link>
            </Button>
          </div>
          {MediaCard}
        </div>
      </div>

      {/* Right column: settings */}
      <div className="lg:col-span-7">
        {SettingsCard}
      </div>
    </div>
  )
}
