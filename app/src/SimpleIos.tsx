import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { PRODUCTS, TIERS, type Account, type Tier } from './data'
import { fromVolume, STAKE, toVolume, useAmountInput, useEstimate, VOLUME } from './estimate'
import { compact, money, pct, usd } from './format'
import { useFunds } from './funds'
import { AccountMenu, ConnectSheet, FeeRows, TierSheet } from './Ios'
import { glass, Group, Row, SegmentedControl } from './ios-ui'
import { DRV_PRICE, levelStatus, NEW_ACCOUNT, requirementNote, requirements, targetFor } from './level'
import { Compare } from './Playground'
import { ORDER_FEE, RIVALS } from './rivals'
import { Tick } from './Simple'
import { TierTrack } from './TierTrack'
import { progressTo, tierFor } from './tiering'

export const push = { type: 'spring', duration: 0.42, bounce: 0 } as const
const pill = 'grid h-14 place-items-center whitespace-nowrap rounded-full text-[17px] font-medium transition-transform duration-150 active:scale-[0.97]'
export const primary = `ios-filled ${pill} flex-1 bg-primary text-on-primary`
export const secondary = `ios-tinted ${pill} bg-secondary px-7`

interface Props {
  account: Account | null
  pid: string
  onPid: (id: string) => void
  /** Version G: smaller type, tighter rows and squarer corners. Sizes live in index.css under .ios-dense. */
  dense?: boolean
}

