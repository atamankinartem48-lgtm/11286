'use client'

import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart } from 'lucide-react'

type FlyingHeart = {
  id: number
  dx: number
  dy: number
  rotate: number
  scale: number
}

// Random trajectory for each flying heart.
function randomTrajectory() {
  const angle = (Math.random() - 0.5) * 1.4 // -0.7..0.7 rad spread
  const distance = 50 + Math.random() * 40
  return {
    dx: Math.sin(angle) * distance,
    dy: -Math.abs(Math.cos(angle)) * distance - 20, // always upward
    rotate: (Math.random() - 0.5) * 80,
    scale: 0.7 + Math.random() * 0.5,
  }
}

export function LikeButton({
  liked,
  likeCount,
  onToggle,
  disabled,
  variant = 'default',
}: {
  liked: boolean
  likeCount: number
  onToggle: () => void
  disabled?: boolean
  variant?: 'default' | 'onDark'
}) {
  const [bursts, setBursts] = useState<FlyingHeart[]>([])
  const idRef = useRef(0)

  const handleClick = useCallback(() => {
    if (disabled) return
    // Only animate a burst when adding a like (not when removing).
    if (!liked) {
      const count = 5 + Math.floor(Math.random() * 3) // 5-7 hearts
      const newBursts: FlyingHeart[] = Array.from({ length: count }, () => ({
        id: idRef.current++,
        ...randomTrajectory(),
      }))
      setBursts((prev) => [...prev, ...newBursts])
      // Clean up after the animation finishes.
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => !newBursts.includes(b)))
      }, 900)
    }
    onToggle()
  }, [disabled, liked, onToggle])

  const colorClass =
    variant === 'onDark'
      ? liked
        ? 'text-rose-400 hover:text-rose-300'
        : 'text-white/80 hover:text-white'
      : liked
        ? 'text-rose-500 hover:text-rose-600'
        : 'text-muted-foreground hover:text-foreground'

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={`relative flex items-center gap-1.5 text-sm transition-colors ${colorClass}`}
      aria-pressed={liked}
      aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'}
    >
      {/* Flying hearts burst */}
      <span className="pointer-events-none absolute left-0 top-0 z-10">
        <AnimatePresence>
          {bursts.map((b) => (
            <motion.span
              key={b.id}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
              animate={{
                opacity: 0,
                x: b.dx,
                y: b.dy,
                scale: b.scale,
                rotate: b.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="absolute"
            >
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
            </motion.span>
          ))}
        </AnimatePresence>
      </span>

      {/* Main heart with pop + pulse animation */}
      <motion.span
        className="relative inline-flex"
        animate={
          liked
            ? { scale: [1, 1.35, 0.9, 1.1, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.45, ease: 'easeOut' }}
        key={liked ? 'on' : 'off'}
      >
        <Heart
          className={`h-4 w-4 transition-colors ${liked ? 'fill-current' : ''}`}
        />
      </motion.span>

      <motion.span
        key={likeCount}
        initial={{ y: -6, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="tabular-nums"
      >
        {likeCount}
      </motion.span>
    </button>
  )
}
