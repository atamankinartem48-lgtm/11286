'use client'

import { useEffect } from 'react'
import { useAuth } from '@/stores/auth-store'
import { AuthScreen } from '@/components/platform/auth-screen'
import { AppShell } from '@/components/platform/app-shell'
import { DiscoverPanel } from '@/components/platform/discover-channels'
import { Loader2, Radio } from 'lucide-react'

export default function Home() {
  const { initialized, user, refresh } = useAuth()

  useEffect(() => {
    if (!initialized) refresh()
  }, [initialized, refresh])

  if (!initialized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Radio className="h-6 w-6" />
        </div>
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) return <AuthScreen />

  return (
    <AppShell>
      <DiscoverPanel />
    </AppShell>
  )
}
