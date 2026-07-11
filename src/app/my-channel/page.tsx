'use client'

import { AppShell } from '@/components/platform/app-shell'
import { MyChannelPanel } from '@/components/platform/my-channel'

export default function MyChannelPage() {
  return (
    <AppShell>
      <MyChannelPanel />
    </AppShell>
  )
}
