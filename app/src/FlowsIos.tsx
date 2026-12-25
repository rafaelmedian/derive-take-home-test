import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Avatar, profile } from './Avatar'
import { PERSONAS, PRODUCTS, TIERS, type Account, type Product, type Role, type Tier } from './data'
import { Rate } from './FeesScreen'
import { compact, money, pct } from './format'
import { stakeTargets, useFunds, type Funds } from './funds'
import { ConnectSheet } from './Ios'
import { filled, glass, Group, Row, SegmentedControl, Sheet, tinted } from './ios-ui'
import { DRV_PRICE, levelStatus, targetFor } from './level'
import { DepositSteps, StakeSteps } from './MoneySheet'
import { Progress } from './Progress'
import { BottomBar, Estimate, primary, push, secondary } from './SimpleIos'
import { TierTrack } from './TierTrack'
import { effectiveRate, tierFor } from './tiering'

type Topic = Product | Role
type Open = 'connect' | 'account' | 'stake' | 'deposit' | Topic | null

/** Version H: G with raised actions, a named account, explanations, and staking and deposits that work end to end. */
export function FlowsIos({ account: initial, pid, onPid }: { account: Account | null; pid: string; onPid: (id: string) => void }) {
  const funds = useFunds(initial)
  const { account, member, cash } = funds
  const [open, setOpen] = useState<Open>(null)
  const [estimating, setEstimating] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const estimate = useRef<HTMLButtonElement>(null)
  const { seen, own, reached, arriving, level, setLevel } = useArrival(account, open === null && !estimating)
  const current = TIERS[own - 1]
  const shown = TIERS[level - 1]
  const close = () => setOpen(null)

  // An empty account needs money first. At the top there is nothing left to stake for.
  const empty = !account.volume && !account.stake && !cash.USDC && !cash.DRV
  const main: { label: string; open: Open } = !member
    ? { label: 'Connect wallet', open: 'connect' }
    : empty || !stakeTargets(account).length
      ? { label: 'Deposit', open: 'deposit' }
      : { label: account.stake ? 'Stake more DRV' : 'Stake DRV', open: 'stake' }

  return (
    <div className="ios ios-lit ios-glow ios-dense ios-home relative h-full overflow-hidden">
      <motion.div className="relative h-full" inert={open !== null || estimating} initial={false} animate={{ x: estimating ? '-25%' : 0 }} transition={push}>
        <header className={`ios-nav ios-nav-fade absolute inset-x-0 top-0 z-20 ${scrolled ? 'is-on' : ''}`}>
          <div className="flex h-[52px] items-center justify-between">
            <h1 className="text-[34px] font-semibold tracking-[-0.02em]">Fees</h1>
            {member && (
              <button onClick={() => setOpen('account')} aria-label={`Account ${profile(pid).name}, balance ${money(total(funds))}`} className={`flex items-center gap-2 rounded-full pl-1.5 pr-3 text-[15px] font-medium active:opacity-70 ${glass}`}>
                <Avatar pid={pid} size={22} />
                {profile(pid).name}
                <span className="tabular-nums text-muted">{money(total(funds))}</span>
              </button>
            )}
          </div>
        </header>

        <main className="ios-page no-scrollbar h-full overflow-y-auto" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}>
          {/* The slider stays above everything it changes, so nothing moves under the finger */}
          <Group>
            <div className="flex items-baseline justify-between px-[var(--ios-pad)] pb-4 pt-5" aria-live="polite">
              <h2 className="flex text-[24px] font-semibold">
                Tier&nbsp;
                <Roll value={`${level}`} />
              </h2>
              <p className="text-[15px] text-orange">{level === current.level ? arriving ? 'Level up' : levelStatus(level, current.level, member) : `${member ? 'You are at' : 'You start at'} Tier ${current.level}`}</p>
            </div>
            <div className="px-3 pb-1">
              <TierTrack large dense slow={arriving} level={level} own={current.level} onChange={setLevel} />
            </div>
            <Fees tier={shown} verifiedMM={account.verifiedMM} from={level > current.level ? current : shown} onExplain={setOpen} />
          </Group>

          <Progress account={seen} target={targetFor(level, own)} member={member} run={reached} />

          {account.verifiedMM && (
            <p className="-mt-3 px-[var(--ios-pad)] text-[13px] text-muted">Green rates are rebates.</p>
          )}
        </main>

        {reached > 0 && <div key={reached} className="ios-arrive pointer-events-none absolute inset-0" aria-hidden />}

        <BottomBar>
          <button ref={estimate} onClick={() => setEstimating(true)} className={secondary}>
            Compare fees
          </button>
          <button onClick={() => setOpen(main.open)} className={primary}>
            {main.label}
          </button>
        </BottomBar>
      </motion.div>

      <AnimatePresence>
        {estimating && (
          <Estimate
            key="estimate"
            account={member ? account : null}
            covered={open !== null}
            action={{ label: main.label, onClick: () => setOpen(main.open) }}
            onBack={() => {
              setEstimating(false)
              requestAnimationFrame(() => estimate.current?.focus({ preventScroll: true }))
            }}
          />
        )}
      </AnimatePresence>

      <ConnectSheet
        open={open === 'connect'}
        intro="See your DRV balance and fee tier."
        note="Prototype: nothing you enter is sent. You start with an empty account."
        onClose={close}
        onConnected={() => {
          funds.join()
          setLevel(1)
          close()
        }}
      />
      <Sheet open={open === 'account'} title="Account" onClose={close}>
        <AccountDetails
          funds={funds}
          pid={pid}
          onOpen={setOpen}
          onPid={(id) => {
            close()
            // A wallet connected from the empty state still has the guest id, so clear it here
            if (id === 'guest') funds.leave()
            onPid(id)
          }}
        />
      </Sheet>
      <Sheet open={open === 'stake'} title="Stake DRV" onClose={close}>
        <StakeSteps funds={funds} onClose={close} />
      </Sheet>
      <Sheet open={open === 'deposit'} title="Deposit" onClose={close}>
        <DepositSteps funds={funds} onStake={() => setOpen('stake')} onClose={close} />
      </Sheet>
      <Sheet open={isTopic(open)} title={isTopic(open) && (open in ROLES ? 'Maker and taker' : 'What you can trade')} onClose={close}>
        {isTopic(open) && <Explain topic={open} tier={tierFor(account)} verifiedMM={account.verifiedMM} onTopic={setOpen} onClose={close} />}
      </Sheet>
    </div>
  )
}

