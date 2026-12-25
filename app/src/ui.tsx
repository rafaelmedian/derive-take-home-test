import { motion } from 'motion/react'
import { useId, type ReactNode } from 'react'

export const calm = [0.22, 1, 0.36, 1] as const

/** Frameless full-length render for screenshots / Figma: skip scroll-triggered reveals */
export const STATIC = new URLSearchParams(location.search).has('capture')

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-[11px] font-medium uppercase tracking-[0.08em] text-dim ${className}`}>
      {children}
    </p>
  )
}

export function SectionHead({ title, sub }: { title: string; sub?: ReactNode }) {
  return (
    <div className="px-5 pb-3">
      <h2 className="text-[19px] font-medium tracking-[-0.01em]">{title}</h2>
      {sub && <p className="mt-1 text-[13px] leading-[1.45] text-muted text-pretty">{sub}</p>}
    </div>
  )
}

/** Five stacked layers, thicker toward the top. The current layer is orange. */
export function StrataMini({ level, className = '' }: { level: number; className?: string }) {
  const layers = [5, 4, 3, 2, 1]
  return (
    <div className={`flex w-14 shrink-0 flex-col gap-[5px] ${className}`} aria-hidden>
      {layers.map((l, i) => (
        <motion.div
          key={l}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, ease: calm, delay: 0.1 + (4 - i) * 0.07 }}
          className="origin-left rounded-[1px] transition-colors duration-500"
          style={{
            height: 2 + l * 1.1,
            background:
              l === level ? 'var(--color-orange)' : l < level ? 'rgb(255 255 255 / 0.55)' : 'rgb(255 255 255 / 0.1)',
          }}
        />
      ))}
    </div>
  )
}

export function Bar({ value, done }: { value: number; done?: boolean }) {
  return (
    <div className="relative h-[3px] overflow-hidden rounded-full bg-white/[0.08]">
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ background: done ? 'var(--color-green)' : 'var(--color-fg)', minWidth: value > 0 ? 3 : 0 }}
        initial={STATIC ? false : { width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ duration: 0.9, ease: calm, delay: 0.2 }}
      />
    </div>
  )
}

/** Circular seal with text on a path. Quiet, embossed, permanent-feeling. */
export function OwnerSeal({ size = 64, active = true }: { size?: number; active?: boolean }) {
  const id = useId()
  const text = 'DERIVE · OWNER · BUILT TO LAST · '
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="shrink-0">
      <defs>
        <path id={`${id}-circle`} d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        <linearGradient id={`${id}-grad`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={active ? '#ffb27a' : '#555'} />
          <stop offset="0.5" stopColor={active ? '#fa8840' : '#3a3a3a'} />
          <stop offset="1" stopColor={active ? '#9a4a14' : '#2a2a2a'} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="none" stroke={`url(#${id}-grad)`} strokeWidth="1" />
      <circle cx="50" cy="50" r="28" fill="none" stroke={`url(#${id}-grad)`} strokeWidth="1" />
      <text fontSize="8.4" letterSpacing="1.6" fill={`url(#${id}-grad)`} fontFamily="Geist Mono, monospace">
        <textPath href={`#${id}-circle`}>{text}</textPath>
      </text>
      {/* stacked strata glyph in the centre */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={38 + i * 2} y={42 + i * 6} width={24 - i * 4} height={3 - i * 0.6} rx="0.6" fill={`url(#${id}-grad)`} />
      ))}
    </svg>
  )
}

export function DeriveMark() {
  return <img src="/derive-logo.png" alt="" width={22} height={22} />
}