/** Version E: one level from C, with iOS controls. Actions sit at the bottom, and controls are 44 to 64px tall. */
export function SimpleIos({ account, pid, onPid, dense }: Props) {
  const [member, setMember] = useState(!!account)
  const [connecting, setConnecting] = useState(false)
  const [estimating, setEstimating] = useState(false)
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const estimate = useRef<HTMLButtonElement>(null)
  const mine = account ?? NEW_ACCOUNT
  const { cash } = useFunds(account)
  const balance = money(cash.USDC + cash.DRV * DRV_PRICE)
  const current = tierFor(mine)
  const [level, setLevel] = useState(current.level)
  const shown = TIERS[level - 1]
  const target = targetFor(level, current.level)
  const atTop = current.level === TIERS.length

  return (
    <div className={`ios ios-lit ios-glow ${dense ? 'ios-dense' : ''} relative h-full overflow-hidden`}>
      <motion.div className="relative h-full" inert={connecting || estimating} initial={false} animate={{ x: estimating ? '-25%' : 0 }} transition={push}>
        <header className={`ios-nav ios-nav-fade absolute inset-x-0 top-0 z-20 ${scrolled ? 'is-on' : ''}`}>
          <div className="flex h-[52px] items-center justify-between pl-5 pr-4">
            <h1 className="text-[34px] font-semibold leading-[41px] tracking-[-0.02em]">Fees</h1>
            {member && (
              <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={dense ? `Account 0x3537...C07b, balance ${balance}` : 'Account 0x3537...C07b'} className={`h-11 rounded-full px-4 text-[15px] font-medium active:opacity-70 ${glass}`}>
                {dense && <span className="mr-2 tabular-nums">{balance}</span>}
                <span className={dense ? 'text-muted' : ''}>0x35...C07b</span>
              </button>
            )}
          </div>
        </header>

        <main className="ios-page no-scrollbar h-full overflow-y-auto px-4" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}>
          {dense ? (
            <Paths account={mine} target={target} member={member} />
          ) : member ? (
            <div className="ios-hero pb-7 pt-4 text-center">
              <h2 className="text-[15px] leading-5 text-muted">Your staked DRV</h2>
              <p className="mt-0.5 text-[44px] font-semibold leading-[52px] tracking-[-0.03em] tabular-nums">
                {money(mine.stake * DRV_PRICE)}
              </p>
            </div>
          ) : (
            <p className="px-1 pb-5 pt-1 text-[17px] leading-[22px] text-muted">Slide to see the fees at each tier.</p>
          )}

          {/* The slider stays above everything it changes, so nothing moves under the finger */}
          <Group>
            <div className="flex items-baseline justify-between px-[var(--ios-pad)] pb-4 pt-5" aria-live="polite">
              <h2 className="text-[24px] font-semibold leading-7 tracking-[-0.01em]">Tier {level}</h2>
              <p className={`text-[15px] leading-5 ${dense || level === current.level ? 'text-orange' : 'text-muted'}`}>{dense && level !== current.level ? `${member ? 'You are at' : 'You start at'} Tier ${current.level}` : levelStatus(level, current.level, member)}</p>
            </div>
            <div className="px-3 pb-2">
              <TierTrack large dense={dense} level={level} own={current.level} onChange={setLevel} />
            </div>
            {/* Old rates are struck through only when looking above your own level */}
            <FeeRows tier={shown} verifiedMM={mine.verifiedMM} from={level > current.level ? current : shown} />
          </Group>

          {!dense && (
            <Group title={`For Tier ${target.level}`} aside={requirementNote(target)}>
              {requirements(mine, target).map((r) => (
                <Row key={r.label}>
                  {member && <Tick met={r.met} size={24} />}
                  <span className="flex-1">{member ? r.label : r.label === 'Staked' ? 'Stake' : 'Trade, over 28 days'}</span>
                  <span className="tabular-nums text-muted">
                    {member && <span className="text-fg">{r.have}</span>}
                    {target.level > 1 && (member ? ` of ${r.need}` : r.need)}
                  </span>
                </Row>
              ))}
            </Group>
          )}

          <p className="-mt-3 text-pretty px-[var(--ios-pad)] text-[13px] leading-[18px] text-muted">
            Maker orders wait in the book. Taker orders fill right away.
            {mine.verifiedMM && ' Green rates are rebates.'}
            {(mine.stake > 0 || (dense && cash.DRV > 0)) && ` DRV at $${DRV_PRICE}, December 25, 2026.`}
          </p>
        </main>

        <BottomBar>
          <button ref={estimate} onClick={() => setEstimating(true)} className={secondary}>
            Estimate
          </button>
          {member ? (
            <a href={atTop || !account ? 'https://app.derive.xyz' : 'https://app.derive.xyz/stake'} target="_blank" rel="noreferrer" className={primary}>
              {!account ? 'Deposit on Derive' : atTop ? 'Trade on Derive' : account.stake ? 'Stake more DRV' : 'Stake DRV'}
            </a>
          ) : (
            <button onClick={() => setConnecting(true)} className={primary}>
              Connect wallet
            </button>
          )}
        </BottomBar>

        <AccountMenu
          open={menu}
          pid={pid}
          onClose={() => setMenu(false)}
          onPid={(id) => {
            // Joining from here keeps the guest id, so disconnecting has to reset it too
            setMember(id !== 'guest')
            onPid(id)
          }}
        />
      </motion.div>

      <AnimatePresence>
        {estimating && (
          <Estimate
            key="estimate"
            account={account}
            covered={connecting}
            action={member ? undefined : { label: 'Connect wallet', onClick: () => setConnecting(true) }}
            onBack={() => {
              setEstimating(false)
              requestAnimationFrame(() => estimate.current?.focus({ preventScroll: true }))
            }}
          />
        )}
      </AnimatePresence>

      <ConnectSheet
        open={connecting}
        intro="See your DRV balance and fee tier."
        note="Prototype: nothing you enter is sent. You start with an empty account."
        onClose={() => setConnecting(false)}
        onConnected={() => {
          setConnecting(false)
          setMember(true)
          setLevel(1)
        }}
      />
    </div>
  )
}

