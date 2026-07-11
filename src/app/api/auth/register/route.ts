import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { hashPassword, createSession, setSessionCookie, slugify } from '@/lib/auth'

const RegisterSchema = z.object({
  email: z.string().email('Некорректный email'),
  username: z
    .string()
    .min(3, 'Минимум 3 символа')
    .max(24, 'Максимум 24 символа')
    .regex(/^[a-zA-Z0-9_]+$/, 'Только латиница, цифры и _'),
  displayName: z.string().min(2, 'Минимум 2 символа').max(40),
  password: z.string().min(6, 'Минимум 6 символов').max(100),
})

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
  }

  const parsed = RegisterSchema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return NextResponse.json({ error: first?.message ?? 'Ошибка валидации' }, { status: 400 })
  }
  const { email, username, displayName, password } = parsed.data

  const emailExists = await db.user.findUnique({ where: { email: email.toLowerCase() } })
  if (emailExists) {
    return NextResponse.json({ error: 'Этот email уже зарегистрирован' }, { status: 409 })
  }
  const usernameExists = await db.user.findUnique({ where: { username } })
  if (usernameExists) {
    return NextResponse.json({ error: 'Это имя пользователя занято' }, { status: 409 })
  }

  const passwordHash = hashPassword(password)

  // Auto-create a personal channel for the new user.
  const baseSlug = slugify(username) || 'channel'
  const slug = await ensureUniqueSlug(baseSlug)

  const user = await db.user.create({
    data: {
      email: email.toLowerCase(),
      username,
      displayName,
      passwordHash,
      channel: {
        create: {
          name: `Канал ${displayName}`,
          slug,
          description: `Добро пожаловать на канал ${displayName}!`,
          category: 'General',
        },
      },
    },
    include: { channel: true },
  })

  const token = await createSession(user.id)
  await setSessionCookie(token)

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
    },
    channel: user.channel
      ? {
          id: user.channel.id,
          name: user.channel.name,
          slug: user.channel.slug,
        }
      : null,
  })
}

async function ensureUniqueSlug(base: string): Promise<string> {
  let candidate = base
  let i = 1
  while (true) {
    const exists = await db.channel.findUnique({ where: { slug: candidate } })
    if (!exists) return candidate
    candidate = `${base}-${i++}`
    if (i > 1000) return `${base}-${Date.now().toString(36)}`
  }
}
