import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { PRODUCTS, type Account } from './data'
import { fromVolume, STAKE, toVolume, useAmountInput, useEstimate, VOLUME } from './estimate'
import { compact, money, pct, usd } from './format'
import { TierDrawer } from './FeesScreen'
import { useFunds, type Flow, type Funds } from './funds'
import { JoinDrawer } from './JoinDrawer'
import { MoneyDrawer } from './MoneyDrawer'
import { ORDER_FEE, RIVALS, type Rival } from './rivals'
import { Card, Chevron, Segmented, TopBar } from './ui'

interface Props {
  account?: Account | null
  member?: boolean
  onJoined?: () => void
  /** Set when opened from another screen */
  onBack?: () => void
  /** Share the opener's balances and deposit drawer. Without it the playground keeps its own. */
  shared?: { funds: Funds; onDeposit: () => void }
}

/** Try your own amounts and see the cost. Version B on its own, and one tap deeper in Version C. */
export function Playground({ account: initial = null, member: joined, onJoined, onBack, shared }: Props) {
  const own = useFunds(initial, joined)
  const funds = shared?.funds ?? own
  const { account, member } = funds
  const [flow, setFlow] = useState<Flow | null>(null)
  const deposit = shared?.onDeposit ?? (() => setFlow('deposit'))
  const { product, volume, stake, tier, next, cost, rate, label, setVolume, setStake, pickProduct, applyNext } = useEstimate(account)
  const [joining, setJoining] = useState(false)
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => back.current?.focus({ preventScroll: true }), [])
  const [sheet, setSheet] = useState<number | null>(null)
  // Staking from the drawer updates the amount here too
  useEffect(() => setStake(account.stake), [account.stake, setStake])

  const rivals = RIVALS[product]

  return (
    <div className="screen relative h-full overflow-hidden">
      <div className="flex h-full flex-col" inert={joining || flow !== null || sheet !== null}>
        <TopBar connected={member} onConnect={() => setJoining(true)} />
        <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-6 pt-3">
          {onBack && (
            <button ref={back} onClick={onBack} className="-ml-1 -mt-3 flex h-11 items-center gap-1 pr-3 text-[14px] text-muted">
              <span className="rotate-180">
                <Chevron />
              </span>
              Fees
            </button>
          )}
          <h1 className="text-[24px] font-medium leading-8">{onBack ? 'Estimate your fees' : 'Fees'}</h1>
          <p className="mb-4 text-[16px] leading-6 text-muted">
            {member ? (funds.cash.USDC ? `You have ${money(funds.cash.USDC)} ready to trade.` : 'Try amounts to plan your fees.') : 'See what you would pay before you join.'}
          </p>

          <Segmented label="Product" items={PRODUCTS} value={product} onChange={pickProduct} />

          <Card>
            <div className="px-3 py-3" aria-live="polite">
              <p className="text-[12px] leading-4 text-muted">You would pay, over 28 days</p>
              <p className="mt-1 text-[32px] font-medium leading-10 tabular-nums">{money(cost)}</p>
              <p className="text-[14px] leading-5 text-muted">
                {pct(rate)} of {usd(volume, 2)}
              </p>
            </div>
            {rivals.length > 0 && <Compare rate={rate} volume={volume} rivals={rivals} />}
          </Card>

          <Card>
            <Amount
              label={`You trade in ${label}, over 28 days`}
              prefix="$"
              value={volume}
              onChange={setVolume}
              slider={{ min: 0, max: 1000, step: 1, value: fromVolume(volume), toValue: toVolume, text: usd(volume) }}
              ends={[usd(VOLUME.min), `${usd(VOLUME.max)}+`]}
            />
            <div className="border-t border-line">
              <Amount
                label="You stake"
                suffix="DRV"
                value={stake}
                onChange={setStake}
                slider={{ min: 0, max: STAKE.max, step: STAKE.step, value: Math.min(stake, STAKE.max), toValue: (v) => v, text: `${compact(stake)} DRV` }}
                ends={['0', `${compact(STAKE.max)}+`]}
              />
            </div>
          </Card>

          <Card>
            {next && volume > 0 && (
              <Row onClick={applyNext}>
                {next.requiresBoth ? `With ${compact(next.stake)} DRV and ${usd(next.volume)}` : `With ${compact(next.stake)} DRV staked`}
                <span className="ml-auto tabular-nums text-green">{pct(next.rates[product].taker)}</span>
              </Row>
            )}
            <Row divided={!!next && volume > 0} onClick={() => setSheet(tier.level)}>
              See all tiers
              <span className="ml-auto text-muted">Tier {tier.level}</span>
            </Row>
          </Card>

          <p className="text-[12px] leading-[18px] text-muted">
            Counts every trade as a taker order, one that fills right away. Derive also adds {money(ORDER_FEE[product])} per order
            {product === 'options' && ', and caps the rest at 12.5% of the premium'}.
            {rivals.length > 0 &&
              ` Starting taker rates: ${rivals.map((r) => `${r.name} ${pct(r.taker)}`).join(', ')}. Checked December 25, 2026.`}
          </p>
        </main>

        <div className="tabbar shrink-0 border-t border-line bg-card">
          <div className="p-3">
            {member ? (
              <button onClick={deposit} className="h-11 w-full rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80">
                Deposit
              </button>
            ) : (
              <button onClick={() => setJoining(true)} className="h-11 w-full rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80">
                Create account
              </button>
            )}
          </div>
        </div>
      </div>

      <TierDrawer level={sheet} current={tier} onChange={setSheet} onClose={() => setSheet(null)} />
      <JoinDrawer
        open={joining}
        onClose={() => setJoining(false)}
        onJoined={() => {
          setJoining(false)
          funds.join()
          onJoined?.()
        }}
        onDeposit={deposit}
        summary={
          <>
            Trading {usd(volume, 2)} in {label} costs about <span className="font-medium">{money(cost)}</span>
            {tier.level > 1 && ` once you reach Tier ${tier.level}`}.
          </>
        }
      />
      {!shared && <MoneyDrawer flow={flow} funds={funds} onFlow={setFlow} />}
    </div>
  )
}

