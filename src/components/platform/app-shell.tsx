'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { LayoutDashboard, Compass, LogOut, Newspaper } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

function NavItem({
  href,
  active,
  icon,
  label,
  onClick,
}: {
  href: string
  active: boolean
  icon: React.ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
        active
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
      )}
    >
      {icon}
      {label}
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { initialized, user, refresh, logout } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!initialized) refresh()
  }, [initialized, refresh])

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="relative h-12 w-12 overflow-hidden rounded-xl ring-1 ring-black/5">
          <Image src="/logo.png" alt="TVWave" fill sizes="48px" className="object-cover animate-pulse" priority />
        </div>
      </div>
    )
  }

  if (!user) {
    // Send unauthenticated visitors back to the login screen.
    if (typeof window !== 'undefined') router.replace('/')
    return null
  }

  const activeNav =
    pathname === '/my-channel'
      ? 'my'
      : pathname === '/feed'
        ? 'feed'
        : pathname.startsWith('/c/')
          ? 'channel'
          : 'discover'

  const initials = (user.displayName ?? user.username ?? 'U')
    .split(' ')
    .map((s) => s.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = async () => {
    await logout()
    toast.success('Вы вышли из аккаунта')
    router.push('/')
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <div className="flex flex-1">
        {/* Sidebar — desktop only */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r bg-background sticky top-0 h-screen">
          <div className="flex items-center gap-3 px-5 h-16 border-b">
            <Link href="/" className="flex items-center gap-3 min-w-0">
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/5">
                <Image src="/logo.png" alt="TVWave" fill sizes="36px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold leading-tight">TVWave</p>
                <p className="text-xs text-muted-foreground leading-tight">Платформа каналов</p>
              </div>
            </Link>
          </div>

          <div className="px-4 pt-4">
            <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 leading-tight">
                <p className="font-medium truncate text-sm">{user.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
              </div>
            </div>
          </div>

          <nav className="px-4 pt-4 space-y-1">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Меню</p>
            <NavItem href="/" active={activeNav === 'discover'} icon={<Compass className="h-4 w-4" />} label="Лента каналов" />
            <NavItem href="/feed" active={activeNav === 'feed'} icon={<Newspaper className="h-4 w-4" />} label="Лента постов" />
            <NavItem href="/my-channel" active={activeNav === 'my'} icon={<LayoutDashboard className="h-4 w-4" />} label="Мой канал" />
          </nav>

          <div className="mt-auto p-4 border-t">
            <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full gap-1.5 justify-start text-muted-foreground hover:text-foreground">
              <LogOut className="h-4 w-4" />
              Выйти
            </Button>
          </div>
        </aside>

        {/* Main column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile top bar */}
          <header className="lg:hidden sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
            <div className="px-4 h-14 flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-2.5 min-w-0">
                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/5">
                  <Image src="/logo.png" alt="TVWave" fill sizes="32px" className="object-cover" />
                </div>
                <p className="font-semibold truncate">TVWave</p>
              </Link>
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <Button variant="ghost" size="icon" onClick={handleLogout} className="h-9 w-9">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {/* Mobile nav */}
            <div className="px-4 pb-2 grid grid-cols-3 gap-1">
              <Link
                href="/"
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors',
                  activeNav === 'discover' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                )}
              >
                <Compass className="h-4 w-4" />Каналы
              </Link>
              <Link
                href="/feed"
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors',
                  activeNav === 'feed' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                )}
              >
                <Newspaper className="h-4 w-4" />Посты
              </Link>
              <Link
                href="/my-channel"
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors',
                  activeNav === 'my' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                )}
              >
                <LayoutDashboard className="h-4 w-4" />Мой
              </Link>
            </div>
          </header>

          <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mx-auto max-w-6xl"
            >
              {children}
            </motion.div>
          </main>

          <footer className="mt-auto border-t bg-background">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
              <p>© {new Date().getFullYear()} TVWave. Все каналы создаются пользователями.</p>
              <p>Сделано на Next.js, Prisma и SQLite.</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
