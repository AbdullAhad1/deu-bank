import { useEffect, useState } from 'react'
import './Confetti.css'

interface ConfettiProps {
  active: boolean
  onComplete?: () => void
}

export default function Confetti({ active, onComplete }: ConfettiProps) {
  const [particles, setParticles] = useState<{ id: number; x: number; color: string; delay: number; size: number }[]>([])

  useEffect(() => {
    if (active) {
      const colors = ['#1a5c2e', '#2d8a4e', '#4ade80', '#fbbf24', '#f97316', '#ef4444', '#8b5cf6', '#06b6d4']
      const newParticles = Array.from({ length: 60 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 0.5,
        size: 6 + Math.random() * 8,
      }))
      setParticles(newParticles)
      setTimeout(() => {
        setParticles([])
        onComplete?.()
      }, 3000)
    }
  }, [active])

  if (!active || particles.length === 0) return null

  return (
    <div className="confetti-container">
      {particles.map(p => (
        <div
          key={p.id}
          className="confetti-particle"
          style={{
            left: `${p.x}%`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            width: p.size,
            height: p.size * 0.6,
          }}
        />
      ))}
    </div>
  )
}
