import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { PERSONAS, PRODUCTS, TIERS, type Account, type Product, type Tier } from './data'
import { Rate, type Tab } from './FeesScreen'
import { compact, money, pct, usd } from './format'
import { Checkmark, FloatingTabBar, glass, filled, Group, Row, SegmentedControl, Sheet, StepSlider, tinted } from './ios-ui'
import { effectiveRate, feesPaid, meetsTrade, progressTo, tierByLevel, tierFor } from './tiering'

const TABS = [
  { id: 'fees', label: 'Fees' },
  { id: 'tiers', label: 'Tiers' },
  { id: 'stake', label: 'Stake' },
] as const
const TOP = TIERS[TIERS.length - 1]
const EXAMPLE = 10_000
const summary = (t: Tier) => (t.level === 1 ? 'Everyone' : `${usd(t.volume)} ${t.requiresBoth ? 'and' : 'or'} ${compact(t.stake)} DRV`)

interface Props {
  pid: string
  onPid: (id: string) => void
  initialTab?: Tab
  initialSheet?: number | null
  initialPreview?: number | null
}

/** Version D: the flow from A, built with iOS lookalike components. */
export function Ios({ pid, onPid, initialTab = 'fees', initialSheet = null, initialPreview = null }: Props) {
  const account = PERSONAS.find((p) => p.id === pid)?.account ?? null
  const current = account ? tierFor(account) : null
  const [tab, setTab] = useState<Tab>(initialTab)
  const [scrolled, setScrolled] = useState<Partial<Record<Tab, boolean>>>({})
  const [level, setLevel] = useState<number | null>(initialSheet)
  const [connecting, setConnecting] = useState(false)
  const [menu, setMenu] = useState(false)
  const scrollers = useRef<Partial<Record<Tab, HTMLDivElement | null>>>({})
  const connect = () => setConnecting(true)

  const select = (id: Tab) => {
    if (id === tab) scrollers.current[id]?.scrollTo({ top: 0, behavior: 'smooth' })
    setTab(id)
  }

  return (
    <div className="ios relative h-full overflow-hidden">
      <div className="h-full" inert={level !== null || connecting}>
        <header className={`ios-nav absolute inset-x-0 top-0 z-20 transition-colors ${scrolled[tab] ? 'bg-bg/75 backdrop-blur-xl' : ''}`}>
          <div className="relative flex h-[52px] items-center justify-end px-4">
            <span aria-hidden className={`absolute inset-x-0 text-center text-[17px] font-semibold transition-opacity ${scrolled[tab] ? '' : 'opacity-0'}`}>
              {TABS.find((t) => t.id === tab)!.label}
            </span>
            {account ? (
              <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account 0x3537...C07b" className={`relative h-11 rounded-full px-4 text-[14px] font-medium active:opacity-70 ${glass}`}>
                0x35...C07b
              </button>
            ) : (
              <button onClick={connect} className="relative h-9 rounded-full bg-primary px-4 text-[15px] font-medium text-on-primary before:absolute before:inset-x-0 before:-inset-y-1 active:opacity-80">
                Connect
              </button>
            )}
          </div>
        </header>

        {/* A new account starts from a clean slate */}
        <main key={pid} className="h-full">
          {TABS.map((t) => (
            <div
              key={t.id}
              ref={(el) => {
                scrollers.current[t.id] = el
              }}
              inert={t.id !== tab}
              onScroll={(e) => {
                const on = e.currentTarget.scrollTop > 40
                if (on !== !!scrolled[t.id]) setScrolled((s) => ({ ...s, [t.id]: on }))
              }}
              className={`ios-page no-scrollbar absolute inset-0 overflow-y-auto px-4 ${t.id === tab ? '' : 'invisible'}`}
            >
              <h1 className="px-1 pb-4 text-[34px] font-semibold leading-[41px] tracking-[-0.02em]">{t.label}</h1>
              {t.id === 'fees' &&
                (account && current ? (
                  <AccountFees account={account} current={current} onStake={() => setTab('stake')} initialPreview={initialPreview} />
                ) : (
                  <StartingFees onConnect={connect} onTab={setTab} />
                ))}
              {t.id === 'tiers' && <Tiers current={current} onOpen={setLevel} />}
              {t.id === 'stake' && <Stake account={account} onOpen={setLevel} />}
            </div>
          ))}
        </main>
        <FloatingTabBar items={TABS} value={tab} onChange={select} />
        <AccountMenu open={menu} pid={pid} onClose={() => setMenu(false)} onPid={onPid} />
      </div>

      <TierSheet level={level} current={current} onChange={setLevel} onClose={() => setLevel(null)} />
      <ConnectSheet
        open={connecting}
        onClose={() => setConnecting(false)}
        onConnected={() => {
          setConnecting(false)
          setTab('fees')
          setScrolled({})
          onPid('trader')
        }}
      />
    </div>
  )
}

