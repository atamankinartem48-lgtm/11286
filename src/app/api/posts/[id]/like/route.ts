import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// Toggle a like on a post for the current user.
// - One like per user per post (enforced by @@unique([userId, postId])).
// - Drafts cannot be liked (only published posts).
// - likeCount is kept in sync with the Like table via increment/decrement.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })

  const { id } = await params
  const post = await db.post.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      channel: { select: { ownerId: true, isPublic: true } },
    },
  })
  if (!post) return NextResponse.json({ error: 'Пост не найден' }, { status: 404 })

  // Only published posts can be liked. Drafts are invisible to non-owners.
  if (post.status !== 'published') {
    return NextResponse.json({ error: 'Нельзя лайкнуть черновик' }, { status: 400 })
  }

  // Try to create a like. If it already exists, toggle it off instead.
  try {
    await db.like.create({
      data: { userId: user.id, postId: id },
    })
    const updated = await db.post.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    })
    return NextResponse.json({ likeCount: updated.likeCount, liked: true })
  } catch (err) {
    // Unique constraint violation → user already liked → remove the like.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      await db.like.delete({
        where: { userId_postId: { userId: user.id, postId: id } },
      })
      const updated = await db.post.update({
        where: { id },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      })
      return NextResponse.json({ likeCount: updated.likeCount, liked: false })
    }
    throw err
  }
}
