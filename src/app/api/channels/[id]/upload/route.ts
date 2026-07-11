import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { storeImage } from '@/lib/file-storage'

const LOGO_WIDTH = 512
const BG_WIDTH = 1600

export async function POST(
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

  const url = new URL(req.url)
  const type = url.searchParams.get('type')
  if (type !== 'logo' && type !== 'background') {
    return NextResponse.json({ error: 'Неверный тип изображения' }, { status: 400 })
  }

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Ожидается multipart-форма' }, { status: 400 })
  }
  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Файл не найден' }, { status: 400 })
  }

  const resizeWidth = type === 'logo' ? LOGO_WIDTH : BG_WIDTH
  let stored
  try {
    stored = await storeImage(file, {
      resizeWidth,
      quality: type === 'logo' ? 82 : 78,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка загрузки' },
      { status: 400 }
    )
  }

  // Reference the new file. Set Null on the old file reference so it gets
  // orphaned, then delete the orphan asset to keep storage compact.
  const previousFileId =
    type === 'logo' ? channel.logoFileId : channel.backgroundFileId

  const dataField =
    type === 'logo' ? { logoFileId: stored.id } : { backgroundFileId: stored.id }

  const updated = await db.channel.update({
    where: { id: channel.id },
    data: dataField,
  })

  if (previousFileId && previousFileId !== stored.id) {
    await db.fileAsset.deleteMany({ where: { id: previousFileId } }).catch(() => {})
  }

  return NextResponse.json({
    channel: updated,
    fileId: stored.id,
    url: `/api/files/${stored.id}`,
    type,
  })
}

export async function DELETE(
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

  const url = new URL(req.url)
  const type = url.searchParams.get('type')
  if (type !== 'logo' && type !== 'background') {
    return NextResponse.json({ error: 'Неверный тип' }, { status: 400 })
  }

  const currentFileId =
    type === 'logo' ? channel.logoFileId : channel.backgroundFileId

  const dataField =
    type === 'logo' ? { logoFileId: null } : { backgroundFileId: null }

  const updated = await db.channel.update({
    where: { id: channel.id },
    data: dataField,
  })

  if (currentFileId) {
    await db.fileAsset.deleteMany({ where: { id: currentFileId } }).catch(() => {})
  }

  return NextResponse.json({ channel: updated, type })
}
