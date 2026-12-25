import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState, type RefObject } from 'react'
import { TIERS, type Account, type Tier } from './data'
import { FeeTable } from './FeesScreen'
import { compact, pct, usd, money } from './format'
import { useFunds, type Flow, type Funds } from './funds'
import { JoinDrawer } from './JoinDrawer'
import { DRV_PRICE, levelStatus, requirementNote, requirements } from './level'
import { MoneyDrawer } from './MoneyDrawer'
import { Playground } from './Playground'
import { TierTrack } from './TierTrack'
import { tierFor } from './tiering'
import { Card, Chevron, TopBar } from './ui'

const button = 'h-11 w-full rounded text-[14px] font-medium'
const primary = `${button} bg-primary text-on-primary active:opacity-80`
const secondary = `${button} border border-line active:bg-secondary`

const requirement = (t: Tier) => (t.level === 1 ? 'Nothing' : `${usd(t.volume)} ${t.requiresBoth ? 'and' : 'or'} ${compact(t.stake)} DRV`)

/** Version C: your balance, your level with its fees, then what the next one takes. The playground is one tap deeper. */
export function Simple({ account: initial }: { account: Account | null }) {
  const funds = useFunds(initial)
  const { account, member, cash } = funds
  const [flow, setFlow] = useState<Flow | null>(null)
  const [joining, setJoining] = useState(false)
  const [estimating, setEstimating] = useState(false)
  const estimate = useRef<HTMLButtonElement>(null)
  const current = tierFor(account)
  const [level, setLevel] = useState(current.level)
  const t = TIERS[level - 1]
  const next = level === current.level ? TIERS[level] : undefined
  const { stake, verifiedMM: verified } = account
  // Staking only leads once there is DRV to stake and a tier left to reach
  const stakeFirst = cash.DRV > 0 && current.level < TIERS.length
  // Staking can change your level, so follow it
  const [own, setOwn] = useState(current.level)
  if (own !== current.level) {
    setOwn(current.level)
    setLevel(current.level)
  }

  return (
    <div className="screen relative h-full overflow-hidden">
      <div className="flex h-full flex-col" inert={joining || estimating || flow !== null}>
        <TopBar connected={member} onConnect={() => setJoining(true)} />
        <main className="drawer no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pt-3">
          <h1 className="mb-3 text-[24px] font-medium leading-8">Fees</h1>

          <Card>
            <div className="px-3 pb-3 pt-5 text-center">
              {member ? (
                <>
                  <h2 className="text-[14px] leading-5 text-muted">Your staked DRV</h2>
                  <p className="mt-1 text-[36px] font-medium leading-[44px] tracking-[-0.02em] tabular-nums">
                    {money(stake * DRV_PRICE)}
                  </p>
                  <Checklist account={account} target={next ?? t} />
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setFlow('deposit')} className={stakeFirst ? secondary : primary}>
                      Deposit
                    </button>
                    <button onClick={() => setFlow('stake')} className={stakeFirst ? primary : secondary}>
                      {stake ? 'Stake more DRV' : 'Stake DRV'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-[20px] font-medium leading-7">Connect your wallet</h2>
                  <p className="mt-1 text-[14px] leading-5 text-muted">See your DRV balance and fee tier.</p>
                  <button onClick={() => setJoining(true)} className={`mt-4 ${primary}`}>
                    Connect wallet
                  </button>
                </>
              )}
            </div>
          </Card>

          {/* The slider stays above everything it changes, so nothing moves under the finger */}
          <Card>
            <div className="flex items-baseline justify-between px-3 pb-3 pt-3" aria-live="polite">
              <h2 className="text-[20px] font-medium leading-7">Tier {level}</h2>
              <p className={`text-[14px] leading-5 ${level === current.level ? 'text-orange' : 'text-muted'}`}>{levelStatus(level, current.level, member)}</p>
            </div>
            <div className="mx-3 mb-3">
              <TierTrack level={level} own={current.level} onChange={setLevel} />
            </div>
            <div className="border-t border-line">
              {/* Old rates are struck through only when looking above your own level */}
              <FeeTable tier={t} verifiedMM={verified} from={level > current.level ? current : t} />
            </div>
          </Card>

          <Card>
            {!member && (
              <div className="flex h-12 items-center justify-between border-b border-line px-3 text-[14px]">
                <span className="text-muted">{next ? `To reach Tier ${next.level}` : `To unlock Tier ${level}`}</span>
                <span className="tabular-nums">{requirement(next ?? t)}</span>
              </div>
            )}
            <button
              ref={estimate}
              onClick={() => setEstimating(true)}
              className="flex h-12 w-full items-center justify-between px-3 text-left text-[14px] active:bg-secondary"
            >
              Estimate and compare fees
              <Chevron />
            </button>
          </Card>
          <p className="text-[12px] leading-[18px] text-muted">
            Volume is over 28 days. DRV must be staked.
            {verified && ' Green rates are rebates.'}
            {stake > 0 && ` DRV at $${DRV_PRICE}, December 25, 2026.`}
          </p>
        </main>
      </div>

      <div inert={flow !== null}>
        <EstimateOverlay
          open={estimating}
          account={account}
          member={member}
          onJoined={funds.join}
          onClose={() => setEstimating(false)}
          opener={estimate}
          shared={{ funds, onDeposit: () => setFlow('deposit') }}
        />
      </div>

      <JoinDrawer
        open={joining}
        onClose={() => setJoining(false)}
        onJoined={() => {
          setJoining(false)
          funds.join()
          setLevel(1)
        }}
        onDeposit={() => setFlow('deposit')}
        summary={
          <>
            You start at Tier 1. Options cost <span className="font-medium">{pct(TIERS[0].rates.options.taker)}</span> as a taker.
          </>
        }
      />
      <MoneyDrawer flow={flow} funds={funds} onFlow={setFlow} />
    </div>
  )
}

