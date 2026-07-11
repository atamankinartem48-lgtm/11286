'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Mail, Lock, User as UserIcon, AtSign } from 'lucide-react'
import Image from 'next/image'
import { useAuth } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'

export function AuthScreen() {
  const { login, register, loading } = useAuth()

  // login state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // register state
  const [rEmail, setREmail] = useState('')
  const [rUsername, setRUsername] = useState('')
  const [rDisplay, setRDisplay] = useState('')
  const [rPassword, setRPassword] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await login({ email: loginEmail, password: loginPassword })
      toast.success('С возвращением!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось войти')
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rDisplay.trim()) {
      toast.error('Укажите отображаемое имя')
      return
    }
    try {
      await register({
        email: rEmail,
        username: rUsername,
        displayName: rDisplay,
        password: rPassword,
      })
      toast.success('Аккаунт создан! Ваш канал уже ждёт вас.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось зарегистрироваться')
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row">
      {/* Left: hero / brand */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 text-white">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="relative z-10 flex items-center gap-3">
          <div className="relative h-11 w-11 overflow-hidden rounded-xl ring-1 ring-white/30">
            <Image src="/logo.png" alt="TVWave" fill sizes="44px" className="object-cover" priority />
          </div>
          <span className="text-xl font-semibold tracking-tight">TVWave</span>
        </div>

        <div className="relative z-10 space-y-6">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl xl:text-5xl font-bold leading-tight tracking-tight"
          >
            Твой канал —<br />твоими руками.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-lg text-white/80 max-w-md"
          >
            Зарегистрируйся — и персональный канал создастся автоматически.
            Настрой описание, теги и категорию, а потом открывай новые каналы в ленте.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-wrap gap-3"
          >
            {['Авто-создание канала', 'Поиск по тегам', 'Категории', 'Публичный/приватный'].map((f) => (
              <span key={f} className="rounded-full bg-white/10 backdrop-blur px-3 py-1.5 text-sm border border-white/15">
                {f}
              </span>
            ))}
          </motion.div>
        </div>

        <p className="relative z-10 text-sm text-white/60">
          © {new Date().getFullYear()} TVWave. Платформа каналов.
        </p>
      </div>

      {/* Right: forms */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-background">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3 justify-center">
            <div className="relative h-11 w-11 overflow-hidden rounded-xl ring-1 ring-black/5">
              <Image src="/logo.png" alt="TVWave" fill sizes="44px" className="object-cover" priority />
            </div>
            <span className="text-xl font-semibold tracking-tight">TVWave</span>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Вход</TabsTrigger>
              <TabsTrigger value="register">Регистрация</TabsTrigger>
            </TabsList>

            {/* LOGIN */}
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Пароль</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Войти'}
                </Button>
              </form>
            </TabsContent>

            {/* REGISTER */}
            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="r-username">Никнейм</Label>
                    <div className="relative">
                      <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="r-username"
                        required
                        minLength={3}
                        maxLength={24}
                        pattern="[a-zA-Z0-9_]+"
                        value={rUsername}
                        onChange={(e) => setRUsername(e.target.value)}
                        placeholder="username"
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="r-display">Отображаемое имя</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="r-display"
                        required
                        minLength={2}
                        maxLength={40}
                        value={rDisplay}
                        onChange={(e) => setRDisplay(e.target.value)}
                        placeholder="Иван"
                        className="pl-9"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="r-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="r-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={rEmail}
                      onChange={(e) => setREmail(e.target.value)}
                      placeholder="you@example.com"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="r-password">Пароль</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="r-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={rPassword}
                      onChange={(e) => setRPassword(e.target.value)}
                      placeholder="минимум 6 символов"
                      className="pl-9"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Создать аккаунт'}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  При регистрации мы автоматически создадим ваш персональный канал.
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
