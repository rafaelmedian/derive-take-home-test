import type { ReactNode } from 'react'

/* Components follow the patterns in Derive's live mobile app (Trade, Stake). */

export function Card({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-3 overflow-hidden rounded border border-line bg-card">
      {title && (
        <div className="flex min-h-10 items-center justify-between border-b border-line px-3">
          <h2 className="text-[14px] font-medium">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <span className="block text-[12px] leading-4 text-muted">{label}</span>
      <span className="mt-1 block text-[16px] leading-6 tabular-nums">{children}</span>
    </>
  )
}

export function Segmented<T extends string>(props: { label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={props.label} className="mb-3 flex rounded bg-secondary p-0.5">
      {props.items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-pressed={i.id === props.value}
          onClick={() => props.onChange(i.id)}
          className={`relative h-9 flex-1 rounded-[3px] text-[13px] font-medium before:absolute before:inset-x-0 before:-inset-y-1 ${
            i.id === props.value ? 'bg-primary text-on-primary' : 'text-muted'
          }`}
        >
          {i.label}
        </button>
      ))}
    </div>
  )
}

export function TabBar<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <nav aria-label="Fees" className="tabbar relative z-20 flex shrink-0 divide-x divide-line border-t border-line bg-card">
      {items.map((i) => {
        const active = i.id === value
        return (
          <button
            key={i.id}
            onClick={() => onChange(i.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative h-11 flex-1 text-[13px] font-medium ${active ? 'text-fg' : 'text-muted'}`}
          >
            {active && <span className="absolute inset-x-0 -top-px h-0.5 bg-fg" />}
            {i.label}
          </button>
        )
      })}
    </nav>
  )
}

const icon = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Derive's app bar. The menu and settings icons are context only in this prototype. */
export function TopBar({ connected, onConnect }: { connected: boolean; onConnect: () => void }) {
  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-line bg-card px-3">
      <svg {...icon} aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M9 3v18" />
      </svg>
      <div className="flex items-center gap-3">
        {connected ? (
          <span className="flex h-7 items-center rounded bg-secondary px-3 text-[12px] font-medium">0x3537...C07b</span>
        ) : (
          <button onClick={onConnect} className="relative h-7 w-40 rounded bg-primary text-[12px] font-medium text-on-primary before:absolute before:inset-x-0 before:-inset-y-2">
            Connect
          </button>
        )}
        <svg {...icon} aria-hidden>
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
      </div>
    </header>
  )
}

/** Stepped slider from the account's own tier up to the top one. */
export function TierSlider({ min, max, value, onChange }: { min: number; max: number; value: number; onChange: (v: number) => void }) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i)
  return (
    <div className="px-3 pb-3">
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        aria-label="Preview a tier"
        aria-valuetext={value === min ? `Tier ${value}, your tier` : `Tier ${value}`}
        style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
      <div className="flex justify-between px-2.5 text-[12px] leading-4" aria-hidden>
        {steps.map((s) => (
          <span key={s} className="flex w-0 justify-center whitespace-nowrap">
            <span className={s === value ? 'text-fg' : 'text-muted'}>{s === min ? 'You' : s}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function Chevron() {
  return (
    <svg {...icon} width={14} height={14} className="shrink-0 text-muted" aria-hidden>
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

export function Check() {
  return (
    <svg {...icon} className="shrink-0 text-orange" role="img" aria-label="Met">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}