/** The playground, slid over the screen that opened it. Also used by Version F. */
export function EstimateOverlay(props: {
  open: boolean
  account: Account | null
  member: boolean
  onJoined: () => void
  onClose: () => void
  opener: RefObject<HTMLButtonElement | null>
  shared?: { funds: Funds; onDeposit: () => void }
}) {
  return (
    <AnimatePresence>
      {props.open && (
        <motion.div
          key="estimate"
          className="absolute inset-0 z-30 bg-bg"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
        >
          <Playground
            account={props.account}
            member={props.member}
            onJoined={props.onJoined}
            shared={props.shared}
            onBack={() => {
              props.onClose()
              requestAnimationFrame(() => props.opener.current?.focus({ preventScroll: true }))
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** What you have against what a tier takes. Same height for every tier, since it sits above the slider. */
function Checklist({ account, target }: { account: Account; target: Tier }) {
  const open = target.level === 1
  return (
    <div className="-mx-3 mt-4 border-y border-line text-left text-[14px]">
      <p className="flex h-10 items-center justify-between px-3">
        <span className="font-medium">For Tier {target.level}</span>
        <span className="text-[12px] text-muted">{requirementNote(target)}</span>
      </p>
      <ul>
        {requirements(account, target).map((r) => (
          <li key={r.label} className="flex h-11 items-center gap-2.5 border-t border-line px-3">
            <Tick met={r.met} />
            {r.label}
            <span className="ml-auto tabular-nums text-muted">
              <span className="text-fg">{r.have}</span>
              {!open && ` of ${r.need}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Tick({ met, size = 20 }: { met: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className="shrink-0" role="img" aria-label={met ? 'Done' : 'Not yet'}>
      {met ? (
        <>
          <circle cx="10" cy="10" r="9" className="fill-orange" />
          <path d="m6 10.5 2.7 2.7L14 7.5" className="stroke-bg" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <circle cx="10" cy="10" r="8.25" className="stroke-muted" strokeWidth="1.5" />
      )}
    </svg>
  )
}
