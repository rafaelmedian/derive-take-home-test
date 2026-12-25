import { TIERS, type Account, type Tier } from './data'
import { compact, usd } from './format'
import { meetsTrade, progressTo } from './tiering'

/* Shared by the one-level versions, C and E. */

/** DRV price in USD, as shown on app.derive.xyz on 2026-12-25. The real app would use the live price. */
export const DRV_PRICE = 0.3251

const none = { maker: 0, taker: 0 }
export const NEW_ACCOUNT: Account = { volume: 0, share: 0, stake: 0, verifiedMM: false, volumes: { options: none, perps: none, spot: none } }

export function levelStatus(level: number, own: number, member: boolean) {
  if (level === own) return member ? 'Your level' : 'Where you start'
  if (level < own) return 'Already reached'
  return level === own + 1 ? 'Next level' : `${level - own} levels up`
}

/** The tier to show requirements for: the next one up while on your own level. */
export const targetFor = (level: number, own: number) => (level === own && TIERS[level]) || TIERS[level - 1]

export const requirementNote = (t: Tier) => (t.level === 1 ? 'Open to everyone' : t.requiresBoth ? 'Both needed' : 'Either one')

/** What an account has against what a tier takes. */
export function requirements(account: Account, target: Tier) {
  const share = target.level > 1 && progressTo(target, account).tradeVia === 'share'
  return [
    { label: 'Staked', have: compact(account.stake, 2), need: `${compact(target.stake)} DRV`, met: account.stake >= target.stake },
    {
      label: 'Traded, 28 days',
      have: share ? `${account.share}%` : usd(account.volume, 2),
      need: share ? `${target.share}% of volume` : usd(target.volume),
      met: meetsTrade(target, account),
    },
  ]
}
