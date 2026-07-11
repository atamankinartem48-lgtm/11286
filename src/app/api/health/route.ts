import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Lightweight health-check: confirms the app process and DB connection work.
export async function GET() {
  try {
    // Minimal DB round-trip.
    await db.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      db: 'connected',
    })
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        db: 'unreachable',
        error: err instanceof Error ? err.message : 'unknown',
      },
      { status: 503 }
    )
  }
}
