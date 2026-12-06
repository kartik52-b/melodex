'use client'

import { motion, useReducedMotion } from 'framer-motion'

const BAR_DELAYS = [0, 0.15, 0.3, 0.45]

export function Waveform({ active }: { active: boolean }) {
  const reduceMotion = useReducedMotion()
  const animate = active && !reduceMotion

  return (
    <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-end justify-between">
      {BAR_DELAYS.map((delay) => (
        <motion.span
          key={delay}
          className="w-[3px] rounded-full bg-accent"
          initial={{ height: '40%' }}
          animate={animate ? { height: ['30%', '100%', '45%', '80%', '30%'] } : { height: '40%' }}
          transition={animate ? { duration: 1, repeat: Infinity, delay, ease: 'easeInOut' } : { duration: 0.2 }}
        />
      ))}
    </span>
  )
}
