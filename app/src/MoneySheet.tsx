import { motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAmountInput } from './estimate'
import { compact, money, pct } from './format'
import { stakeTargets, type Asset, type Funds } from './funds'
import { filled, Group, Row, SegmentedControl, tinted } from './ios-ui'
import { DRV_PRICE } from './level'
import { Tick } from './Simple'
import { tierFor } from './tiering'

/* Version H's simulated deposit and staking, shown inside an iOS sheet. No funds move. */

const units = (n: number, asset: Asset) => `${n.toLocaleString('en-US')} ${asset}`
const PROTOTYPE = 'Prototype with example balances. No funds move.'

/** Runs `finish` after a pause that stands in for the wallet's own approval screen. Closing the sheet cancels it. */
function useWalletPause(step: string, waiting: boolean, finish: () => void) {
  const latest = useRef(finish)
  useEffect(() => {
    latest.current = finish
  })
  useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => latest.current(), 1400)
    return () => clearTimeout(id)
  }, [step, waiting])
}

/** Each step replaces the last one's buttons, so focus moves to the new step and Escape keeps working. */
function Step({ name, children }: { name: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [name])
  return (
    <div ref={ref} tabIndex={-1} className="ios-raised outline-none">
      {children}
      <p className="pt-3 text-center text-[13px] text-muted">{PROTOTYPE}</p>
    </div>
  )
}

/** Pick a tier or an amount, confirm, done. DRV still in the wallet is moved over as part of the same flow. */
export function StakeSteps({ funds, onClose }: { funds: Funds; onClose: () => void }) {
  const { account, cash, wallet } = funds
  const have = cash.DRV + wallet.DRV
  const targets = stakeTargets(account)
  const [amount, setAmount] = useState(() => targets.find((t) => t.add <= have)?.add ?? 0)
  const [step, setStep] = useState<'amount' | 'move' | 'stake' | 'done'>('amount')
  // Fixed when you confirm, since balances change along the way
  const [start, setStart] = useState({ tier: tierFor(account), move: 0 })
  const input = useAmountInput(amount, setAmount)

  const over = amount > have
  const move = Math.max(0, amount - cash.DRV)
  const now = step === 'amount' ? tierFor(account) : start.tier
  const then = step === 'done' ? tierFor(account) : tierFor({ ...account, stake: account.stake + amount })

  useWalletPause(step, step === 'move' || step === 'stake', () => {
    if (step === 'move') {
      funds.deposit('DRV', start.move)
      setStep('stake')
    } else {
      funds.stake(amount)
      setStep('done')
    }
  })

  if (step === 'move' || step === 'stake')
    return (
      <Step name={step}>
        <Status icon={<Spinner />} title="Confirm in your wallet">
          {step === 'move' ? `Moving ${units(start.move, 'DRV')} to Derive` : `Staking ${units(amount, 'DRV')}`}
          {start.move > 0 && <span className="mt-3 block">Step {step === 'move' ? 1 : 2} of 2</span>}
        </Status>
      </Step>
    )

  if (step === 'done') {
    const up = then.level > now.level
    return (
      <Step name={step}>
        <Status icon={<Done />} title={up ? `You are now Tier ${then.level}` : `${units(amount, 'DRV')} staked`}>
          You have {units(account.stake, 'DRV')} staked.
        </Status>
        {up && (
          <Group>
            <Change label="Options taker" from={now.rates.options.taker} to={then.rates.options.taker} />
            <Change label="Perps taker" from={now.rates.perps.taker} to={then.rates.perps.taker} />
            <Change label="Spot taker" from={now.rates.spot.taker} to={then.rates.spot.taker} />
          </Group>
        )}
        <button className={filled} onClick={onClose}>
          Done
        </button>
      </Step>
    )
  }

  return (
    <Step name={step}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!amount || over) return
          setStart({ tier: now, move })
          setStep(move ? 'move' : 'stake')
        }}
      >
        {targets.length > 0 && (
          <Group title="Stake to reach">
            {targets.map((t) => {
              const short = t.add > have
              return (
                <button
                  key={t.tier.level}
                  type="button"
                  disabled={short}
                  aria-pressed={amount === t.add}
                  onClick={() => setAmount(t.add)}
                  className="ios-row relative flex h-[52px] w-full items-center gap-3 px-[var(--ios-pad)] text-left text-[17px] active:bg-white/5 disabled:opacity-45"
                >
                  <span aria-hidden className="flex">
                    <Tick met={amount === t.add} />
                  </span>
                  <span className="flex-1">Tier {t.tier.level}</span>
                  <span className="tabular-nums text-muted">{short ? `${compact(t.add - have, 2)} DRV short` : `${compact(t.add, 2)} DRV`}</span>
                </button>
              )
            })}
          </Group>
        )}

        <AmountField id="stake-amount" asset="DRV" label={targets.length ? 'Or your own amount' : 'Amount'} have={have} input={input} over={over} onMax={() => setAmount(have)} />

        <Group>
          <Row>
            <span className="flex-1">Your tier</span>
            {then.level > now.level ? (
              <span className="text-muted">
                {now.level} to <span className="text-green">{then.level}</span>
              </span>
            ) : (
              <span className="text-muted">Stays at {now.level}</span>
            )}
          </Row>
          <Change label="Options taker" from={now.rates.options.taker} to={then.rates.options.taker} />
          <Row>
            <span className="flex-1">To unstake</span>
            <span className="text-muted">28 days, or now less 20%</span>
          </Row>
        </Group>

        <button className={filled} disabled={!amount || over}>
          {over ? `Only ${units(have, 'DRV')} available` : amount ? `Stake ${units(amount, 'DRV')}` : 'Enter an amount'}
        </button>
        <p className="min-h-4 pt-3 text-center text-[13px] text-muted" aria-live="polite">
          {!over && amount > 0 && (move ? `About ${money(amount * DRV_PRICE)}. ${compact(move, 2)} DRV comes from your wallet first.` : `About ${money(amount * DRV_PRICE)}.`)}
        </p>
      </form>
    </Step>
  )
}

