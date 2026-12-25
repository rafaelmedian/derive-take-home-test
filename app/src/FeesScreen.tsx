import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { PRODUCTS, TIERS, type Account, type Product, type Tier } from './data'
import { compact, money, pct, usd } from './format'
import { effectiveRate, estFees, meetsTrade, progressTo, tierByLevel, tierFor } from './tiering'
import { Bar, DeriveMark, Eyebrow, OwnerSeal, SectionHead, STATIC, StrataMini, calm } from './ui'

interface Props {
  account: Account | null
  scrollable?: boolean
  initialSheet?: number | null
  initialProduct?: Product
}

export function FeesScreen({ account, scrollable = true, initialSheet = null, initialProduct = 'options' }: Props) {
  const [product, setProduct] = useState<Product>(initialProduct)
  const [sheet, setSheet] = useState<number | null>(initialSheet)
  const current = account ? tierFor(account) : null

  return (
    <div className="relative h-full">
      <div className={scrollable ? 'no-scrollbar h-full overflow-y-auto overscroll-contain' : ''}>
        <TopBar connected={!!account} />
        <Header />
        <ProductTabs product={product} onChange={setProduct} />
        {account && current ? (
          <StandingCard account={account} current={current} product={product} />
        ) : (
          <GuestCard />
        )}
        <Ladder product={product} current={current} account={account} onOpen={setSheet} />
        <Owners account={account} />
        <Simulator key={JSON.stringify(account)} account={account} product={product} />
        <FinePrint />
        <footer className="px-5 pb-12 pt-8 text-[11px] leading-relaxed text-dim">
          Fee rates are percentages of notional. Built to last: tiers reward sustained activity and ownership, not
          one-off spikes.
        </footer>
      </div>

      <TierSheet
        level={sheet}
        current={current}
        account={account}
        onClose={() => setSheet(null)}
      />
    </div>
  )
}

/* ───────────────────────── Top ───────────────────────── */

