import { useState } from 'react'
import type { Account } from './data'
import { NEW_ACCOUNT } from './level'

export type Asset = 'USDC' | 'DRV'
export type Flow = 'deposit' | 'stake'
type Balances = Record<Asset, number>

/* Simulated money: example balances kept in memory. Nothing is sent, and a reload resets it. */
const WALLET: Balances = { USDC: 25_000, DRV: 600_000 }

function startingCash(a: Account | null): Balances {
  if (!a) return { USDC: 0, DRV: 0 }
  // The newcomer has no DRV yet, so staking starts with a deposit
  return { USDC: 5_000, DRV: a.stake || a.volume >= 1e6 ? 500_000 : 0 }
}

export function useFunds(initial: Account | null, joined = !!initial) {
  const [member, setMember] = useState(joined)
  const [account, setAccount] = useState<Account>(initial ?? NEW_ACCOUNT)
  const [wallet, setWallet] = useState(WALLET)
  const [cash, setCash] = useState(() => startingCash(initial))
  const move = (b: Balances, asset: Asset, n: number) => ({ ...b, [asset]: b[asset] + n })

  return {
    member,
    account,
    /** In the connected wallet, not on Derive yet */
    wallet,
    /** On Derive, free to trade or stake */
    cash,
    join: () => setMember(true),
    deposit: (asset: Asset, n: number) => {
      setWallet((w) => move(w, asset, -n))
      setCash((c) => move(c, asset, n))
    },
    stake: (n: number) => {
      setCash((c) => move(c, 'DRV', -n))
      setAccount((a) => ({ ...a, stake: a.stake + n }))
    },
  }
}
export type Funds = ReturnType<typeof useFunds>