const ASSETS = [
  { id: 'USDC', label: 'USDC' },
  { id: 'DRV', label: 'DRV' },
] as const

export function DepositSteps({ funds, onStake, onClose }: { funds: Funds; onStake: () => void; onClose: () => void }) {
  const [asset, setAsset] = useState<Asset>('USDC')
  const [amount, setAmount] = useState(0)
  const [step, setStep] = useState<'amount' | 'confirm' | 'done'>('amount')
  const input = useAmountInput(amount, setAmount)
  const have = funds.wallet[asset]
  const over = amount > have

  useWalletPause(step, step === 'confirm', () => {
    funds.deposit(asset, amount)
    setStep('done')
  })

  if (step === 'confirm')
    return (
      <Step name={step}>
        <Status icon={<Spinner />} title="Confirm in your wallet">
          Depositing {units(amount, asset)}
        </Status>
      </Step>
    )

  if (step === 'done')
    return (
      <Step name={step}>
        <Status icon={<Done />} title={`${units(amount, asset)} deposited`}>
          {asset === 'DRV' ? 'DRV lowers your fees once it is staked.' : 'It is ready to trade with.'}
        </Status>
        <div className="space-y-2.5">
          {asset === 'DRV' && (
            <button className={filled} onClick={onStake}>
              Stake DRV
            </button>
          )}
          <button className={asset === 'DRV' ? tinted : filled} onClick={onClose}>
            Done
          </button>
        </div>
      </Step>
    )

  const quick = asset === 'USDC' ? [100, 1_000, 5_000] : [50_000, 200_000, 500_000]
  return (
    <Step name={step}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (amount && !over) setStep('confirm')
        }}
      >
        <div className="pb-5">
          <SegmentedControl
            large
            label="Asset"
            items={ASSETS}
            value={asset}
            onChange={(a) => {
              setAsset(a)
              setAmount(0)
            }}
          />
        </div>
        <AmountField id="deposit-amount" asset={asset} label="Amount" have={have} input={input} over={over} onMax={() => setAmount(have)} />
        <div className="flex gap-2 pb-5">
          {quick.map((n) => (
            <button key={n} type="button" disabled={n > have} aria-pressed={n === amount} onClick={() => setAmount(n)} className={`${tinted} tabular-nums ${n === amount ? 'ring-1 ring-orange' : ''}`}>
              {asset === 'USDC' ? `$${n.toLocaleString('en-US')}` : compact(n)}
            </button>
          ))}
        </div>
        <button className={filled} disabled={!amount || over}>
          {over ? `Only ${units(have, asset)} available` : amount ? `Deposit ${units(amount, asset)}` : 'Enter an amount'}
        </button>
      </form>
    </Step>
  )
}

function AmountField(props: { id: string; asset: Asset; label: string; have: number; over: boolean; input: ReturnType<typeof useAmountInput>; onMax: () => void }) {
  return (
    <div className="pb-4">
      <label htmlFor={props.id} className="flex justify-between px-[var(--ios-pad)] text-[15px] text-muted">
        {props.label}
        <span className="tabular-nums">{units(props.have, props.asset)} available</span>
      </label>
      <div className={`ios-well mt-2 flex h-14 items-center gap-2 rounded-[18px] bg-white/[0.06] pl-4 text-[22px] font-medium focus-within:ring-2 ${props.over ? 'ring-2 ring-orange' : 'focus-within:ring-orange'}`}>
        {/* Enter should submit the form here, not just leave the field */}
        <input id={props.id} {...props.input} onKeyDown={undefined} aria-invalid={props.over} className="h-full min-w-0 flex-1 bg-transparent tabular-nums outline-none" />
        <span className="text-[17px] font-normal text-muted">{props.asset}</span>
        <button type="button" onClick={props.onMax} className="h-full px-4 text-[17px] text-orange active:opacity-60">
          Max
        </button>
      </div>
    </div>
  )
}

function Change({ label, from, to }: { label: string; from: number; to: number }) {
  return (
    <Row>
      <span className="flex-1">{label}</span>
      <span className="tabular-nums text-muted">
        {from === to ? (
          pct(from)
        ) : (
          <>
            {pct(from)} to <span className="text-green">{pct(to)}</span>
          </>
        )}
      </span>
    </Row>
  )
}

function Status({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center pb-7 pt-8 text-center" role="status">
      {icon}
      <p className="mt-4 text-xl font-semibold">{title}</p>
      <p className="mt-1 text-[15px] text-muted">{children}</p>
    </div>
  )
}

const Spinner = () => <span className="size-12 animate-spin border-[3px] border-white/15 border-t-orange motion-reduce:animate-none" style={{ borderRadius: '50%' }} />

const Done = () => (
  <motion.svg width="56" height="56" viewBox="0 0 20 20" fill="none" aria-hidden initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', duration: 0.5, bounce: 0.4 }}>
    <circle cx="10" cy="10" r="10" className="fill-orange" />
    <motion.path
      d="m6 10.5 2.7 2.7L14 7.5"
      className="stroke-bg"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ delay: 0.2, duration: 0.3 }}
    />
  </motion.svg>
)
