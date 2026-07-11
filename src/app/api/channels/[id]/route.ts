import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getCurrentUser, slugify } from '@/lib/auth'
import { fileUrl } from '@/lib/file-storage'

const UpdateSchema = z.object({
  name: z.string().min(2, 'Минимум 2 символа').max(60).optional(),
  description: z.string().max(500).optional(),
  category: z.string().min(1).max(40).optional(),
  tags: z.string().max(120).optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Цвет должен быть в формате #RRGGBB')
    .optional(),
  isPublic: z.boolean().optional(),
  slug: z
    .string()
    .min(3, 'Минимум 3 символа')
    .max(40)
    .regex(/^[a-z0-9-]+$/, 'Только строчные буквы, цифры и дефис')
    .optional(),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const channel = await db.channel.findUnique({
    where: { id },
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
      owner: { select: { username: true, displayName: true } },
    },
  })
  if (!channel) return NextResponse.json({ error: 'Не найдено' }, { status: 404 })
  return NextResponse.json({
    channel: {
      ...channel,
      logoUrl: fileUrl(channel.logoFileId),
      backgroundUrl: fileUrl(channel.backgroundFileId),
    },
  })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
  }

  const { id } = await params
  const channel = await db.channel.findUnique({ where: { id } })
  if (!channel || channel.ownerId !== user.id) {
    return NextResponse.json({ error: 'Канал не найден' }, { status: 404 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
  }

  const parsed = UpdateSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return NextResponse.json({ error: first?.message ?? 'Ошибка валидации' }, { status: 400 })
  }
  const data = parsed.data

  // If slug is changing, ensure uniqueness.
  if (data.slug && data.slug !== channel.slug) {
    const desired = slugify(data.slug)
    if (!desired) {
      return NextResponse.json({ error: 'Некорректный slug' }, { status: 400 })
    }
    const conflict = await db.channel.findUnique({ where: { slug: desired } })
    if (conflict && conflict.id !== channel.id) {
      return NextResponse.json({ error: 'Этот адрес канала уже занят' }, { status: 409 })
    }
    data.slug = desired
  }

  // Ensure category is non-empty after slugify-like cleanup.
  if (data.category !== undefined && data.category.trim() === '') {
    data.category = 'General'
  }

  const updated = await db.channel.update({
    where: { id },
    data,
  })

  return NextResponse.json({
    channel: {
      ...updated,
      logoUrl: fileUrl(updated.logoFileId),
      backgroundUrl: fileUrl(updated.backgroundFileId),
    },
  })
}