/* ─────────── Fees ─────────── */

export function FeeRows({ tier, verifiedMM, from }: { tier: Tier; verifiedMM: boolean; from?: Tier }) {
  const roles = ['maker', 'taker'] as const
  return (
    <table className="w-full table-fixed text-[17px]">
      <thead>
        <tr className="text-[13px] text-muted">
          <th scope="col" className="w-[32%]"><span className="sr-only">Product</span></th>
          <th scope="col" className="pt-3 text-right font-normal">Maker</th>
          <th scope="col" className="pr-[var(--ios-pad)] pt-3 text-right font-normal">Taker</th>
        </tr>
      </thead>
      <tbody>
        {PRODUCTS.map((p) => (
          <tr key={p.id} className={`ios-row relative ${from ? 'h-[58px]' : 'h-[48px]'}`}>
            <th scope="row" className="pl-[var(--ios-pad)] text-left font-normal">{p.label}</th>
            {roles.map((r) => {
              const value = effectiveRate(tier.rates[p.id][r], verifiedMM)
              const old = from && effectiveRate(from.rates[p.id][r], verifiedMM)
              return (
                <td key={r} className="text-right leading-5 last:pr-[var(--ios-pad)]">
                  <Rate value={value} />
                  {old !== undefined && old !== value && (
                    <s className="block text-[13px] leading-4 tabular-nums text-muted">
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
  )
}

const ORDERS = 'Maker orders wait in the book. Taker orders fill right away.'

function StartingFees({ onConnect, onTab }: { onConnect: () => void; onTab: (t: Tab) => void }) {
  const [start, first] = TIERS
  return (
    <>
      <Group title="Starting fees" footer={<>{ORDERS} A {money(EXAMPLE)} options trade costs {money((EXAMPLE * start.rates.options.taker) / 100)} as a taker.</>}>
        <FeeRows tier={start} verifiedMM={false} />
      </Group>
      <Group title="Pay less" aside="Either one" footer={`Either one cuts the options taker fee to ${pct(first.rates.options.taker)}.`}>
        <Row onClick={() => onTab('stake')}>
          <span className="flex-1">Stake</span>
          <span className="text-muted">from {compact(first.stake)} DRV</span>
        </Row>
        <Row onClick={() => onTab('tiers')}>
          <span className="flex-1">Trade, over 28 days</span>
          <span className="text-muted">from {usd(first.volume)}</span>
        </Row>
      </Group>
      <button className={filled} onClick={onConnect}>Connect a wallet</button>
    </>
  )
}

function AccountFees(props: { account: Account; current: Tier; onStake: () => void; initialPreview: number | null }) {
  const { account, current } = props
  const [level, setLevel] = useState(Math.min(TOP.level, Math.max(current.level, props.initialPreview ?? 0)))
  const shown = tierByLevel(level) ?? current
  const previewing = shown.level !== current.level
  const atTop = current.level === TOP.level
  const target = previewing ? shown : tierByLevel(current.level + 1)
  const paid = feesPaid(account, current)
  const then = feesPaid(account, shown)
  const p = target && progressTo(target, account)
  const share = p?.tradeVia === 'share'

  return (
    <>
      <Group
        title="Your tier"
        aside={<span className="font-medium text-orange">Tier {current.level}</span>}
        footer={
          <span aria-live="polite">
            {atTop ? 'These are the lowest fees on Derive.' : previewing ? <>Same trades, <span className="text-green">{money(paid - then)} less</span> in fees.</> : 'Move the slider to see your fees at the next tiers.'}
          </span>
        }
      >
        {!atTop && <StepSlider min={current.level} max={TOP.level} value={level} onChange={setLevel} />}
        <Row>
          <span className="flex-1">Paid, last 28 days</span>
          <span className="tabular-nums text-muted">{money(paid)}</span>
        </Row>
        <Row>
          <span className="flex-1">{previewing ? `At Tier ${shown.level}` : 'Volume'}</span>
          <span className={`tabular-nums ${previewing ? '' : 'text-muted'}`}>{previewing ? money(then) : usd(account.volume)}</span>
        </Row>
      </Group>

      <Group title={previewing ? `Fees at Tier ${shown.level}` : 'Your fees'} footer={ORDERS}>
        <FeeRows tier={shown} verifiedMM={account.verifiedMM} from={atTop ? undefined : current} />
      </Group>

      {target && p && (
        <Group title={`To reach Tier ${target.level}`} aside={target.requiresBoth ? 'Both needed' : 'Either one'}>
          <Row>
            <Goal
              label="Trade"
              value={share ? `${account.share}%` : usd(account.volume)}
              target={share ? `${target.share}% of volume` : usd(target.volume)}
              progress={p.trade}
            />
          </Row>
          <Row onClick={props.onStake}>
            <Goal label="Stake" value={compact(account.stake)} target={`${compact(target.stake)} DRV`} progress={p.own} />
          </Row>
        </Group>
      )}
    </>
  )
}

function Goal(props: { label: string; value: string; target: string; progress: number }) {
  return (
    <span className="block min-w-0 flex-1 py-1.5">
      <span className="flex items-center justify-between">
        <span>{props.label}</span>
        {props.progress >= 1 ? <Checkmark /> : <span className="text-[15px] tabular-nums text-muted"><span className="text-fg">{props.value}</span> of {props.target}</span>}
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full bg-orange" style={{ width: `${props.progress * 100}%` }} />
      </span>
    </span>
  )
}

/* ─────────── Tiers and Stake ─────────── */

function Tiers({ current, onOpen }: { current: Tier | null; onOpen: (l: number) => void }) {
  const [product, setProduct] = useState<Product>('options')
  return (
    <>
      <div className="mb-5"><SegmentedControl label="Product" items={PRODUCTS} value={product} onChange={setProduct} /></div>
      <div className="flex gap-2 pb-2 pl-4 pr-[34px] text-[13px] text-muted" aria-hidden>
        <span className="flex-1">To qualify</span>
        <span className="w-[76px] text-right">Maker</span>
        <span className="w-[62px] text-right">Taker</span>
      </div>
      <Group footer="Green rates are rebates, paid to verified market makers.">
        {TIERS.map((t) => {
          const you = current?.level === t.level
          const r = t.rates[product]
          return (
            <Row
              key={t.level}
              onClick={() => onOpen(t.level)}
              label={`Tier ${t.level}${you ? ', your tier' : ''}. ${summary(t)}. ${r.maker < 0 ? 'Maker rebate' : 'Maker'} ${pct(r.maker)}, taker ${pct(r.taker)}`}
            >
              <span className="min-w-0 flex-1 py-1">
                <span className="block">Tier {t.level}{you && <span className="ml-2 text-[13px] font-medium text-orange">You</span>}</span>
                <span className="block text-[13px] leading-[18px] text-muted">{summary(t)}</span>
              </span>
              <span className="w-[76px] text-right text-[15px]"><Rate value={r.maker} /></span>
              <span className="w-[62px] text-right text-[15px]"><Rate value={r.taker} /></span>
            </Row>
          )
        })}
      </Group>
    </>
  )
}

function Stake({ account, onOpen }: { account: Account | null; onOpen: (l: number) => void }) {
  const stake = account?.stake ?? 0
  return (
    <>
      {account && (
        <Group>
          <Row>
            <span className="flex-1">You have staked</span>
            <span className="tabular-nums text-muted">{stake.toLocaleString('en-US')} DRV</span>
          </Row>
        </Group>
      )}
      <Group title="What each amount gets you" footer="Staking lowers your fees at any volume. Tier 5 also needs trading volume.">
        {TIERS.slice(1).map((t) => {
          const met = stake >= t.stake && (!t.requiresBoth || (!!account && meetsTrade(t, account)))
          return (
            <Row key={t.level} onClick={() => onOpen(t.level)}>
              <span className="flex-1 tabular-nums">
                {compact(t.stake)} DRV
                {t.requiresBoth && <span className="block text-[13px] leading-[18px] text-muted">and {usd(t.volume)} traded</span>}
              </span>
              {met && <Checkmark />}
              <span className="text-muted">Tier {t.level}</span>
            </Row>
          )
        })}
      </Group>
      <a href="https://app.derive.xyz/stake" target="_blank" rel="noreferrer" className={filled}>Stake DRV</a>
    </>
  )
}

/* ─────────── Sheets and menu ─────────── */

export function TierSheet(props: { level: number | null; current: Tier | null; onChange: (l: number) => void; onClose: () => void }) {
  const t = props.level ? tierByLevel(props.level) : undefined
  const go = (l: number) => tierByLevel(l) && props.onChange(l)
  return (
    <Sheet
      open={!!t}
      onClose={props.onClose}
      title={t && <>Tier {t.level}{props.current?.level === t.level && <span className="ml-2 text-[13px] font-medium text-orange">You</span>}</>}
    >
      {t && (
        <>
          <SegmentedControl label="Choose a tier" items={TIERS.map((x) => ({ id: x.level, label: `${x.level}`, hint: `Tier ${x.level}` }))} value={t.level} onChange={props.onChange} />
          <motion.div
            className="ios-raised touch-pan-y pt-5"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragEnd={(_, i) => Math.abs(i.offset.x) > 50 && go(t.level + (i.offset.x < 0 ? 1 : -1))}
          >
            <Group><FeeRows tier={t} verifiedMM /></Group>
            {/* Fixed height so the sheet does not jump between tiers */}
            <div className="-mt-2 min-h-[218px]">
              <Group title="To qualify" footer={t.rates.options.maker < 0 && 'Green rates are rebates, paid to verified market makers.'}>
                {(t.level === 1
                  ? [['Open to everyone', '']]
                  : [
                      ['28-day volume', usd(t.volume)],
                      ['or share of all volume', `${t.share}%`],
                      [t.requiresBoth ? 'and staked' : 'or staked', `${compact(t.stake)} DRV`],
                    ]
                ).map(([label, value]) => (
                  <Row key={label}>
                    <span className="flex-1">{label}</span>
                    <span className="tabular-nums text-muted">{value}</span>
                  </Row>
                ))}
              </Group>
            </div>
          </motion.div>
        </>
      )}
    </Sheet>
  )
}

/** Simulated: nothing typed here is sent or stored. */
export function ConnectSheet({
  open,
  intro = 'See your tier and what your last 28 days of trading cost.',
  note = 'Prototype: nothing you enter is sent. Connecting loads an example account.',
  icons,
  onClose,
  onConnected,
}: { open: boolean; intro?: string; note?: string; icons?: Record<string, ReactNode>; onClose: () => void; onConnected: () => void }) {
  const [pending, setPending] = useState<string | null>(null)
  const done = useRef(onConnected)
  useEffect(() => {
    done.current = onConnected
  })
  useEffect(() => {
    if (!pending) return
    const id = setTimeout(() => {
      setPending(null)
      done.current()
    }, 900)
    return () => clearTimeout(id)
  }, [pending])

  const close = () => {
    setPending(null)
    onClose()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setPending('Email')
  }
  return (
    <Sheet open={open} title="Connect to Derive" onClose={close}>
      <p className="pb-5 text-center text-[15px] leading-5 text-muted">{intro}</p>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          required
          autoComplete="email"
          aria-label="Email"
          placeholder="Email"
          className="h-[50px] w-full rounded-full bg-white/10 px-5 text-[17px] outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-orange"
        />
        <button className={filled} disabled={!!pending}>{pending === 'Email' ? 'Connecting…' : 'Continue with email'}</button>
      </form>
      <p className="py-4 text-center text-[13px] text-muted">or connect a wallet</p>
      <div className="space-y-3">
        {['Coinbase Wallet', 'WalletConnect'].map((w) => (
          <button key={w} className={tinted} disabled={!!pending} onClick={() => setPending(w)}>{icons?.[w]}{pending === w ? 'Connecting…' : w}</button>
        ))}
      </div>
      <p className="pt-4 text-center text-[13px] leading-[18px] text-muted">{note}</p>
    </Sheet>
  )
}

/** iOS pull-down menu. Also switches example accounts on a real phone, where the side panel is hidden. */
export function AccountMenu({ open, pid, onClose, onPid }: { open: boolean; pid: string; onClose: () => void; onPid: (id: string) => void }) {
  const pick = (id: string) => {
    onClose()
    onPid(id)
  }
  const item = 'flex h-11 w-full items-center gap-2 px-4 text-left text-[16px] active:bg-white/10'
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="menu" className="absolute inset-0 z-30" exit={{ opacity: 0 }} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
          <button aria-label="Close menu" className="absolute inset-0 w-full" onClick={onClose} />
          <motion.div
            className={`ios-menu absolute right-4 w-[250px] origin-top-right overflow-hidden rounded-[26px] py-2 ${glass} !bg-secondary/90`}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', duration: 0.3, bounce: 0.15 }}
          >
            <p className="px-4 pb-1 pt-1.5 text-[13px] text-muted">Example accounts</p>
            {PERSONAS.filter((p) => p.account).map((p) => (
              <button key={p.id} className={item} aria-pressed={p.id === pid} onClick={() => pick(p.id)}>
                <span className="w-5 text-orange" aria-hidden>{p.id === pid && '✓'}</span>
                {p.label}
              </button>
            ))}
            <div className="mx-4 my-1.5 h-px bg-white/10" />
            <button className={`${item} text-[#ff6961]`} onClick={() => pick('guest')}><span className="w-5" />Disconnect</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