/**
 * Plays what changed once you are back on the screen: the bars fill first, then you move up.
 * `seen` and `own` trail the real account until then.
 */
function useArrival(account: Account, ready: boolean) {
  const real = tierFor(account).level
  const [seen, setSeen] = useState(account)
  const [own, setOwn] = useState(real)
  const [level, setLevel] = useState(real)
  const [reached, setReached] = useState(0)
  const [arriving, setArriving] = useState(false)

  useEffect(() => {
    if (!ready || (seen === account && own === real)) return
    // Start as the sheet leaves, from your own level
    const fill = setTimeout(() => {
      setLevel(own)
      setSeen(account)
    }, 300)
    const arrive = setTimeout(
      () => {
        setOwn(real)
        setLevel(real)
        if (real > own) {
          setReached((n) => n + 1)
          setArriving(true)
        }
      },
      real > own ? 1500 : 300,
    )
    return () => {
      clearTimeout(fill)
      clearTimeout(arrive)
    }
    // `seen` changes halfway through and must not restart the sequence
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, ready, real, own])

  useEffect(() => {
    if (!arriving) return
    const id = setTimeout(() => setArriving(false), 2500)
    return () => clearTimeout(id)
  }, [arriving])

  return { seen, own, reached, arriving, level, setLevel }
}

/** A value that rolls up into place when it changes. */
function Roll({ value, children }: { value: string; children?: ReactNode }) {
  return (
    <motion.span key={value} className="inline-block" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', duration: 0.35, bounce: 0.2 }}>
      {children ?? value}
    </motion.span>
  )
}

