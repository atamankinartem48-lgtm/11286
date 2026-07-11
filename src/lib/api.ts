export type SafeUser = {
  id: string
  email: string
  username: string
  displayName: string | null
}

export type MyChannel = {
  id: string
  name: string
  slug: string
  description: string
  category: string
  tags: string
  avatarColor: string
  logoUrl: string | null
  backgroundUrl: string | null
  isPublic: boolean
  subscriberCount: number
  createdAt: string
}

export type DiscoverChannel = {
  id: string
  name: string
  slug: string
  description: string
  category: string
  tags: string
  avatarColor: string
  logoUrl: string | null
  backgroundUrl: string | null
  subscriberCount: number
  createdAt: string
  owner: { username: string; displayName: string | null }
}

export type PostImage = {
  id: string
  url: string
  order: number
}

export type Post = {
  id: string
  channelId: string
  title: string
  content: string
  tags: string
  accentColor: string
  background: 'none' | 'solid' | 'gradient'
  textAlign: 'left' | 'center'
  layout: 'classic' | 'media-top' | 'media-left' | 'media-right' | 'media-bg'
  imageFit: 'cover' | 'contain'
  galleryLayout: 'auto' | 'masonry' | 'stack'
  status: 'published' | 'draft'
  pinned: boolean
  commentsEnabled: boolean
  likeCount: number
  liked?: boolean
  createdAt: string
  updatedAt: string
  images: PostImage[]
}

/** Russian pluralization for "подписчик/подписчика/подписчиков". */
export function formatSubscribers(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  let word = 'подписчиков'
  if (mod10 === 1 && mod100 !== 11) word = 'подписчик'
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) word = 'подписчика'
  return `${n} ${word}`
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    credentials: 'same-origin',
  })
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Запрос завершился с ошибкой (${res.status})`
    throw new Error(message)
  }
  return data as T
}