/** The two ways to the chosen tier, side by side. Same height for every tier, since it sits above the slider. */
function Paths({ account, target, member }: { account: Account; target: Tier; member: boolean }) {
  const [staked, traded] = requirements(account, target)
  const progress = progressTo(target, account)
  const open = target.level === 1
  const paths = [
    { ...staked, label: open ? 'Staked' : `Stake for Tier ${target.level}`, share: progress.own },
    { ...traded, label: open ? 'Traded' : target.requiresBoth ? 'and trade' : 'or trade', share: progress.trade },
  ]
  return (
    <dl className="grid grid-cols-2 gap-4 px-1 pb-3.5 pt-1">
      {paths.map((p) => (
        <div key={p.label}>
          <dt className="text-[13px] text-muted">{p.label}</dt>
          <dd className="mt-0.5 whitespace-nowrap text-base font-semibold tabular-nums">
            {member && p.have}
            {!open && (member ? <span className="font-normal text-muted"> / {p.need}</span> : p.need)}
          </dd>
          {member && (
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div className="h-full rounded-full bg-orange transition-[width] duration-300" style={{ width: `${p.share * 100}%` }} />
            </div>
          )}
        </div>
      ))}
    </dl>
  )
}

/** Actions within reach of the thumb. Content fades out behind them. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="ios-actions pointer-events-none absolute inset-x-0 bottom-0 z-10 flex gap-2.5 bg-linear-to-t from-bg from-75% to-transparent px-4 pt-8 *:pointer-events-auto">
      {children}
    </div>
  )
}

/* ─────────── Estimate, pushed from the right ─────────── */