/** Everything the account holds on Derive, staked DRV included. */
const total = ({ account, cash }: Funds) => cash.USDC + (cash.DRV + account.stake) * DRV_PRICE

/* ─────────── Fees, with a question mark on each term ─────────── */

const PRODUCT_HELP: Record<Product, { what: string; fee: string }> = {
  options: {
    what: 'The right to buy or sell a coin at a set price, up to a set date. You pay for it up front, and as a buyer that is the most you can lose.',
    fee: 'The fee is a share of the coin value you trade, and never more than 12.5% of the option price, plus $0.10 per taker order.',
  },
  perps: {
    what: 'A contract that follows a coin’s price, with no end date. You can trade it going up or down without owning the coin. Leverage makes gains and losses larger.',
    fee: 'The fee is a share of the full position, not only the money you put in, plus $0.01 per taker order.',
  },
  spot: {
    what: 'Buying or selling the coin itself. Once the trade fills, it is yours.',
    fee: 'The fee is a share of the amount you trade, plus $0.01 per taker order.',
  },
}
const ROLES: Record<Role, { label: string; what: string }> = {
  maker: { label: 'Maker', what: 'You set your own price and your order waits in the book until someone takes it. This is usually the cheaper side.' },
  taker: { label: 'Taker', what: 'You accept a price that is already in the book, so your order fills right away.' },
}
const isTopic = (o: Open): o is Topic => !!o && (o in PRODUCT_HELP || o in ROLES)

function Help({ about, onClick, children, className = '' }: { about: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button onClick={onClick} aria-label={`${children}. What ${about}?`} className={`inline-flex h-11 items-center gap-1.5 active:opacity-60 ${className}`}>
      {children}
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden>
        <circle cx="8" cy="8" r="6.8" />
        <path d="M6.2 6.3a1.8 1.8 0 1 1 2.6 1.6c-.5.3-.8.6-.8 1.1M8 11.4v.01" />
      </svg>
    </button>
  )
}

