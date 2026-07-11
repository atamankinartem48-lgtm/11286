import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Serve a file asset stored in the database. Adds long-lived caching headers
// since file content is immutable (a new upload creates a new file id).
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const asset = await db.fileAsset.findUnique({
    where: { id },
    select: { data: true, mimeType: true, size: true, filename: true },
  })
  if (!asset) {
    return new NextResponse('Not Found', { status: 404 })
  }

  const ifNoneMatch = req.headers.get('if-none-match')
  const etag = `"${id}"`
  if (ifNoneMatch === etag) {
    return new NextResponse(null, { status: 304, headers: { etag } })
  }

  return new NextResponse(asset.data, {
    status: 200,
    headers: {
      'Content-Type': asset.mimeType,
      'Content-Length': String(asset.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
      etag,
    },
  })
}
