import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { TIERS } from './data'

const LAST = TIERS.length - 1
/* `inset` is half the track's height, so the marker sits evenly in the rounded ends */
const at = (p: number, inset: number) => `calc(${inset}px + ${p} * (100% - ${inset * 2}px))`
const end = (p: number, inset: number) => `calc(${inset * 2}px + ${p} * (100% - ${inset * 2}px))`
const settle = { type: 'spring', duration: 0.35, bounce: 0 } as const

/** Drag the marker, tap a dot or use the arrow keys. It follows the finger, then settles on a tier. `large` is 64px tall with numbered stops, or 44px and squarer when `dense`.
 * `slow` glides, for when you reach a tier rather than pick one. Dense also keeps your own tier outlined, and the marker is only orange while it sits there. */
export function TierTrack({ level, own, large, dense, slow, onChange }: { level: number; own: number; large?: boolean; dense?: boolean; slow?: boolean; onChange: (level: number) => void }) {
  const inset = large && !dense ? 32 : 22
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const picked = useRef(level)
  const p = useMotionValue((level - 1) / LAST)
  const left = useTransform(p, (v) => at(v, inset))
  const width = useTransform(p, (v) => end(v, inset))
  const reached = useTransform(p, (v) => end(Math.min(v, (own - 1) / LAST), inset))

  useEffect(() => {
    if (!dragging.current) animate(p, (level - 1) / LAST, slow ? { type: 'spring', duration: 1, bounce: 0.15 } : settle)
    // Only a new level starts a move
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, p])

  const read = (e: PointerEvent) => {
    const box = track.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - box.left - inset) / (box.width - inset * 2)))
  }
  const pick = (v: number) => {
    const next = Math.round(v * LAST) + 1
    picked.current = next
    if (next !== level) onChange(next)
    return next
  }
  const release = () => {
    if (!dragging.current) return
    dragging.current = false
    // Not from the marker's position: after a quick tap it is still on its way
    animate(p, (picked.current - 1) / LAST, settle)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: level + 1, ArrowUp: level + 1, ArrowLeft: level - 1, ArrowDown: level - 1, Home: 1, End: LAST + 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    if (to >= 1 && to <= LAST + 1) onChange(to)
  }

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="Tier"
      aria-valuemin={1}
      aria-valuemax={LAST + 1}
      aria-valuenow={level}
      aria-valuetext={level === own ? `Tier ${level}, your tier` : `Tier ${level}`}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        dragging.current = true
        const v = read(e)
        // A press on the marker holds it in place; anywhere else it glides over
        if (Math.abs(v - p.get()) > 0.08) animate(p, v, { duration: 0.15 })
        pick(v)
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return
        const v = read(e)
        p.stop()
        p.set(v)
        pick(v)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      className={`${large ? 'ios-well' : ''} group relative cursor-grab touch-pan-y select-none rounded-full bg-secondary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg active:cursor-grabbing ${large && !dense ? 'h-16' : 'h-11'}`}
    >
      <motion.span className="absolute inset-y-0 left-0 rounded-full bg-fill" style={{ width }} />
      <motion.span className="absolute inset-y-0 left-0 rounded-full bg-orange/25" style={{ width: reached }} />
      {TIERS.map((t, i) => (
        <span
          key={t.level}
          className={`absolute top-1/2 -translate-1/2 ${
            large ? `text-[17px] font-medium ${dense && t.level === own ? 'grid size-9 place-items-center rounded-full border-[1.5px] border-orange bg-orange/20 text-orange' : t.level <= own ? 'text-fg' : 'text-muted'}` : `size-2 rounded-full ${t.level <= own ? 'bg-orange' : 'bg-muted'}`
          }`}
          style={{ left: at(i / LAST, inset) }}
        >
          {large && t.level}
        </span>
      ))}
      <motion.span className={`absolute ${large ? (dense ? 'top-1 -ml-[18px] size-9' : 'top-1 -ml-7 size-14') : 'top-1.5 -ml-4 size-8'}`} style={{ left }}>
        <span
          className={`grid size-full place-items-center rounded-full text-[20px] font-semibold text-on-primary transition-[background-color,scale] duration-150 ${(dense ? level === own : level <= own) ? 'bg-orange' : 'bg-fg'} ${large ? 'ios-knob group-active:scale-105' : ''}`}
        >
          {large && level}
        </span>
      </motion.span>
    </div>
  )
}
