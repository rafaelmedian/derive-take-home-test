import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Avatar } from './Avatar'
import { PERSONAS, PRODUCTS, TIERS, type Account, type Product, type Role, type Tier } from './data'
import { Rate } from './FeesScreen'
import { compact, money, pct } from './format'
import { stakeTargets, useFunds, type Funds } from './funds'
import { ConnectSheet } from './Ios'
import { primary, push, secondary } from './ios-styles'
import { filled, Group, Row, SegmentedControl, Sheet, tinted } from './ios-ui'
import { DRV_PRICE, levelStatus, targetFor } from './level'
import { DepositSteps, StakeSteps } from './MoneySheet'
import { profile } from './profiles'
import { Progress } from './Progress'
import { ORDER_FEE } from './rivals'
import { BottomBar, Estimate } from './SimpleIos'
import { TierTrack } from './TierTrack'
import { effectiveRate, tierFor } from './tiering'

type Open = 'connect' | 'account' | 'stake' | 'deposit' | 'explain' | null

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
              <button onClick={() => setOpen('account')} aria-label={`Account ${profile(pid).name}, balance ${money(total(funds))}`} className="ios-account active:opacity-70">
                <Avatar pid={pid} size={36} />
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
            <Fees tier={shown} verifiedMM={account.verifiedMM} from={level > current.level ? current : shown} onExplain={() => setOpen('explain')} />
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
        icons={WALLET_ICONS}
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
      <Sheet open={open === 'explain'} title="How fees work" onClose={close}>
        <Explain tier={tierFor(account)} verifiedMM={account.verifiedMM} onClose={close} />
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

/* ─────────── Fees, and one place that explains them ─────────── */

const PRODUCT_HELP: Record<Product, { what: string; fee: string }> = {
  options: {
    what: 'The right to buy or sell a coin at a set price, up to a set date. You pay for it up front, and as a buyer that is the most you can lose.',
    fee: 'The fee is a share of the underlying value, capped at 12.5% of the option price. This example is below the cap.',
  },
  perps: {
    what: 'A contract that follows a coin’s price, with no end date. You can trade it going up or down without owning the coin. Leverage makes gains and losses larger.',
    fee: 'The fee is a share of the full position, not just what you put in.',
  },
  spot: {
    what: 'Buying or selling the coin itself. Once the trade fills, it is yours.',
    fee: 'The fee is a share of the amount you trade.',
  },
}
const ROLES: Record<Role, { label: string; what: string }> = {
  maker: { label: 'Maker', what: 'Your order waits for a match' },
  taker: { label: 'Taker', what: 'Your order fills right away' },
}

