import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PRODUCTS, TIERS, type Account, type Product, type Role, type Tier } from './data'
import { compact, money, pct, usd } from './format'
import { effectiveRate, feesPaid, meetsTrade, progressTo, tierByLevel, tierFor } from './tiering'
import { Card, Check, Chevron, Segmented, Stat, TabBar, TierSlider, TopBar } from './ui'

export type Tab = 'fees' | 'tiers' | 'stake'

const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: 'fees', label: 'Fees', sub: 'What you pay on each trade.' },
  { id: 'tiers', label: 'Tiers', sub: 'Trade or stake more to pay less.' },
  { id: 'stake', label: 'Stake', sub: 'Stake DRV to lower your fees, at any volume.' },
]

const TOP = TIERS[TIERS.length - 1]
const button = 'grid h-11 w-full place-items-center rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80'

interface Props {
  account: Account | null
  onConnect: () => void
  initialTab?: Tab
  initialSheet?: number | null
  initialPreview?: number | null
}

export function FeesScreen({ account, onConnect, initialTab = 'fees', initialSheet = null, initialPreview = null }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [sheet, setSheet] = useState<number | null>(initialSheet)
  const scrollers = useRef<Partial<Record<Tab, HTMLDivElement | null>>>({})
  const current = account ? tierFor(account) : null

  const select = (id: Tab) => {
    if (id === tab) scrollers.current[id]?.scrollTo({ top: 0, behavior: 'smooth' })
    setTab(id)
  }

  return (
    <div className="screen relative h-full overflow-hidden">
      <div className="flex h-full flex-col" inert={sheet !== null}>
        <TopBar connected={!!account} onConnect={onConnect} />
        <main className="relative min-h-0 flex-1">
          {TABS.map((t) => (
            <div
              key={t.id}
              ref={(el) => {
                scrollers.current[t.id] = el
              }}
              inert={t.id !== tab}
              className={`no-scrollbar absolute inset-0 overflow-y-auto px-3 pb-6 pt-3 ${t.id === tab ? '' : 'invisible'}`}
            >
              <h1 className="text-[24px] font-medium leading-8">{t.label}</h1>
              <p className="mb-4 text-[16px] leading-6 text-muted">{t.sub}</p>
              {t.id === 'fees' &&
                (account && current ? (
                  <AccountFees account={account} current={current} onStake={() => setTab('stake')} initialPreview={initialPreview} />
                ) : (
                  <StartingFees onConnect={onConnect} onTab={setTab} />
                ))}
              {t.id === 'tiers' && <Tiers current={current} onOpen={setSheet} />}
              {t.id === 'stake' && <Stake account={account} onOpen={setSheet} />}
            </div>
          ))}
        </main>
        <TabBar items={TABS} value={tab} onChange={select} />
      </div>
      <TierDrawer level={sheet} current={current} onChange={setSheet} onClose={() => setSheet(null)} />
    </div>
  )
}

/* ─────────── Fee table ─────────── */

const ROLES: Record<Role, { label: string; help: string }> = {
  maker: { label: 'Maker', help: 'Maker: you add an order to the book and wait for someone to fill it.' },
  taker: { label: 'Taker', help: 'Taker: you fill an order that is already in the book.' },
}

