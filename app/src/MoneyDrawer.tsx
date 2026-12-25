import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { TIERS } from './data'
import { useAmountInput } from './estimate'
import { compact, pct } from './format'
import type { Asset, Flow, Funds } from './funds'
import { tierFor } from './tiering'
import { Segmented } from './ui'

const primary = 'h-11 w-full rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80 disabled:bg-secondary disabled:text-muted'
const secondary = 'h-11 w-full rounded border border-line text-[14px] font-medium active:bg-secondary'
const units = (n: number, asset: Asset) => `${n.toLocaleString('en-US')} ${asset}`

const ASSETS: { id: Asset; label: string }[] = [
  { id: 'USDC', label: 'USDC' },
  { id: 'DRV', label: 'DRV' },
]

interface Props {
  flow: Flow | null
  funds: Funds
  onFlow: (f: Flow | null) => void
}

/** Simulated deposit and staking: amount, wallet confirmation, done. */
export function MoneyDrawer({ flow, funds, onFlow }: Props) {
  const dialog = useRef<HTMLDivElement>(null)
  const [asset, setAsset] = useState<Asset>('USDC')
  const open = flow !== null
  const close = () => onFlow(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    dialog.current?.focus({ preventScroll: true })
    return () => {
      setAsset('USDC')
      requestAnimationFrame(() => opener?.focus({ preventScroll: true }))
    }
  }, [open])

  return (
    <AnimatePresence>
      {flow && (
        <motion.div key="money" className="absolute inset-0 z-40">
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="money-title"
            tabIndex={-1}
            onKeyDown={(e) => e.key === 'Escape' && close()}
            className="drawer no-scrollbar absolute inset-x-0 bottom-0 max-h-full overflow-y-auto border-t border-line bg-card px-3 outline-none"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
          >
            <div className="flex h-14 items-center justify-between">
              <h2 id="money-title" className="text-[16px] font-medium">{flow === 'deposit' ? 'Deposit' : 'Stake DRV'}</h2>
              <button onClick={close} aria-label="Close" className="-mr-3 grid size-11 place-items-center text-muted">
                <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <Steps
              key={flow}
              flow={flow}
              funds={funds}
              asset={flow === 'stake' ? 'DRV' : asset}
              onAsset={setAsset}
              onStep={() => dialog.current?.focus({ preventScroll: true })}
              onClose={close}
              onStake={() => onFlow('stake')}
              onDepositDrv={() => {
                setAsset('DRV')
                onFlow('deposit')
              }}
            />
            <p className="pb-1 pt-3 text-center text-[12px] leading-4 text-muted">Prototype with example balances. No funds move.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface StepsProps {
  flow: Flow
  funds: Funds
  asset: Asset
  onAsset: (a: Asset) => void
  /** Each step replaces the last one's buttons, so focus goes back to the drawer */
  onStep: () => void
  onClose: () => void
  onStake: () => void
  onDepositDrv: () => void
}

function Steps({ flow, funds, asset, onAsset, onStep, onClose, onStake, onDepositDrv }: StepsProps) {
  const staking = flow === 'stake'
  const { account } = funds
  const have = staking ? funds.cash.DRV : funds.wallet[asset]
  const [amount, setAmount] = useState(0)
  const [step, setStep] = useState<'amount' | 'confirm' | 'done'>('amount')
  // Tier before staking, kept for the last step
  const [from, setFrom] = useState(() => tierFor(account))
  const to = tierFor({ ...account, stake: account.stake + (staking && step !== 'done' ? amount : 0) })
  const input = useAmountInput(amount, setAmount)
  const over = amount > have

  // Stands in for the wallet's own approval screen
  const finish = useRef(() => {})
  const stepped = useRef(onStep)
  useEffect(() => stepped.current(), [step])
  useEffect(() => {
    finish.current = () => {
      if (staking) funds.stake(amount)
      else funds.deposit(asset, amount)
      setStep('done')
    }
  })
  useEffect(() => {
    if (step !== 'confirm') return
    const timer = setTimeout(() => finish.current(), 1500)
    return () => clearTimeout(timer)
  }, [step])

  if (step === 'confirm')
    return (
      <Status icon={<span className="size-10 animate-spin rounded-full border-2 border-fill border-t-orange motion-reduce:animate-none" />} title="Confirm in your wallet">
        {staking ? 'Staking' : 'Depositing'} {units(amount, asset)}
      </Status>
    )

  if (step === 'done') {
    const up = to.level > from.level
    return (
      <>
        <Status
          icon={
            <svg width="40" height="40" viewBox="0 0 20 20" fill="none" aria-hidden>
              <circle cx="10" cy="10" r="10" className="fill-orange" />
              <path d="m6 10.5 2.7 2.7L14 7.5" className="stroke-bg" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
          title={!staking ? `${units(amount, asset)} deposited` : up ? `You are now Tier ${to.level}` : `${units(amount, asset)} staked`}
        >
          {!staking
            ? asset === 'DRV' ? 'DRV lowers your fees once it is staked.' : 'It is ready to trade with.'
            : up ? `Options taker fee: ${pct(from.rates.options.taker)} to ${pct(to.rates.options.taker)}` : `You have ${units(account.stake, 'DRV')} staked.`}
        </Status>
        <div className="space-y-2">
          {!staking && asset === 'DRV' && <button className={primary} onClick={onStake}>Stake DRV</button>}
          <button className={!staking && asset === 'DRV' ? secondary : primary} onClick={onClose}>Done</button>
        </div>
      </>
    )
  }

  if (staking && have === 0)
    return (
      <>
        <Status title="No DRV to stake yet">Deposit DRV first, then stake it here.</Status>
        <button className={primary} onClick={onDepositDrv}>Deposit DRV</button>
      </>
    )

  // Shortcuts: amounts that reach a new tier when staking, round amounts for USDC
  const shortcuts = staking
    ? [...new Set(TIERS.map((t) => t.stake))]
        .map((target) => ({ n: target - account.stake, level: tierFor({ ...account, stake: target }).level }))
        .filter((s) => s.n > 0 && s.level > from.level)
        .map((s) => ({ n: s.n, label: `Tier ${s.level}` }))
    : (asset === 'USDC' ? [100, 1_000, 5_000] : [200_000, 500_000]).map((n) => ({ n, label: asset === 'USDC' ? `$${n.toLocaleString('en-US')}` : compact(n) }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!amount || over) return
        setFrom(tierFor(account))
        setStep('confirm')
      }}
    >
      {!staking && (
        <Segmented
          label="Asset"
          items={ASSETS}
          value={asset}
          onChange={(a) => {
            onAsset(a)
            setAmount(0)
          }}
        />
      )}
      <label htmlFor="money-amount" className="flex justify-between text-[12px] leading-4 text-muted">
        Amount
        <span className="tabular-nums">
          {units(have, asset)} {staking ? 'available' : 'in your wallet'}
        </span>
      </label>
      <div className={`mt-2 flex h-14 items-center gap-2 rounded border bg-bg px-3 text-[24px] focus-within:border-fg ${over ? 'border-orange' : 'border-line'}`}>
        <input
          id="money-amount"
          {...input}
          onKeyDown={undefined}
          aria-invalid={over}
          aria-describedby="money-note"
          className="h-full min-w-0 flex-1 bg-transparent font-medium tabular-nums outline-none"
        />
        <span className="text-[14px] text-muted">{asset}</span>
      </div>
      <div className="mt-2 flex gap-2">
        {[...shortcuts, { n: have, label: 'Max' }].map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={s.n > have}
            aria-pressed={s.n === amount}
            onClick={() => setAmount(s.n)}
            className={`h-11 flex-1 rounded border text-[13px] font-medium tabular-nums active:bg-secondary disabled:opacity-40 ${s.n === amount && amount > 0 ? 'border-fg' : 'border-line'}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <dl className="my-3 divide-y divide-line rounded border border-line text-[14px]">
        {staking ? (
          <>
            <Line label="Your tier">
              <Change from={`${from.level}`} to={`${to.level}`} />
            </Line>
            <Line label="Options taker fee">
              <Change from={pct(from.rates.options.taker)} to={pct(to.rates.options.taker)} />
            </Line>
            <Line label="To unstake">28 days, or now less 20%</Line>
          </>
        ) : (
          <Line label="On Derive after">{units(funds.cash[asset] + (over ? 0 : amount), asset)}</Line>
        )}
      </dl>
      <button className={primary} disabled={!amount || over}>
        <span id="money-note">
          {over ? `Only ${units(have, asset)} available` : !amount ? 'Enter an amount' : `${staking ? 'Stake' : 'Deposit'} ${units(amount, asset)}`}
        </span>
      </button>
    </form>
  )
}

function Status({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center pb-4 text-center" role="status">
      {icon}
      <p className={`text-[20px] font-medium leading-7 ${icon ? 'mt-4' : ''}`}>{title}</p>
      <p className="mt-1 text-[14px] leading-5 text-muted">{children}</p>
    </div>
  )
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-11 items-center justify-between px-3">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  )
}

function Change({ from, to }: { from: string; to: string }) {
  if (from === to) return from
  return (
    <>
      <span className="text-muted">{from} to </span>
      <span className="text-green">{to}</span>
    </>
  )
}