export function Estimate({ account, covered, action, onBack }: { account: Account | null; covered: boolean; action?: { label: string; onClick: () => void }; onBack: () => void }) {
  const e = useEstimate(account)
  const [sheet, setSheet] = useState<number | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const back = useRef<HTMLButtonElement>(null)
  const drag = useDragControls()
  const rivals = RIVALS[e.product]
  useEffect(() => back.current?.focus({ preventScroll: true }), [])
  // Staking from here (Version H) updates the amount too
  const { setStake } = e
  const staked = account?.stake ?? 0
  useEffect(() => setStake(staked), [staked, setStake])

  return (
    <motion.div
      className="ios-glow absolute inset-0 z-20 shadow-[-20px_0_40px_rgb(0_0_0/0.4)]"
      inert={covered}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={push}
      drag="x"
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 1 }}
      onDragEnd={(_, i) => (i.offset.x > 120 || i.velocity.x > 500) && onBack()}
    >
      <div className="h-full" inert={sheet !== null}>
        <header className={`ios-nav ios-nav-fade absolute inset-x-0 top-0 z-20 ${scrolled ? 'is-on' : ''}`}>
          <div className="relative flex h-[52px] items-center px-4">
            <h1 className="absolute inset-x-0 text-center text-[17px] font-semibold">Estimate</h1>
            <button ref={back} onClick={onBack} aria-label="Back to fees" className={`relative grid size-11 place-items-center rounded-full active:opacity-70 ${glass}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5" aria-hidden>
                <path d="m15 5-7 7 7 7" />
              </svg>
            </button>
          </div>
        </header>
        {/* Swipe from the left edge to go back */}
        <div className="absolute bottom-0 left-0 top-28 z-20 w-4 touch-none" onPointerDown={(ev) => drag.start(ev)} aria-hidden />

        <main className="ios-page no-scrollbar h-full overflow-y-auto px-4" onScroll={(ev) => setScrolled(ev.currentTarget.scrollTop > 4)}>
          <div className="pb-5 pt-2">
            <SegmentedControl large label="Product" items={PRODUCTS} value={e.product} onChange={e.pickProduct} />
          </div>

          <Group>
            <div className="px-[var(--ios-pad)] pb-5 pt-5" aria-live="polite">
              <p className="text-[15px] leading-5 text-muted">You would pay, over 28 days</p>
              <p className="mt-0.5 text-[44px] font-semibold leading-[52px] tracking-[-0.03em] tabular-nums">{money(e.cost)}</p>
              <p className="text-[15px] leading-5 text-muted">
                {pct(e.rate)} of {usd(e.volume, 2)}
              </p>
            </div>
            {rivals.length > 0 && <Compare large rate={e.rate} volume={e.volume} rivals={rivals} />}
          </Group>

          <Group>
            <Amount
              label={`You trade in ${e.label}, over 28 days`}
              prefix="$"
              value={e.volume}
              onChange={e.setVolume}
              slider={{ max: 1000, step: 1, value: fromVolume(e.volume), toValue: toVolume, text: usd(e.volume) }}
              ends={[usd(VOLUME.min), `${usd(VOLUME.max)}+`]}
            />
            <Amount
              label="You stake"
              suffix="DRV"
              value={e.stake}
              onChange={e.setStake}
              slider={{ max: STAKE.max, step: STAKE.step, value: Math.min(e.stake, STAKE.max), toValue: (v) => v, text: `${compact(e.stake)} DRV` }}
              ends={['0', `${compact(STAKE.max)}+`]}
            />
          </Group>

          <Group>
            {e.next && e.volume > 0 && (
              <Row onClick={e.applyNext}>
                <span className="flex-1">
                  {e.next.requiresBoth ? `With ${compact(e.next.stake)} DRV and ${usd(e.next.volume)}` : `With ${compact(e.next.stake)} DRV staked`}
                </span>
                <span className="tabular-nums text-green">{pct(e.next.rates[e.product].taker)}</span>
              </Row>
            )}
            <Row onClick={() => setSheet(e.tier.level)}>
              <span className="flex-1">See all tiers</span>
              <span className="text-muted">Tier {e.tier.level}</span>
            </Row>
          </Group>

          <p className="-mt-3 text-pretty px-[var(--ios-pad)] text-[13px] leading-[18px] text-muted">
            Counts every trade as a taker order, one that fills right away. Derive also adds {ORDER_FEE[e.product]} per order
            {e.product === 'options' && ', and caps the rest at 12.5% of the premium'}.
            {rivals.length > 0 && ` Starting taker rates: ${rivals.map((r) => `${r.name} ${pct(r.taker)}`).join(', ')}. Checked December 25, 2026.`}
          </p>
        </main>
        {action && (
          <BottomBar>
            <button onClick={action.onClick} className={primary}>
              {action.label}
            </button>
          </BottomBar>
        )}
      </div>
      <TierSheet level={sheet} current={account ? tierFor(account) : null} onChange={setSheet} onClose={() => setSheet(null)} />
    </motion.div>
  )
}

function Amount(props: {
  label: string
  prefix?: string
  suffix?: string
  value: number
  onChange: (v: number) => void
  slider: { max: number; step: number; value: number; toValue: (v: number) => number; text: string }
  ends: [string, string]
}) {
  const { slider } = props
  const id = useId()
  const input = useAmountInput(props.value, props.onChange)
  return (
    <div className="ios-row relative px-[var(--ios-pad)] pb-5 pt-5">
      <label htmlFor={id} className="block text-[15px] leading-5 text-muted">{props.label}</label>
      {/* The whole field is a label, so a tap anywhere starts editing */}
      <label className="ios-well mt-2.5 flex h-14 items-center gap-1 rounded-[18px] bg-white/[0.06] px-4 text-[22px] font-medium focus-within:ring-2 focus-within:ring-orange">
        {props.prefix && <span className="text-muted">{props.prefix}</span>}
        <input id={id} aria-label={props.label} {...input} className="h-full min-w-0 flex-1 bg-transparent tabular-nums outline-none" />
        {props.suffix && <span className="text-[17px] font-normal text-muted">{props.suffix}</span>}
      </label>
      <div className="ios-fat ios-well mt-3" style={{ ['--p' as string]: slider.value / slider.max }}>
        <span aria-hidden />
        <input
          type="range"
          aria-label={props.label}
          aria-valuetext={slider.text}
          min={0}
          max={slider.max}
          step={slider.step}
          value={slider.value}
          onChange={(ev) => props.onChange(slider.toValue(+ev.target.value))}
        />
      </div>
      <div className="mt-2 flex justify-between px-1 text-[13px] leading-4 text-muted" aria-hidden>
        <span>{props.ends[0]}</span>
        <span>{props.ends[1]}</span>
      </div>
    </div>
  )
}