/** `from` strikes through the old rate wherever this tier changes it. */
export function FeeTable({ tier, verifiedMM, from, plain }: { tier: Tier; verifiedMM: boolean; from?: Tier; plain?: boolean }) {
  const [help, setHelp] = useState<Role | null>(null)
  const roles: Role[] = ['maker', 'taker']
  return (
    <>
      <table className="w-full table-fixed text-[14px]">
        <thead>
          <tr className="text-[12px] text-muted">
            <th scope="col" className="w-[34%] pl-3">
              <span className="sr-only">Product</span>
            </th>
            {roles.map((r) => (
              <th key={r} scope="col" className="pr-3 text-right font-normal">
                {plain ? (
                  <span className="block py-2.5">{ROLES[r].label}</span>
                ) : (
                  <button
                    onClick={() => setHelp(help === r ? null : r)}
                    aria-expanded={help === r}
                    className="h-11 pl-3 underline decoration-dotted underline-offset-4"
                  >
                    {ROLES[r].label}
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PRODUCTS.map((p) => (
            <tr key={p.id} className={`border-t border-line ${from ? 'h-[52px]' : 'h-11'}`}>
              <th scope="row" className="pl-3 text-left font-normal">{p.label}</th>
              {roles.map((r) => {
                const value = effectiveRate(tier.rates[p.id][r], verifiedMM)
                const old = from && effectiveRate(from.rates[p.id][r], verifiedMM)
                return (
                  <td key={r} className="pr-3 text-right">
                    <Rate value={value} />
                    {old !== undefined && old !== value && (
                      <s className="block text-[12px] leading-4 tabular-nums text-muted">
                        <span className="sr-only">was </span>
                        {pct(old)}
                      </s>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-live="polite">
        {help && <p className="border-t border-line px-3 py-2.5 text-[12px] leading-[18px] text-muted">{ROLES[help].help}</p>}
      </div>
    </>
  )
}

/** Rebates (negative fees) read as money earned: green with a plus. */
export function Rate({ value }: { value: number }) {
  return <span className={`tabular-nums ${value < 0 ? 'text-green' : ''}`}>{value < 0 ? `+${pct(value)}` : pct(value)}</span>
}

/* ─────────── Fees, before joining ─────────── */

const EXAMPLE = 10_000

function StartingFees({ onConnect, onTab }: { onConnect: () => void; onTab: (t: Tab) => void }) {
  const [start, first] = TIERS
  const cell = 'flex min-h-[68px] items-center justify-between gap-1 px-3 py-2.5 text-left active:bg-secondary'
  return (
    <>
      <Card title="Starting fees">
        <FeeTable tier={start} verifiedMM={false} />
        <p className="border-t border-line px-3 py-2.5 text-[12px] leading-[18px] text-muted">
          A {money(EXAMPLE)} options trade costs <span className="text-fg">{money((EXAMPLE * start.rates.options.taker) / 100)}</span> as a taker.
        </p>
      </Card>

      <Card title="Pay less">
        <div className="grid grid-cols-2 divide-x divide-line">
          <button className={cell} onClick={() => onTab('stake')}>
            <span>
              <Stat label="Stake">from {compact(first.stake)} DRV</Stat>
            </span>
            <Chevron />
          </button>
          <button className={cell} onClick={() => onTab('tiers')}>
            <span>
              <Stat label="Or trade, over 28 days">from {usd(first.volume)}</Stat>
            </span>
            <Chevron />
          </button>
        </div>
        <p className="border-t border-line px-3 py-2.5 text-[12px] leading-[18px] text-muted">
          Either one cuts the options taker fee to <span className="text-fg">{pct(first.rates.options.taker)}</span>.
        </p>
      </Card>

      <button className={button} onClick={onConnect}>
        Connect a wallet
      </button>
    </>
  )
}

/* ─────────── Fees, connected ─────────── */

function AccountFees(props: { account: Account; current: Tier; onStake: () => void; initialPreview: number | null }) {
  const { account, current } = props
  const [level, setLevel] = useState(Math.max(current.level, props.initialPreview ?? 0))
  const shown = tierByLevel(level) ?? current
  const previewing = shown.level !== current.level
  const paid = feesPaid(account, current)
  const then = feesPaid(account, shown)
  const target = previewing ? shown : tierByLevel(current.level + 1)
  const atTop = current.level === TOP.level

  return (
    <>
      <Card title="Your tier" aside={<span className="text-[14px] font-medium text-orange">Tier {current.level}</span>}>
        {!atTop && <TierSlider min={current.level} max={TOP.level} value={level} onChange={setLevel} />}
        <div className={`grid grid-cols-2 divide-x divide-line ${atTop ? '' : 'border-t border-line'}`}>
          <div className="px-3 py-2.5">
            <Stat label="You paid, last 28 days">{money(paid)}</Stat>
          </div>
          <div className="px-3 py-2.5">
            {previewing ? <Stat label={`At Tier ${shown.level}`}>{money(then)}</Stat> : <Stat label="On volume of">{usd(account.volume)}</Stat>}
          </div>
        </div>
        <p aria-live="polite" className="border-t border-line px-3 py-2.5 text-[12px] leading-[18px] text-muted">
          {atTop ? (
            'These are the lowest fees on Derive.'
          ) : previewing ? (
            <>
              Same trades, <span className="text-green">{money(paid - then)} less</span> in fees.
            </>
          ) : (
            'Move the slider to see your fees at the next tiers.'
          )}
        </p>
      </Card>

      <Card title={previewing ? `Fees at Tier ${shown.level}` : 'Your fees'}>
        <FeeTable tier={shown} verifiedMM={account.verifiedMM} from={atTop ? undefined : current} />
      </Card>

      {target && <Goals account={account} target={target} onStake={props.onStake} />}
    </>
  )
}

function Goals({ account, target, onStake }: { account: Account; target: Tier; onStake: () => void }) {
  const p = progressTo(target, account)
  const share = p.tradeVia === 'share'
  return (
    <Card title={`To reach Tier ${target.level}`} aside={<span className="text-[12px] text-muted">{target.requiresBoth ? 'Both needed' : 'Either one'}</span>}>
      <div className="px-3 py-3">
        <Goal
          label="Trade, over 28 days"
          value={share ? `${account.share}%` : usd(account.volume)}
          target={share ? `${target.share}% of volume` : usd(target.volume)}
          progress={p.trade}
        />
      </div>
      <button onClick={onStake} className="block w-full border-t border-line px-3 py-3 text-left active:bg-secondary">
        <Goal label="Stake" value={compact(account.stake)} target={`${compact(target.stake)} DRV`} progress={p.own} />
      </button>
    </Card>
  )
}

function Goal(props: { label: string; value: string; target: string; progress: number }) {
  return (
    <>
      <span className="flex items-center justify-between text-[14px] leading-5">
        <span>{props.label}</span>
        {props.progress >= 1 ? (
          <Check />
        ) : (
          <span className="tabular-nums text-muted">
            <span className="text-fg">{props.value}</span> of {props.target}
          </span>
        )}
      </span>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-fill">
        <span className="block h-full bg-orange" style={{ width: `${props.progress * 100}%` }} />
      </span>
    </>
  )
}

/* ─────────── Tiers ─────────── */

const summary = (t: Tier) => (t.level === 1 ? 'Everyone' : `${usd(t.volume)} ${t.requiresBoth ? 'and' : 'or'} ${compact(t.stake)} DRV`)

function Tiers({ current, onOpen }: { current: Tier | null; onOpen: (l: number) => void }) {
  const [product, setProduct] = useState<Product>('options')
  const grid = 'grid grid-cols-[1fr_74px_58px_14px] items-center gap-2 px-3'
  return (
    <>
      <Segmented label="Product" items={PRODUCTS} value={product} onChange={setProduct} />
      <Card>
        <div className={`${grid} h-9 text-[12px] text-muted`} aria-hidden>
          <span>To qualify</span>
          <span className="text-right">Maker</span>
          <span className="text-right">Taker</span>
        </div>
        {TIERS.map((t) => {
          const you = current?.level === t.level
          const r = t.rates[product]
          return (
            <button
              key={t.level}
              onClick={() => onOpen(t.level)}
              aria-label={`Tier ${t.level}${you ? ', your tier' : ''}. ${summary(t)}. ${r.maker < 0 ? 'Maker rebate' : 'Maker'} ${pct(r.maker)}, taker ${pct(r.taker)}`}
              className={`${grid} min-h-[56px] w-full border-t border-line py-2 text-left text-[14px] active:bg-secondary`}
            >
              <span>
                <span className="block leading-5">
                  Tier {t.level}
                  {you && <span className="ml-2 text-[12px] text-orange">You</span>}
                </span>
                <span className="block text-[12px] leading-4 text-muted">{summary(t)}</span>
              </span>
              <span className="text-right text-[13px]">
                <Rate value={r.maker} />
              </span>
              <span className="text-right text-[13px]">
                <Rate value={r.taker} />
              </span>
              <Chevron />
            </button>
          )
        })}
      </Card>
      <p className="text-[12px] leading-[18px] text-muted">Green rates are rebates, paid to verified market makers.</p>
    </>
  )
}

/* ─────────── Stake ─────────── */

function Stake({ account, onOpen }: { account: Account | null; onOpen: (l: number) => void }) {
  const stake = account?.stake ?? 0
  return (
    <>
      {account && (
        <Card>
          <div className="px-3 py-2.5">
            <Stat label="You have staked">{stake.toLocaleString('en-US')} DRV</Stat>
          </div>
        </Card>
      )}
      <Card title="What each amount gets you">
        {TIERS.slice(1).map((t, i) => {
          const met = stake >= t.stake && (!t.requiresBoth || (!!account && meetsTrade(t, account)))
          return (
            <button
              key={t.level}
              onClick={() => onOpen(t.level)}
              className={`flex h-12 w-full items-center gap-2 px-3 text-left text-[14px] active:bg-secondary ${i ? 'border-t border-line' : ''}`}
            >
              <span className="flex-1 tabular-nums">
                {compact(t.stake)} DRV{t.requiresBoth && <span className="text-muted"> and {usd(t.volume)} traded</span>}
              </span>
              {met && <Check />}
              <span className="text-muted">Tier {t.level}</span>
              <Chevron />
            </button>
          )
        })}
      </Card>
      <a href="https://app.derive.xyz/stake" target="_blank" rel="noreferrer" className={button}>
        Stake DRV
      </a>
    </>
  )
}

/* ─────────── Tier drawer ─────────── */

function Requirements({ t }: { t: Tier }) {
  const rows: [string, ReactNode][] =
    t.level === 1
      ? [['Open to everyone', '']]
      : [
          ['28-day volume', usd(t.volume)],
          ['or share of all volume', `${t.share}%`],
          [t.requiresBoth ? 'and staked' : 'or staked', `${compact(t.stake)} DRV`],
        ]
  return rows.map(([label, value], i) => (
    <div key={label} className={`flex h-10 items-center justify-between px-3 text-[14px] ${i ? 'border-t border-line' : ''}`}>
      <span>{label}</span>
      <span className="tabular-nums text-muted">{value}</span>
    </div>
  ))
}

export function TierDrawer(props: { level: number | null; current: Tier | null; onChange: (l: number) => void; onClose: () => void }) {
  const { level, current, onChange, onClose } = props
  const t = level ? tierByLevel(level) : undefined
  const open = !!t
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    dialog.current?.focus({ preventScroll: true })
    // The page behind is inert until React commits, so restore focus a frame later
    return () => void requestAnimationFrame(() => opener?.focus({ preventScroll: true }))
  }, [open])

  const go = (l: number) => tierByLevel(l) && onChange(l)

  return (
    <AnimatePresence>
      {t && (
        <motion.div key="drawer" className="absolute inset-0 z-40">
          <motion.div
            className="absolute inset-0 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={`Tier ${t.level}`}
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowRight') go(t.level + 1)
              if (e.key === 'ArrowLeft') go(t.level - 1)
            }}
            className="drawer absolute inset-x-0 bottom-0 touch-none border-t border-line bg-card px-3 pt-2 outline-none"
            initial={{ y: '100%' }}
            animate={{ y: 0, x: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
            drag
            dragDirectionLock
            dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
            dragElastic={{ top: 0, bottom: 0.7, left: 0.1, right: 0.1 }}
            onDragEnd={(_, i) => {
              if (Math.abs(i.offset.x) > Math.abs(i.offset.y)) {
                if (Math.abs(i.offset.x) > 50) go(t.level + (i.offset.x < 0 ? 1 : -1))
              } else if (i.offset.y > 90 || i.velocity.y > 500) onClose()
            }}
          >
            <div className="mx-auto h-1 w-8 rounded-full bg-fill" />
            <div className="flex h-12 items-center justify-between">
              <h2 className="text-[16px] font-medium">
                Tier {t.level}
                {current?.level === t.level && <span className="ml-2 text-[12px] font-normal text-orange">You</span>}
              </h2>
              <button onClick={onClose} aria-label="Close" className="-mr-3 grid size-11 place-items-center text-muted">
                <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mb-3 flex rounded bg-secondary p-0.5" role="group" aria-label="Choose a tier">
              {TIERS.map(({ level: l }) => (
                <button
                  key={l}
                  aria-label={`Tier ${l}`}
                  aria-pressed={l === t.level}
                  onClick={() => onChange(l)}
                  className={`relative h-9 flex-1 rounded-[3px] text-[13px] font-medium before:absolute before:inset-x-0 before:-inset-y-1 ${
                    l === t.level ? 'bg-primary text-on-primary' : 'text-muted'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <Card>
              <FeeTable tier={t} verifiedMM plain />
            </Card>
            {/* Fixed height so the drawer does not jump between tiers */}
            <div className="min-h-[176px]">
              <Card title="To qualify">
                <Requirements t={t} />
              </Card>
            </div>
            <p className={`text-[12px] leading-4 text-muted ${t.rates.options.maker < 0 ? '' : 'invisible'}`}>
              Green rates are rebates, paid to verified market makers.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