function Fees({ tier, from, verifiedMM, onExplain }: { tier: Tier; from: Tier; verifiedMM: boolean; onExplain: () => void }) {
  const roles = ['maker', 'taker'] as const
  return (
    <table className="ios-rates w-full table-fixed text-[17px]">
      <thead>
        <tr className="text-[13px] text-muted">
          <td className="w-[34%] pl-[var(--ios-pad)]">
            <button onClick={onExplain} className="h-11 whitespace-nowrap underline decoration-white/25 underline-offset-4 active:opacity-60">
              How fees work
            </button>
          </td>
          {roles.map((r) => (
            <th key={r} scope="col" className="!pb-0 text-right font-normal last:pr-[var(--ios-pad)]">
              {ROLES[r].label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PRODUCTS.map((p) => (
          <tr key={p.id} className="ios-row relative">
            <th scope="row" className="pl-[var(--ios-pad)] text-left font-normal">
              {p.label}
            </th>
            {roles.map((r) => {
              const value = effectiveRate(tier.rates[p.id][r], verifiedMM)
              const old = effectiveRate(from.rates[p.id][r], verifiedMM)
              return (
                <td key={r} className="text-right font-medium last:pr-[var(--ios-pad)]">
                  <Roll value={`${value}`}>
                    <Rate value={value} />
                  </Roll>
                  {old !== value && (
                    <s className="block text-[13px] font-normal tabular-nums text-muted">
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

function Explain({ tier, verifiedMM, onClose }: { tier: Tier; verifiedMM: boolean; onClose: () => void }) {
  const [product, setProduct] = useState<Product>('options')
  const cost = (r: Role) => {
    const rate = effectiveRate(tier.rates[product][r], verifiedMM)
    const fee = (EXAMPLE * rate) / 100 + (r === 'taker' ? ORDER_FEE[product] : 0)
    return fee < 0 ? `earns ${money(-fee)}` : money(fee)
  }
  return (
    <div className="ios-raised">
      <SegmentedControl large label="Product" items={PRODUCTS} value={product} onChange={setProduct} />
      {/* Same height for every product, so the sheet does not jump */}
      <div className="grid min-h-[172px] px-[var(--ios-pad)] pb-4 pt-4 text-[15px]" style={{ fontSize: 15, lineHeight: '22px' }} aria-live="polite">
        {PRODUCTS.map(({ id }) => (
          <div key={id} className="col-start-1 row-start-1" style={{ visibility: id === product ? 'visible' : 'hidden' }}>
            <p>{PRODUCT_HELP[id].what}</p>
            <p className="mt-2.5 text-muted">{PRODUCT_HELP[id].fee} Takers also pay {money(ORDER_FEE[id])} per order.</p>
          </div>
        ))}
      </div>
      <Group title={`One ${money(EXAMPLE)} order at Tier ${tier.level}`}>
        {(['maker', 'taker'] as const).map((r) => (
          <Row key={r}>
            <span className="flex-1">
              {ROLES[r].label}
              <span className="block text-[13px] text-muted">{ROLES[r].what}</span>
            </span>
            <span className="tabular-nums">{cost(r)}</span>
          </Row>
        ))}
      </Group>
      <button className={filled} onClick={onClose}>
        Got it
      </button>
    </div>
  )
}

/* ─────────── Account ─────────── */

const WALLET_ICONS = {
  'Coinbase Wallet': (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <rect width="20" height="20" rx="5" fill="#0052ff" />
      <circle cx="10" cy="10" r="6.5" fill="#fff" />
      <rect x="7.8" y="7.8" width="4.4" height="4.4" rx="0.8" fill="#0052ff" />
    </svg>
  ),
  WalletConnect: (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
      <rect width="24" height="24" rx="6" fill="#3b99fc" />
      <path transform="translate(4.2 4.2) scale(0.65)" fill="#fff" d="M4.913 7.519c3.915-3.831 10.26-3.831 14.174 0l.471.461a.483.483 0 0 1 0 .694l-1.611 1.577a.252.252 0 0 1-.354 0l-.649-.634c-2.73-2.673-7.157-2.673-9.887 0l-.694.68a.255.255 0 0 1-.355 0L4.397 8.719a.482.482 0 0 1 0-.693l.516-.507Zm17.506 3.263 1.434 1.404a.483.483 0 0 1 0 .694l-6.466 6.331a.508.508 0 0 1-.709 0l-4.588-4.493a.126.126 0 0 0-.178 0l-4.589 4.493a.508.508 0 0 1-.709 0L.147 12.88a.483.483 0 0 1 0-.694l1.434-1.404a.508.508 0 0 1 .709 0l4.589 4.493c.05.048.129.048.178 0l4.589-4.493a.508.508 0 0 1 .709 0l4.589 4.493c.05.048.128.048.178 0l4.589-4.493a.507.507 0 0 1 .708 0Z" />
    </svg>
  ),
}

function AccountDetails({ funds, pid, onOpen, onPid }: { funds: Funds; pid: string; onOpen: (o: Open) => void; onPid: (id: string) => void }) {
  const { account, cash } = funds
  const rows: [string, string, string, number][] = [
    ['USDC', '/icons/usdc.svg', '', cash.USDC],
    ['DRV', '/icons/drv.png', `${compact(cash.DRV, 2)} DRV`, cash.DRV * DRV_PRICE],
    ['Staked DRV', '/icons/drv.png', `${compact(account.stake, 2)} DRV`, account.stake * DRV_PRICE],
  ]
  return (
    <div className="ios-raised">
      <div className="flex items-center gap-3 px-1 pb-5">
        <Avatar pid={pid} size={56} />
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
        {rows.map(([label, icon, note, value]) => (
          <Row key={label}>
            <img src={icon} alt="" width={24} height={24} className="mr-1 shrink-0" style={{ borderRadius: '50%' }} />
            <span className="flex-1">{label}</span>
            <span className="tabular-nums text-muted">{note}</span>
            <span className="min-w-[76px] text-right tabular-nums">{money(value)}</span>
          </Row>
        ))}
      </Group>
      <Group title="Example accounts">
        {PERSONAS.filter((p) => p.account).map((p) => (
          <button key={p.id} aria-pressed={p.id === pid} onClick={() => onPid(p.id)} className="ios-row relative flex h-11 w-full items-center gap-3 px-[var(--ios-pad)] text-left text-[17px] active:bg-white/5">
            <Avatar pid={p.id} size={28} />
            <span className="flex-1">{profile(p.id).name}</span>
            <span className="text-muted">{p.label}</span>
            <span className="flex w-4 justify-end text-orange" aria-hidden>
              {p.id === pid && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </span>
          </button>
        ))}
      </Group>
      <button className={`${tinted} text-[#ff6961]`} onClick={() => onPid('guest')}>
        Disconnect
      </button>
    </div>
  )
}