function Fees({ tier, from, verifiedMM, onExplain }: { tier: Tier; from: Tier; verifiedMM: boolean; onExplain: (t: Topic) => void }) {
  const roles = ['maker', 'taker'] as const
  return (
    <table className="w-full table-fixed text-[17px]">
      <thead>
        <tr className="text-[13px] text-muted">
          <th scope="col" className="w-[34%]">
            <span className="sr-only">Product</span>
          </th>
          {roles.map((r) => (
            <th key={r} scope="col" className="!pb-0 text-right font-normal last:pr-[var(--ios-pad)]">
              <Help about={`is a ${r}`} onClick={() => onExplain(r)}>
                {ROLES[r].label}
              </Help>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PRODUCTS.map((p) => (
          <tr key={p.id} className="ios-row relative h-[50px]" style={{ height: 50 }}>
            <th scope="row" className="pl-[var(--ios-pad)] text-left font-normal">
              <Help about={p.id === 'spot' ? 'is spot' : `are ${p.id}`} onClick={() => onExplain(p.id)}>
                {p.label}
              </Help>
            </th>
            {roles.map((r) => {
              const value = effectiveRate(tier.rates[p.id][r], verifiedMM)
              const old = effectiveRate(from.rates[p.id][r], verifiedMM)
              return (
                <td key={r} className="text-right last:pr-[var(--ios-pad)]">
                  <Roll value={`${value}`}>
                    <Rate value={value} />
                  </Roll>
                  {old !== value && (
                    <s className="block text-[13px] tabular-nums text-muted">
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

const EXAMPLE = 10_000

function Explain({ topic, tier, verifiedMM, onTopic, onClose }: { topic: Topic; tier: Tier; verifiedMM: boolean; onTopic: (t: Topic) => void; onClose: () => void }) {
  const isRole = topic in ROLES
  const product = topic as Product
  const role = topic as Role
  const cost = (p: Product, r: Role) => {
    const rate = effectiveRate(tier.rates[p][r], verifiedMM)
    return rate < 0 ? `earns ${money((EXAMPLE * -rate) / 100)}` : money((EXAMPLE * rate) / 100)
  }
  const line = (label: string, value: string) => (
    <Row key={label}>
      <span className="flex-1">{label}</span>
      <span className="tabular-nums text-muted">{value}</span>
    </Row>
  )
  return (
    <div className="ios-raised">
      {isRole ? (
        <SegmentedControl large label="Order type" items={(['maker', 'taker'] as const).map((r) => ({ id: r, label: ROLES[r].label }))} value={role} onChange={onTopic} />
      ) : (
        <SegmentedControl large label="Product" items={PRODUCTS} value={product} onChange={onTopic} />
      )}
      {/* Same height for every topic, so the sheet does not jump */}
      <div className="min-h-[148px] px-1 pb-4 pt-4 text-[15px]" style={{ fontSize: 15, lineHeight: '22px' }} aria-live="polite">
        <p>{isRole ? ROLES[role].what : PRODUCT_HELP[product].what}</p>
        {!isRole && <p className="mt-2.5 text-muted">{PRODUCT_HELP[product].fee}</p>}
      </div>
      <Group title={`A ${money(EXAMPLE)} trade at Tier ${tier.level}`}>
        {isRole ? PRODUCTS.map((p) => line(p.label, cost(p.id, role))) : (['maker', 'taker'] as const).map((r) => line(`As a ${r}`, cost(product, r)))}
      </Group>
      <button className={filled} onClick={onClose}>
        Got it
      </button>
    </div>
  )
}

/* ─────────── Account ─────────── */

function AccountDetails({ funds, pid, onOpen, onPid }: { funds: Funds; pid: string; onOpen: (o: Open) => void; onPid: (id: string) => void }) {
  const { account, cash } = funds
  const rows: [string, string, number][] = [
    ['USDC', '', cash.USDC],
    ['DRV', `${compact(cash.DRV, 2)} DRV`, cash.DRV * DRV_PRICE],
    ['Staked DRV', `${compact(account.stake, 2)} DRV`, account.stake * DRV_PRICE],
  ]
  return (
    <div className="ios-raised">
      <div className="flex items-center gap-3 px-1 pb-5">
        <Avatar pid={pid} size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold leading-6">{profile(pid).name}</p>
          <p className="text-[15px] text-muted">0x3537...C07b</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold leading-6 tabular-nums">{money(total(funds))}</p>
          <p className="text-[15px] text-orange">Tier {tierFor(account).level}</p>
        </div>
      </div>
      <div className="flex gap-2.5 pb-5">
        <button className={tinted} onClick={() => onOpen('deposit')}>
          Deposit
        </button>
        <button className={tinted} onClick={() => onOpen('stake')}>
          Stake DRV
        </button>
      </div>
      <Group footer={`DRV at $${DRV_PRICE}, December 25, 2026.`}>
        {rows.map(([label, note, value]) => (
          <Row key={label}>
            <span className="flex-1">{label}</span>
            <span className="tabular-nums text-muted">{note}</span>
            <span className="min-w-[76px] text-right tabular-nums">{money(value)}</span>
          </Row>
        ))}
      </Group>
      <Group title="Example accounts">
        {PERSONAS.filter((p) => p.account).map((p) => (
          <button key={p.id} aria-pressed={p.id === pid} onClick={() => onPid(p.id)} className="ios-row relative flex h-11 w-full items-center gap-3 px-[var(--ios-pad)] text-left text-[17px] active:bg-white/5">
            <Avatar pid={p.id} size={24} />
            <span className="flex-1">{profile(p.id).name}</span>
            <span className={p.id === pid ? 'text-orange' : 'text-muted'}>{p.label}</span>
          </button>
        ))}
      </Group>
      <button className={`${tinted} text-[#ff6961]`} onClick={() => onPid('guest')}>
        Disconnect
      </button>
    </div>
  )
}
