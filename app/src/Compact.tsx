import { useRef, useState, type ReactNode } from 'react'
import { PRODUCTS, TIERS, type Account, type Product, type Tier } from './data'
import { Rate } from './FeesScreen'
import { compact, money, pct, usd } from './format'
import { JoinDrawer } from './JoinDrawer'
import { DRV_PRICE, NEW_ACCOUNT } from './level'
import { EstimateOverlay } from './Simple'
import { effectiveRate, feesPaid, meetsTrade, progressTo, tierFor } from './tiering'
import { TopBar } from './ui'

/** Invented unstaked DRV, by example account. The real app would read it from the wallet. */
const UNSTAKED: Record<string, number> = { owner: 12_500, trader: 35_000, whale: 40_000 }

const button = 'relative grid h-10 flex-1 place-items-center rounded text-[13px] font-medium before:absolute before:inset-x-0 before:-inset-y-0.5 active:opacity-80'
const columns = 'grid grid-cols-[52px_1.7fr_1fr_1fr] items-center gap-2 px-3 tabular-nums'

const needs = (t: Tier) => (t.level === 1 ? 'Everyone' : `${usd(t.volume)} ${t.requiresBoth ? 'and' : 'or'} ${compact(t.stake)} DRV`)

/** Version F: where you are and why, what the next tier takes, then every tier's rates. One dense screen. */
export function Compact({ account, pid }: { account: Account | null; pid: string }) {
  const [member, setMember] = useState(!!account)
  const [joining, setJoining] = useState(false)
  const [estimating, setEstimating] = useState(false)
  const estimate = useRef<HTMLButtonElement>(null)
  const mine = account ?? NEW_ACCOUNT
  const current = tierFor(mine)
  const next = TIERS[current.level] as Tier | undefined
  const [product, setProduct] = useState<Product>('options')
  const nextPanel = next ? <Next account={mine} member={!!account} current={current} next={next} unstaked={UNSTAKED[pid] ?? 0} /> : <Top tier={current} />

  return (
    <div className="screen relative h-full overflow-hidden">
      <div className="flex h-full flex-col" inert={joining || estimating}>
        <TopBar connected={member} onConnect={() => setJoining(true)} />
        <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-3 text-[12px] leading-4">
          <div className="flex h-11 items-center justify-between px-1">
            <h1 className="text-[18px] font-medium leading-6">Fees</h1>
            <p className="text-muted">
              {account ? 'Your tier' : 'You start at'} <span className="ml-1 rounded bg-orange/15 px-1.5 py-1 font-medium text-orange">Tier {current.level}</span>
            </p>
          </div>

          {account && <Status account={account} tier={current} />}
          {account && nextPanel}

          <Panel>
            <div className="flex h-10 items-center justify-between border-b border-line pl-3 pr-1.5">
              <h2 className="font-medium">Rates by tier</h2>
              <div className="flex gap-1" role="group" aria-label="Product">
                {PRODUCTS.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={p.id === product}
                    onClick={() => setProduct(p.id)}
                    className={`relative h-7 rounded px-2.5 font-medium before:absolute before:inset-x-0 before:-inset-y-2 ${p.id === product ? 'bg-secondary text-fg' : 'text-muted'}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className={`${columns} h-8 text-muted`} aria-hidden>
              <span>Tier</span>
              <span>Needs</span>
              <span className="text-right">Maker</span>
              <span className="text-right">Taker</span>
            </div>
            <ul>
              {TIERS.map((t) => (
                <TierRow key={t.level} tier={t} product={product} verifiedMM={mine.verifiedMM} tag={t.level === current.level ? (account ? 'You' : 'Start') : t === next ? 'Next' : undefined} />
              ))}
            </ul>
          </Panel>

          {!account && nextPanel}

          <p className="px-1 text-[11px] leading-4 text-muted">
            Volume counts your last 28 days of trading. Rates are a share of each trade's size.
            {mine.verifiedMM && ' Green maker rates are rebates, paid to you.'}
            {account && ` Example account, DRV at $${DRV_PRICE}.`}
          </p>
        </main>

        <div className="tabbar shrink-0 border-t border-line bg-card">
          <div className="flex gap-2 p-2">
            <button ref={estimate} onClick={() => setEstimating(true)} className={`${button} bg-secondary`}>
              Estimate fees
            </button>
            {member ? (
              <a href={!next || !account ? 'https://app.derive.xyz' : 'https://app.derive.xyz/stake'} target="_blank" rel="noreferrer" className={`${button} bg-primary text-on-primary`}>
                {!account ? 'Deposit' : !next ? 'Trade' : account.stake ? 'Stake more DRV' : 'Stake DRV'}
              </a>
            ) : (
              <button onClick={() => setJoining(true)} className={`${button} bg-primary text-on-primary`}>
                Connect wallet
              </button>
            )}
          </div>
        </div>
      </div>

      <EstimateOverlay open={estimating} account={account} member={member} onJoined={() => setMember(true)} onClose={() => setEstimating(false)} opener={estimate} />
      <JoinDrawer
        open={joining}
        onClose={() => setJoining(false)}
        onJoined={() => {
          setJoining(false)
          setMember(true)
        }}
        summary={
          <>
            You start at Tier 1. Options cost <span className="font-medium">{pct(TIERS[0].rates.options.taker)}</span> as a taker.
          </>
        }
      />
    </div>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return <section className="mb-2 overflow-hidden rounded border border-line bg-card">{children}</section>
}

function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex h-9 items-center justify-between border-b border-line px-3">
      <h2 className="font-medium">{children}</h2>
      {aside && <span className="tabular-nums text-muted">{aside}</span>}
    </div>
  )
}

/** Why you're on your tier, named by the requirement that put you there. */
function reason(a: Account, t: Tier) {
  if (t.level === 1) return 'Everyone starts at Tier 1.'
  const staked = a.stake >= t.stake
  const traded = meetsTrade(t, a)
  const stakeText = `stake ${compact(a.stake, 2)} DRV`
  const tradeText = a.volume >= t.volume ? `have traded ${usd(a.volume, 2)} in 28 days` : `have made ${a.share}% of exchange volume`
  const needText = `Tier ${t.level} needs ${needs(t)}.`
  if (staked && traded) return `You ${stakeText} and ${tradeText}. ${needText}`
  return `You ${staked ? stakeText : tradeText}. ${needText}`
}

function Status({ account, tier }: { account: Account; tier: Tier }) {
  return (
    <Panel>
      <dl className="grid grid-cols-3 divide-x divide-line">
        <Stat label="Traded, 28 days">{usd(account.volume, 2)}</Stat>
        <Stat label="Fees, 28 days">{money(feesPaid(account, tier))}</Stat>
        <Stat label="Staked">{account.stake ? `${compact(account.stake, 2)} DRV` : 'None'}</Stat>
      </dl>
      <p className="border-t border-line px-3 py-2.5 text-muted">
        <span className="text-fg">Why Tier {tier.level}: </span>
        {reason(account, tier)}
      </p>
    </Panel>
  )
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-3 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 text-[14px] leading-5 tabular-nums">{children}</dd>
    </div>
  )
}

/** The next tier, as a sentence first and progress second. */
function Next({ account, member, current, next, unstaked }: { account: Account; member: boolean; current: Tier; next: Tier; unstaked: number }) {
  const progress = progressTo(next, account)
  const stakeLeft = Math.max(0, next.stake - account.stake)
  const tradeLeft = Math.max(0, next.volume - account.volume)
  const stakeMet = stakeLeft === 0
  const tradeMet = meetsTrade(next, account)
  const join = next.requiresBoth ? 'and' : 'or'

  const steps = [
    !stakeMet && `stake ${compact(stakeLeft)}${account.stake ? ' more' : ''} DRV`,
    !tradeMet && `trade ${usd(tradeLeft)}${account.volume ? ' more' : ''} within 28 days`,
  ].filter(Boolean) as string[]
  const sentence = steps.join(` ${join} `)

  const now = feesPaid(account, current)
  const then = feesPaid(account, next)

  return (
    <Panel>
      <PanelTitle aside={`Options taker ${pct(next.rates.options.taker)}`}>Next: Tier {next.level}</PanelTitle>
      <p className="px-3 py-2.5">
        To reach it, {sentence}.
        {!stakeMet && unstaked > 0 && <span className="text-muted"> You hold {unstaked.toLocaleString('en-US')} DRV you could stake.</span>}
      </p>
      {member && (
        <dl className="border-t border-line">
          <Progress label="Staked" share={progress.own} met={stakeMet} have={compact(account.stake, 2)} need={`${compact(next.stake)} DRV`} />
          <Progress label={`${join === 'or' ? 'Or' : 'And'} traded`} share={progress.trade} met={tradeMet} have={usd(account.volume, 2)} need={usd(next.volume)} />
          {account.volume > 0 && (
            <div className="flex h-8 items-center justify-between border-t border-line px-3">
              <dt className="text-muted">Your last 28 days at Tier {next.level}</dt>
              <dd className="tabular-nums">
                <s className="mr-2 text-muted">{money(now)}</s>
                <span className="text-green">{money(then)}</span>
              </dd>
            </div>
          )}
        </dl>
      )}
    </Panel>
  )
}

function Progress({ label, share, met, have, need }: { label: string; share: number; met: boolean; have: string; need: string }) {
  return (
    <div className="flex h-8 items-center gap-3 border-t border-line px-3 first:border-t-0">
      <dt className="w-[76px] shrink-0 text-muted">{label}</dt>
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <span className={`block h-full rounded-full ${met ? 'bg-green' : 'bg-orange'}`} style={{ width: `${Math.max(share, 0.01) * 100}%` }} />
      </span>
      <dd className="min-w-[104px] text-right tabular-nums">
        {have}
        <span className="text-muted"> / {need}</span>
      </dd>
    </div>
  )
}

function Top({ tier }: { tier: Tier }) {
  return (
    <Panel>
      <PanelTitle>You have the lowest fees</PanelTitle>
      <p className="px-3 py-2.5 text-muted">
        Tier {tier.level} is the top tier. To stay here, keep {compact(tier.stake)} DRV staked and trade {usd(tier.volume)} every 28 days.
      </p>
    </Panel>
  )
}

function TierRow({ tier: t, product, verifiedMM, tag }: { tier: Tier; product: Product; verifiedMM: boolean; tag?: 'You' | 'Start' | 'Next' }) {
  const maker = effectiveRate(t.rates[product].maker, verifiedMM)
  const own = tag === 'You' || tag === 'Start'
  return (
    <li className={`${columns} relative h-9 border-t border-line ${own ? 'bg-orange/[0.06]' : ''}`}>
      {own && <span className="absolute inset-y-0 left-0 w-0.5 bg-orange" aria-hidden />}
      <span className="flex items-center gap-1.5">
        <span className={`font-medium ${own ? 'text-orange' : ''}`}>{t.level}</span>
        {tag && <span className={`text-[10px] font-medium ${own ? 'text-orange' : 'text-muted'}`}>{tag}</span>}
      </span>
      <span className={t.requiresBoth ? '' : 'text-muted'}>{needs(t)}</span>
      <span className="text-right">
        <Rate value={maker} />
      </span>
      <span className="text-right">
        <Rate value={t.rates[product].taker} />
      </span>
    </li>
  )
}
