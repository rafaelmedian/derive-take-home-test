import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

/* Web lookalikes of iOS controls: iOS shapes and behaviour, Derive's colours and Geist. */

const spring = { type: 'spring', duration: 0.4, bounce: 0.12 } as const
const stroke = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const glass = 'border border-white/10 bg-secondary/65 shadow-[0_8px_30px_rgb(0_0_0/0.45),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-xl backdrop-saturate-150'
export const filled = 'ios-filled grid h-[50px] w-full place-items-center rounded-full bg-primary text-[17px] font-medium text-on-primary transition-transform active:scale-[0.98] active:opacity-80 disabled:opacity-40'
export const tinted = 'ios-tinted flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-white/10 text-[17px] font-medium transition-transform active:scale-[0.98] active:bg-white/15 disabled:opacity-40'

/** Inset grouped list. Separators start at the text, not the edge. */
export function Group({ title, aside, footer, children }: { title?: string; aside?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-7">
      {title && (
        <div className="flex items-baseline justify-between px-[var(--ios-pad)] pb-2.5">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {aside && <span className="text-[15px] text-muted">{aside}</span>}
        </div>
      )}
      <div className="ios-group overflow-hidden rounded-[var(--ios-radius)] bg-card">{children}</div>
      {footer && <p className="text-pretty px-[var(--ios-pad)] pt-2 text-[13px] leading-[18px] text-muted">{footer}</p>}
    </section>
  )
}

/** List row. With onClick it highlights on press and shows a disclosure chevron. */
export function Row({ onClick, label, children }: { onClick?: () => void; label?: string; children: ReactNode }) {
  const c = 'ios-row relative flex min-h-[var(--ios-row)] w-full items-center gap-2 px-[var(--ios-pad)] py-2 text-left text-[17px] leading-[22px]'
  return onClick ? (
    <button onClick={onClick} aria-label={label} className={`${c} active:bg-secondary`}>
      {children}
      <svg {...stroke} width={16} height={16} strokeWidth={2.6} className="-mr-1 shrink-0 text-white/30">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  ) : (
    <div className={c}>{children}</div>
  )
}

export function Checkmark() {
  return (
    <svg {...stroke} width={20} height={20} strokeWidth={2.4} aria-hidden={undefined} role="img" aria-label="Met" className="shrink-0 text-orange">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function SegmentedControl<T extends string | number>(props: { label: string; items: readonly { id: T; label: string; hint?: string }[]; value: T; onChange: (v: T) => void; large?: boolean }) {
  const id = useId()
  return (
    <div role="group" aria-label={props.label} className="flex rounded-full bg-white/10 p-0.5">
      {props.items.map((i) => {
        const on = i.id === props.value
        return (
          <button
            key={i.id}
            aria-pressed={on}
            aria-label={i.hint}
            onClick={() => props.onChange(i.id)}
            className={`relative flex-1 rounded-full font-medium ${props.large ? 'h-12 text-[17px]' : 'h-9 text-[14px]'} transition-colors before:absolute before:inset-x-0 before:-inset-y-1 ${on ? 'text-on-primary' : 'text-fg'}`}
          >
            {on && <motion.span layoutId={id} transition={spring} className="ios-seg absolute inset-0 rounded-full bg-primary" />}
            <span className="relative">{i.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Stepped slider with ticks, from the account's own tier to the top one. */
export function StepSlider({ min, max, value, onChange }: { min: number; max: number; value: number; onChange: (v: number) => void }) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i)
  return (
    <div className="ios-row relative px-4 pb-3 pt-1">
      <input
        type="range"
        className="ios-range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        aria-label="Preview a tier"
        aria-valuetext={value === min ? `Tier ${value}, your tier` : `Tier ${value}`}
        style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
      <div className="flex justify-between px-[19px] text-[13px] leading-4" aria-hidden>
        {steps.map((s) => (
          <span key={s} className="flex w-0 justify-center whitespace-nowrap">
            <span className={s === value ? 'font-medium text-fg' : 'text-muted'}>{s === min ? 'You' : s}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

const ICONS = {
  fees: <path d="M19 5 5 19M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM17 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  tiers: <path d="M5 20v-5M12 20v-10M19 20V4" />,
  stake: <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5" />,
}

/** Floating glass tab bar. */
export function FloatingTabBar<T extends keyof typeof ICONS>({ items, value, onChange }: { items: readonly { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const id = useId()
  return (
    <nav aria-label="Fees" className={`ios-tabbar absolute left-1/2 z-20 flex w-[276px] -translate-x-1/2 rounded-full p-1 ${glass}`}>
      {items.map((i) => {
        const on = i.id === value
        return (
          <button
            key={i.id}
            onClick={() => onChange(i.id)}
            aria-current={on ? 'page' : undefined}
            className={`relative flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors ${on ? 'text-orange' : 'text-fg'}`}
          >
            {on && <motion.span layoutId={id} transition={spring} className="absolute inset-0 rounded-full bg-white/10" />}
            <svg {...stroke} className="relative">{ICONS[i.id]}</svg>
            <span className="relative">{i.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

/** Inset bottom sheet with a grabber. Drag the header down to close. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: ReactNode; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null)
  const drag = useDragControls()
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    dialog.current?.focus({ preventScroll: true })
    // The page behind is inert until React commits, so restore focus a frame later
    return () => void requestAnimationFrame(() => opener?.focus({ preventScroll: true }))
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className="absolute inset-0 z-40">
          <motion.div className="absolute inset-0 bg-black/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
            className="ios-sheet absolute inset-x-2 flex flex-col overflow-hidden border border-white/10 bg-[#1c1c1c] outline-none"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ type: 'spring', duration: 0.45, bounce: 0 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.9 }}
            onDragEnd={(_, i) => (i.offset.y > 100 || i.velocity.y > 500) && onClose()}
          >
            <div className="shrink-0 touch-none px-4 pt-2" onPointerDown={(e) => drag.start(e)}>
              <div className="mx-auto h-[5px] w-9 rounded-full bg-white/25" />
              <div className="relative flex h-14 items-center justify-center">
                <h2 id={titleId} className="text-[17px] font-semibold">{title}</h2>
                <button
                  onClick={onClose}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label="Close"
                  className="absolute right-0 grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
                >
                  <svg {...stroke} width={20} height={20} strokeWidth={2.2}>
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="no-scrollbar min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-5 pt-2">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