function Row({ children, onClick, divided }: { children: ReactNode; onClick: () => void; divided?: boolean }) {
  return (
    <button onClick={onClick} className={`flex h-12 w-full items-center gap-2 px-3 text-left text-[14px] active:bg-secondary ${divided ? 'border-t border-line' : ''}`}>
      {children}
      <Chevron />
    </button>
  )
}

/** Rows never come and go with the amount, so the sliders below stay put. */
export function Compare({ rate, volume, rivals, large }: { rate: number; volume: number; rivals: Rival[]; large?: boolean }) {
  const highest = Math.max(rate, ...rivals.map((r) => r.taker))
  return (
    <dl className={large ? 'mx-[var(--ios-pad)] space-y-3 border-t border-line pb-5 pt-4' : 'space-y-2.5 border-t border-line px-3 py-3'}>
      {[{ name: 'Derive', taker: rate } as Rival, ...rivals].map((r, i) => {
        const over = r.upTo !== undefined && volume > r.upTo
        return (
          <div key={r.name} className={`flex items-center gap-3 ${large ? 'text-[15px] leading-5' : 'text-[12px] leading-4'}`}>
            <dt className={`shrink-0 ${large ? 'w-[84px]' : 'w-[68px]'}`}>{r.name}</dt>
            {over ? (
              <dd className="flex-1 text-right text-muted">Other rates above {usd(Math.ceil(r.upTo! / 1e6) * 1e6)}</dd>
            ) : (
              <>
                <span className={`flex-1 rounded-full bg-secondary ${large ? 'h-2' : 'h-1.5'}`} aria-hidden>
                  <span
                    className={`block h-full rounded-full transition-[width] duration-200 ${i ? 'bg-muted' : 'bg-orange'}`}
                    style={{ width: `${(r.taker / highest) * 100}%` }}
                  />
                </span>
                <dd className="min-w-14 text-right tabular-nums">{money((volume * r.taker) / 100)}</dd>
              </>
            )}
          </div>
        )
      })}
    </dl>
  )
}

function Amount(props: {
  label: string
  prefix?: string
  suffix?: string
  value: number
  onChange: (v: number) => void
  slider: { min: number; max: number; step: number; value: number; toValue: (v: number) => number; text: string }
  ends: [string, string]
}) {
  const { value, onChange, slider } = props
  const id = useId()
  const input = useAmountInput(value, onChange)
  const fill = ((slider.value - slider.min) / (slider.max - slider.min)) * 100
  return (
    <div className="px-3 pb-3 pt-2.5">
      <label htmlFor={id} className="block text-[12px] leading-4 text-muted">{props.label}</label>
      <div className="mt-2 flex h-11 items-center gap-1 rounded border border-line bg-bg px-3 text-[16px] focus-within:border-fg">
        {props.prefix && <span className="text-muted">{props.prefix}</span>}
        <input
          id={id}
          {...input}
          className="h-full min-w-0 flex-1 bg-transparent tabular-nums outline-none"
        />
        {props.suffix && <span className="text-[14px] text-muted">{props.suffix}</span>}
      </div>
      <input
        type="range"
        aria-label={props.label}
        aria-valuetext={slider.text}
        min={slider.min}
        max={slider.max}
        step={slider.step}
        value={slider.value}
        onChange={(e) => onChange(slider.toValue(+e.target.value))}
        style={{ ['--fill' as string]: `${fill}%` }}
      />
      <div className="-mt-1 flex justify-between text-[12px] leading-4 text-muted" aria-hidden>
        <span>{props.ends[0]}</span>
        <span>{props.ends[1]}</span>
      </div>
    </div>
  )
}