function TopBar({ connected }: { connected: boolean }) {
  return (
    <div className="flex h-12 items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <DeriveMark />
        <span className="text-[15px] font-semibold tracking-tight">Derive</span>
      </div>
      <div className="flex items-center gap-2">
        {connected ? (
          <span className="num rounded-md border border-line bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-muted">
            0x3537…C07b
          </span>
        ) : (
          <button className="rounded-md bg-fg px-3 py-1.5 text-[12px] font-medium text-bg">Connect</button>
        )}
        <button aria-label="Menu" className="grid size-8 place-items-center rounded-md text-muted">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 8h16M4 16h16" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function Header() {
  return (
    <header className="px-5 pb-5 pt-5">
      <h1 className="text-[34px] font-medium leading-none tracking-[-0.03em]">Fees</h1>
      <p className="mt-2.5 text-[15px] leading-snug text-muted">Trade more, or own more, to pay less.</p>
      <p className="mt-3 flex items-center gap-2 text-[11px] text-dim">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-green opacity-50" />
          <span className="relative inline-flex size-1.5 rounded-full bg-green" />
        </span>
        <span className="num">Updated 12 min ago · rolling 28 days</span>
      </p>
    </header>
  )
}

function ProductTabs({ product, onChange }: { product: Product; onChange: (p: Product) => void }) {
  return (
    <div className="sticky top-0 z-20 bg-bg/85 px-4 pb-3 pt-2 backdrop-blur-md">
      <div role="tablist" aria-label="Product" className="grid grid-cols-3 rounded-lg border border-line bg-white/[0.03] p-0.5">
        {PRODUCTS.map((p) => {
          const active = p.id === product
          return (
            <button
              key={p.id}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(p.id)}
              className={`relative h-8 rounded-md text-[13px] font-medium transition-colors ${active ? 'text-fg' : 'text-dim'}`}
            >
              {active && (
                <motion.span
                  layoutId="product-pill"
                  className="absolute inset-0 rounded-md bg-white/[0.09] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]"
                  transition={{ duration: 0.35, ease: calm }}
                />
              )}
              <span className="relative">{p.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ───────────────────────── Standing ───────────────────────── */

function Rate({ value, label, verifiedMM, large }: { value: number; label: string; verifiedMM: boolean; large?: boolean }) {
  const rebate = value < 0 && verifiedMM
  const locked = value < 0 && !verifiedMM
  return (
    <div>
      <Eyebrow>{label}</Eyebrow>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p
          key={value}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3, ease: calm }}
          className={`num mt-1 ${large ? 'text-[22px]' : 'text-[15px]'} ${rebate ? 'text-green' : 'text-fg'}`}
        >
          {rebate && '+'}
          {pct(effectiveRate(value, verifiedMM))}
        </motion.p>
      </AnimatePresence>
      {rebate && <p className="mt-0.5 text-[11px] text-green-dim">You earn this on maker fills</p>}
      {locked && <p className="mt-0.5 text-[11px] text-dim">Verified makers earn {pct(value)}</p>}
    </div>
  )
}

function heldBy(t: Tier, a: Account) {
  if (t.level === 1) return 'Where everyone starts.'
  const trade = meetsTrade(t, a)
  const own = a.stake >= t.stake
  if (t.level === 5) return 'Top of the ladder. Held by trading and owning.'
  if (trade && own) return 'Held by trading and owning.'
  return trade ? 'Held by trading.' : 'Held by owning.'
}

function StandingCard({ account, current, product }: { account: Account; current: Tier; product: Product }) {
  const next = tierByLevel(current.level + 1)
  const rates = current.rates[product]
  const productLabel = PRODUCTS.find((p) => p.id === product)!.label.toLowerCase()

  return (
    <section aria-label="Your standing" className="relative mx-4 overflow-hidden rounded-xl border border-line bg-card">
      <div className="grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-orange/10 blur-3xl" />
      <div className="relative p-5">
        <div className="flex items-start justify-between">
          <div>
            <Eyebrow>Your standing</Eyebrow>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[44px] font-medium leading-none tracking-[-0.04em]">Tier {current.level}</span>
              <span className="num text-[13px] text-dim">of 5</span>
            </div>
            <p className="mt-2 text-[13px] text-muted">{heldBy(current, account)}</p>
          </div>
          <StrataMini level={current.level} className="mt-1" />
        </div>

        {account.stake > 0 && (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-orange/20 bg-orange/[0.06] px-3 py-2">
            <OwnerSeal size={26} />
            <p className="text-[12px] leading-tight">
              <span className="text-fg">Owner</span>
              <span className="text-muted">
                {account.ownerDays ? ` for ${account.ownerDays} days` : ''} · {compact(account.stake, 2)} stDRV
              </span>
            </p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
          <Rate label={`${productLabel} maker`} value={rates.maker} verifiedMM={account.verifiedMM} large />
          <Rate label={`${productLabel} taker`} value={rates.taker} verifiedMM={account.verifiedMM} large />
        </div>

        {next ? <NextTier account={account} current={current} next={next} product={product} /> : <TopOfLadder />}
      </div>
    </section>
  )
}

function NextTier({ account, current, next, product }: { account: Account; current: Tier; next: Tier; product: Product }) {
  const p = progressTo(next, account)
  const closest = next.requiresBoth || Math.max(p.trade, p.own) < 0.05 || p.trade === p.own ? null : p.trade > p.own ? 'trade' : 'own'
  const saved = estFees(account.volume, current, product, account.verifiedMM) - estFees(account.volume, next, product, account.verifiedMM)

  return (
    <div className="mt-5 border-t border-line pt-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] font-medium">Reach Tier {next.level}</p>
        <p className="text-[11px] text-dim">{next.requiresBoth ? 'Needs both paths' : 'Either path works'}</p>
      </div>

      <div className="mt-3 space-y-4">
        <PathRow
          label="Trade"
          hint={
            p.tradeVia === 'share'
              ? `${account.share.toFixed(1)}% of ${next.share}% exchange share`
              : `or ${next.share}% of exchange volume`
          }
          value={p.tradeVia === 'share' ? `${account.share.toFixed(1)}%` : usd(account.volume, 2)}
          target={p.tradeVia === 'share' ? `${next.share}%` : usd(next.volume)}
          progress={p.trade}
          closest={closest === 'trade'}
        />
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.1em] text-dim">
          <span className="h-px flex-1 bg-line" />
          {next.requiresBoth ? <span className="text-orange">and</span> : 'or'}
          <span className="h-px flex-1 bg-line" />
        </div>
        <PathRow
          label="Own"
          hint="Staked DRV"
          value={compact(account.stake)}
          target={`${compact(next.stake)} stDRV`}
          progress={p.own}
          closest={closest === 'own'}
        />
      </div>

      {saved > 0 && (
        <p className="mt-5 rounded-lg bg-white/[0.03] px-3 py-2.5 text-[12px] leading-[1.5] text-muted">
          At your volume, Tier {next.level} saves about <span className="num text-fg">{money(saved)}</span> every 28 days.
          {saved < 10 && ' Fees are already low at this size. The ladder matters as you grow.'}
        </p>
      )}
    </div>
  )
}

function PathRow(props: { label: string; hint: string; value: string; target: string; progress: number; closest: boolean }) {
  const done = props.progress >= 1
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px]">
          {props.label}
          {props.closest && !done && <span className="ml-2 text-[11px] text-orange">Closest</span>}
          {done && <span className="ml-2 text-[11px] text-green">Met</span>}
        </p>
        <p className="num text-[13px]">
          {props.value}
          <span className="text-dim"> / {props.target}</span>
        </p>
      </div>
      <div className="mt-2">
        <Bar value={props.progress} done={done} />
      </div>
      <p className="mt-1.5 text-[11px] text-dim">{props.hint}</p>
    </div>
  )
}

function TopOfLadder() {
  return (
    <div className="mt-5 border-t border-line pt-4">
      <p className="text-[13px] font-medium">You hold the top tier</p>
      <p className="mt-1 text-[12px] leading-[1.5] text-muted">
        It's reserved for people who both trade and own. Thank you for building liquidity on Derive.
      </p>
    </div>
  )
}

function GuestCard() {
  return (
    <section className="relative mx-4 overflow-hidden rounded-xl border border-line bg-card p-5">
      <div className="grain pointer-events-none absolute inset-0" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <Eyebrow>Your standing</Eyebrow>
          <p className="mt-2 text-[22px] font-medium leading-tight tracking-[-0.02em]">Everyone starts at Tier 1</p>
          <p className="mt-2 text-[13px] leading-[1.5] text-muted">
            Climb by trading, or by owning stDRV. Connect a wallet to see where you stand.
          </p>
        </div>
        <StrataMini level={1} className="mt-1" />
      </div>
      <button className="relative mt-5 h-10 w-full rounded-md bg-fg text-[14px] font-medium text-bg">Connect wallet</button>
    </section>
  )
}

/* ───────────────────────── Ladder ───────────────────────── */

const STRATA_THICKNESS: Record<number, number> = { 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4 }

function Requirements({ t }: { t: Tier }) {
  if (t.level === 1) return <p className="text-[12px] text-dim">Everyone starts here</p>
  const or = <span className="text-dim"> or </span>
  if (t.requiresBoth)
    return (
      <div className="text-[12px] leading-[1.55]">
        <p>
          {usd(t.volume)}{or}
          {t.share}% share
        </p>
        <p>
          <span className="mr-1 rounded-[3px] bg-orange/15 px-1 py-px text-[10px] font-medium uppercase tracking-[0.06em] text-orange">
            and
          </span>
          {compact(t.stake)} stDRV
        </p>
      </div>
    )
  return (
    <div className="text-[12px] leading-[1.55]">
      <p>
        {usd(t.volume)}{or}
        {t.share}% share
      </p>
      <p>
        <span className="text-dim">or </span>
        {compact(t.stake)} stDRV
      </p>
    </div>
  )
}

function LadderRate({ value }: { value: number }) {
  const rebate = value < 0
  return (
    <div className="text-right">
      <p className={`num text-[12px] tracking-[-0.03em] ${rebate ? 'text-green' : ''}`}>
        {rebate && '+'}
        {pct(value)}
      </p>
      {rebate && <p className="text-[9px] uppercase tracking-[0.08em] text-green-dim">rebate</p>}
    </div>
  )
}

function Ladder({
  product,
  current,
  account,
  onOpen,
}: {
  product: Product
  current: Tier | null
  account: Account | null
  onOpen: (l: number) => void
}) {
  return (
    <section className="mt-9">
      <SectionHead
        title="The ladder"
        sub={
          <>
            Meet <em className="not-italic text-fg">any one</em> requirement to hold a tier. The top tier asks you to trade{' '}
            <em className="not-italic text-fg">and</em> own. Tap a tier for every rate.
          </>
        }
      />
      <div className="mx-4 overflow-hidden rounded-xl border border-line bg-card">
        <div className="grid grid-cols-[28px_1fr_66px_56px] gap-2 px-4 pb-2 pt-3 text-[10px] uppercase tracking-[0.08em] text-dim">
          <span>Tier</span>
          <span>28D volume or stake</span>
          <span className="text-right">Maker</span>
          <span className="text-right">Taker</span>
        </div>
        {[...TIERS].reverse().map((t, i) => {
          const isYou = current?.level === t.level
          return (
            <motion.button
              key={t.level}
              initial={STATIC ? false : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: calm, delay: i * 0.05 }}
              onClick={() => onOpen(t.level)}
              className={`relative grid w-full grid-cols-[28px_1fr_66px_56px] items-start gap-2 px-4 pb-4 pt-[18px] text-left transition-colors active:bg-white/[0.04] ${isYou ? 'bg-orange/[0.05]' : ''}`}
            >
              {/* stratum: a layer whose thickness grows with the tier */}
              <span
                aria-hidden
                className="absolute inset-x-0 top-0"
                style={{
                  height: STRATA_THICKNESS[t.level],
                  background: isYou ? 'var(--color-orange)' : `rgb(255 255 255 / ${0.06 + t.level * 0.025})`,
                }}
              />
              <div>
                <p className={`num text-[20px] leading-none ${isYou ? 'text-orange' : ''}`}>{t.level}</p>
                {isYou && <p className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.1em] text-orange">You</p>}
              </div>
              <Requirements t={t} />
              <LadderRate value={t.rates[product].maker} />
              <LadderRate value={t.rates[product].taker} />
            </motion.button>
          )
        })}
      </div>
      <p className="mx-5 mt-3 text-[11px] leading-[1.5] text-dim">
        <span className="text-green">+ Rebate</span>: you're paid for adding liquidity. Available to verified market makers
        {account?.verifiedMM ? ' (you are verified).' : '. '}
        {!account?.verifiedMM && <a className="text-muted underline decoration-line-strong underline-offset-2">Apply</a>}
      </p>
    </section>
  )
}

/* ───────────────────────── Owners ───────────────────────── */

function Owners({ account }: { account: Account | null }) {
  const stake = account?.stake ?? 0
  const milestones = [
    { stake: 200_000, label: 'Tier 2', note: '' },
    { stake: 500_000, label: 'Tier 3', note: '' },
    { stake: 1_000_000, label: 'Tier 4', note: '' },
    { stake: 1_000_000, label: 'Tier 5', note: 'with $500M volume' },
  ]
  return (
    <section className="mt-10 px-4">
      <div className="relative overflow-hidden rounded-xl border border-line bg-gradient-to-b from-[#16110d] to-card p-5">
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <Eyebrow className="text-orange/80">stDRV</Eyebrow>
            <h2 className="mt-2 text-[22px] font-medium leading-tight tracking-[-0.02em]">Owners pay less</h2>
          </div>
          <motion.div
            initial={STATIC ? false : { rotate: -20, opacity: 0 }}
            whileInView={{ rotate: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: calm }}
          >
            <OwnerSeal size={64} active={stake > 0 || !account} />
          </motion.div>
        </div>
        <p className="relative mt-3 text-[13px] leading-[1.55] text-muted text-pretty">
          Stake DRV to become an owner of the protocol you trade on. Owners climb the ladder without whale-sized volume,
          and the top tier is reserved for people who trade and own.
        </p>

        <ol className="relative mt-5 space-y-0">
          {milestones.map((m, i) => {
            const reached = stake >= m.stake && (m.label !== 'Tier 5' || (account ? meetsTrade(TIERS[4], account) : false))
            return (
              <li key={i} className="flex items-center gap-3 border-t border-line py-2.5 text-[13px]">
                <span
                  className={`grid size-4 place-items-center rounded-full border ${reached ? 'border-orange bg-orange' : 'border-line-strong'}`}
                >
                  {reached && (
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="#0a0a0a" strokeWidth="2.2">
                      <path d="M2.5 6.2 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="num">{compact(m.stake)} stDRV</span>
                {m.note && <span className="text-[11px] text-dim">{m.note}</span>}
                <span className="ml-auto text-muted">{m.label}</span>
              </li>
            )
          })}
        </ol>

        {account && (
          <p className="relative mt-1 text-[11px] text-dim">
            You stake <span className="num text-muted">{compact(stake, 2)} stDRV</span>
          </p>
        )}

        <div className="relative mt-5 grid grid-cols-2 gap-2">
          <button className="h-10 rounded-md bg-fg text-[14px] font-medium text-bg">Stake DRV</button>
          <button className="h-10 rounded-md border border-line-strong text-[14px] text-fg">How staking works</button>
        </div>
      </div>
    </section>
  )
}

/* ───────────────────────── Simulator ───────────────────────── */

// log scale: $1K → $1B
const toVol = (p: number) => (p <= 0 ? 0 : Math.pow(10, 3 + (6 * p) / 1000))
const fromVol = (v: number) => (v <= 1_000 ? 0 : Math.round(((Math.log10(v) - 3) / 6) * 1000))

function Simulator({ account, product }: { account: Account | null; product: Product }) {
  const [vp, setVp] = useState(fromVol(account?.volume ?? 0))
  const [stake, setStake] = useState(Math.min(1_500_000, account?.stake ?? 0))
  const volume = toVol(vp)
  const sim = { volume, share: 0, stake, verifiedMM: account?.verifiedMM ?? false }
  const t = tierFor(sim)
  const fees = estFees(volume, t, product, sim.verifiedMM)
  const last = useRef(t.level)

  useEffect(() => {
    if (last.current !== t.level) {
      navigator.vibrate?.(12)
      last.current = t.level
    }
  }, [t.level])

  return (
    <section className="mt-10">
      <SectionHead title="Where would you land?" sub="Drag to explore. Volume share isn't modelled here." />
      <div className="mx-4 rounded-xl border border-line bg-card p-5">
        <div className="flex items-end justify-between">
          <div>
            <Eyebrow>You'd hold</Eyebrow>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-[34px] font-medium leading-none tracking-[-0.03em]">
                Tier{' '}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={t.level}
                    className="inline-block"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: calm }}
                  >
                    {t.level}
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>
          </div>
          <StrataMini level={t.level} />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3">
          <Mini label="Maker" value={effectiveRate(t.rates[product].maker, sim.verifiedMM)} />
          <Mini label="Taker" value={t.rates[product].taker} />
          <div>
            <Eyebrow>Est. fees</Eyebrow>
            <p className="num mt-1 text-[14px]">{money(Math.max(0, fees))}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-[13px]">
            <label htmlFor="sim-vol">28D volume</label>
            <span className="num">{usd(volume, 1)}</span>
          </div>
          <input
            id="sim-vol"
            type="range"
            min={0}
            max={1000}
            value={vp}
            onChange={(e) => setVp(+e.target.value)}
            style={{ ['--fill' as string]: `${vp / 10}%` }}
          />
        </div>
        <div className="mt-2">
          <div className="flex justify-between text-[13px]">
            <label htmlFor="sim-stake">Staked DRV</label>
            <span className="num">{compact(stake, 2)}</span>
          </div>
          <input
            id="sim-stake"
            type="range"
            min={0}
            max={1_500_000}
            step={10_000}
            value={stake}
            onChange={(e) => setStake(+e.target.value)}
            style={{ ['--fill' as string]: `${(stake / 1_500_000) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] leading-[1.5] text-dim">
          Estimate assumes a 50/50 maker/taker mix and is directional only.
        </p>
      </div>
    </section>
  )
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <Eyebrow>{label}</Eyebrow>
      <p className={`num mt-1 text-[14px] ${value < 0 ? 'text-green' : ''}`}>
        {value < 0 && '+'}
        {pct(value)}
      </p>
    </div>
  )
}

/* ───────────────────────── Fine print ───────────────────────── */

function FinePrint() {
  const items = [
    {
      q: 'How is my tier calculated?',
      a: 'Every hour we look at your last 28 days: trading volume, your share of all Derive volume, and your staked DRV. Meet any one requirement to hold a tier. The top tier needs trading and staking.',
    },
    {
      q: 'What is a rebate?',
      a: "At higher tiers, maker fees go below zero, so you're paid for adding liquidity. Rebates are available to verified market makers.",
    },
    { q: 'What is volume share?', a: 'Your 28-day volume as a percentage of all trading volume on Derive.' },
    { q: 'What about RFQ?', a: 'RFQ trades have their own discounts at each tier. They are not covered here.' },
  ]
  return (
    <section className="mt-10">
      <SectionHead title="Good to know" />
      <div className="mx-4 rounded-xl border border-line bg-card">
        {items.map((it, i) => (
          <details key={it.q} className={`group px-4 ${i ? 'border-t border-line' : ''}`}>
            <summary className="flex cursor-pointer items-center justify-between py-3.5 text-[14px]">
              {it.q}
              <svg
                className="text-dim transition-transform duration-300 group-open:rotate-45"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </summary>
            <p className="pb-4 text-[13px] leading-[1.55] text-muted">{it.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── Tier sheet ───────────────────────── */

function requirementSentence(t: Tier) {
  if (t.level === 1) return 'Everyone starts here. No requirements.'
  if (t.requiresBoth)
    return `Trade ${usd(t.volume)} in 28 days (or reach ${t.share}% of exchange volume) and stake ${compact(t.stake)} DRV.`
  return `Trade ${usd(t.volume)} in 28 days, or reach ${t.share}% of exchange volume, or stake ${compact(t.stake)} DRV.`
}

function TierSheet({
  level,
  current,
  account,
  onClose,
}: {
  level: number | null
  current: Tier | null
  account: Account | null
  onClose: () => void
}) {
  const t = level ? tierByLevel(level) : undefined

  useEffect(() => {
    if (!t) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [t, onClose])

  return (
    <AnimatePresence>
      {t && (
        <motion.div className="absolute inset-0 z-40" initial={{ opacity: 1 }} exit={{ opacity: 1 }}>
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Tier ${t.level} fees`}
            className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line-strong bg-[#151515] px-5 pb-9 pt-2"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.4, ease: calm }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose()
            }}
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-white/20" />
            <div className="flex items-start justify-between">
              <div>
                <Eyebrow>
                  {current?.level === t.level
                    ? "You're here"
                    : current
                      ? current.level < t.level
                        ? `${t.level - current.level} above you`
                        : `${current.level - t.level} below you`
                      : 'Fee tier'}
                </Eyebrow>
                <p className="mt-1.5 text-[30px] font-medium leading-none tracking-[-0.03em]">Tier {t.level}</p>
              </div>
              <StrataMini level={t.level} className="mt-2" />
            </div>
            <p className="mt-3 text-[13px] leading-[1.55] text-muted">{requirementSentence(t)}</p>

            <div className="mt-5 overflow-hidden rounded-lg border border-line">
              <div className="grid grid-cols-[1fr_90px_90px] bg-white/[0.03] px-3.5 py-2 text-[10px] uppercase tracking-[0.08em] text-dim">
                <span>{current && current.level !== t.level ? 'Change vs you' : 'Product'}</span>
                <span className="text-right">Maker</span>
                <span className="text-right">Taker</span>
              </div>
              {PRODUCTS.map((p) => (
                <div key={p.id} className="grid grid-cols-[1fr_90px_90px] items-start border-t border-line px-3.5 py-3 text-[14px]">
                  <span>{p.label}</span>
                  <SheetRate value={t.rates[p.id].maker} cur={current?.rates[p.id].maker} />
                  <SheetRate value={t.rates[p.id].taker} cur={current?.rates[p.id].taker} />
                </div>
              ))}
            </div>
            {t.rates.options.maker < 0 && !account?.verifiedMM && (
              <p className="mt-3 text-[11px] text-dim">
                <span className="text-green">+ Rebates</span> are available to verified market makers.
              </p>
            )}
            <button onClick={onClose} className="mt-5 h-11 w-full rounded-md border border-line-strong text-[14px]">
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function SheetRate({ value, cur }: { value: number; cur?: number }) {
  const delta = cur === undefined ? 0 : value - cur
  return (
    <div className="text-right">
      <p className={`num ${value < 0 ? 'text-green' : ''}`}>
        {value < 0 && '+'}
        {pct(value)}
      </p>
      {cur !== undefined && delta !== 0 && (
        <p className={`num text-[10px] ${delta < 0 ? 'text-green-dim' : 'text-dim'}`}>
          {delta < 0 ? '−' : '+'}
          {pct(delta)}
        </p>
      )}
    </div>
  )
}
