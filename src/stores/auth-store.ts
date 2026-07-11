'use client'

import { create } from 'zustand'
import { api, type SafeUser, type MyChannel } from '@/lib/api'

type AuthState = {
  user: SafeUser | null
  channel: MyChannel | null
  loading: boolean
  initialized: boolean
  refresh: () => Promise<void>
  register: (input: {
    email: string
    username: string
    displayName: string
    password: string
  }) => Promise<void>
  login: (input: { email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  setChannel: (channel: MyChannel | null) => void
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  channel: null,
  loading: false,
  initialized: false,

  refresh: async () => {
    set({ loading: true })
    try {
      const data = await api<{ user: SafeUser | null; channel: MyChannel | null }>(
        '/api/auth/me'
      )
      set({ user: data.user, channel: data.channel, initialized: true })
    } catch {
      set({ user: null, channel: null, initialized: true })
    } finally {
      set({ loading: false })
    }
  },

  register: async (input) => {
    set({ loading: true })
    try {
      const data = await api<{ user: SafeUser; channel: { id: string; name: string; slug: string } | null }>(
        '/api/auth/register',
        { method: 'POST', body: JSON.stringify(input) }
      )
      const me = await api<{ user: SafeUser | null; channel: MyChannel | null }>(
        '/api/auth/me'
      )
      set({ user: data.user, channel: me.channel, initialized: true })
    } finally {
      set({ loading: false })
    }
  },

  login: async (input) => {
    set({ loading: true })
    try {
      const data = await api<{ user: SafeUser; channel: { id: string; name: string; slug: string } | null }>(
        '/api/auth/login',
        { method: 'POST', body: JSON.stringify(input) }
      )
      const me = await api<{ user: SafeUser | null; channel: MyChannel | null }>(
        '/api/auth/me'
      )
      set({ user: data.user, channel: me.channel, initialized: true })
    } finally {
      set({ loading: false })
    }
  },

  logout: async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } finally {
      set({ user: null, channel: null })
    }
  },

  setChannel: (channel) => set({ channel }),
}))
