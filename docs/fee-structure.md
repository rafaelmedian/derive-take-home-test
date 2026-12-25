# Derive fee structure: plain-language reference

The shared reference for anyone (people or agents) working on the Fee Tiers redesign. The same content is in Figma: [Fee structure page](https://www.figma.com/design/5CXFtiQWcZhb7fCMOVIMfP/Untitled?node-id=0-1). It has 7 boards, and board 6 holds machine-readable JSON for agents.

- **Source:** testnet.derive.xyz/fees, captured 2026-12-25. RFQ fees are out of scope.
- **Code:** `app/src/data.ts` holds the same numbers. If this doc and the code disagree, the code is the source of truth.

## ⚠️ Tier numbering

| Redesign (this doc, `app/`, Figma) | Live derive.xyz page | Meaning |
|---|---|---|
| **Tier 1** | Tier 5 | Where everyone starts |
| Tier 2 | Tier 4 | |
| Tier 3 | Tier 3 | |
| Tier 4 | Tier 2 | |
| **Tier 5** | Tier 1 | Top: needs trading **and** staking |

The redesign counts **upward**, so a higher number means lower fees. The live site counts the other way. Always say which numbering you mean.

## In one sentence

You pay a small percentage of each trade, and you pay less if you **trade a lot** or **stake a lot of DRV**. The top tier needs both.

## Key terms

| Term | Plain meaning |
|---|---|
| **Maker** | Your order waits on the book (for example, a limit order). You *add* liquidity, so you pay less, and you can earn a rebate. |
| **Taker** | Your order fills against one already on the book (for example, a market order). You *remove* liquidity, so you pay more. |
| **28D volume** | Total USD you traded over the **last 28 days** (a rolling window, not a calendar month). |
| **28D volume share** | Your 28D volume as a % of **all** Derive volume. It's a second way to qualify. |
| **DRV** | Derive's token. Derive was formerly Lyra, and LYRA was swapped 1:1 for DRV. |
| **stDRV** | Staked DRV, received 1:1 when you lock DRV. **Only staked DRV counts toward fee tiers.** Unstaking takes 28 days, or is instant with a 20% haircut (per current docs; older docs said 7 days). |
| **Rebate** | A negative fee: the exchange **pays you** on maker fills. **Verified market makers only.** Everyone else pays 0% where a rebate would apply. |

## How you qualify

To reach Tiers 2–4, meet **any one** of the three requirements. Tier 5 needs **(volume OR share) AND stake**.

| Tier | 28D volume | or 28D share | Staked DRV |
|---|---|---|---|
| 1 | — | — | — (open to everyone) |
| 2 | ≥ $50M | ≥ 2% | **or** ≥ 200,000 |
| 3 | ≥ $250M | ≥ 5% | **or** ≥ 500,000 |
| 4 | ≥ $500M | ≥ 7.5% | **or** ≥ 1,000,000 |
| **5** | ≥ $500M | ≥ 7.5% | **AND** ≥ 1,000,000 |

Tiers 4 and 5 have the **same** targets. The only difference is that Tier 5 needs a trading target **and** the stake.

## What you pay (% of trade size)

"earn" = rebate, for verified market makers only.

| Tier | Options maker | Options taker | Perps maker | Perps taker | Spot maker | Spot taker |
|---|---|---|---|---|---|---|
| 1 | 0.01% | 0.03% | 0.01% | 0.03% | 0.15% | 0.15% |
| 2 | 0% | 0.015% | 0% | 0.03% | 0.10% | 0.09% ⚠️ |
| 3 | earn 0.00125% | 0.0125% | earn 0.0025% | 0.025% | 0.05% | 0.07% |
| 4 | earn 0.0025% | 0.01% | earn 0.005% | 0.02% | 0% | 0.05% |
| 5 | earn 0.005% | 0.0075% | earn 0.01% | 0.015% | earn 0.01% | 0.05% |

⚠️ In Tier 2, spot **maker (0.10%) costs more than taker (0.09%)**, the reverse of every other tier. This may be a typo on the live page. Check before showing it as fact.

## In dollars

| Trade | Tier 1 | Tier 2 | Tier 5 |
|---|---|---|---|
| $100K options, taker | $30 | $15 | $7.50 |
| $100K perps, maker | pay $10 | $0 | **earn $10** (verified MM) |
| $100K spot, taker | $150 | $90 | $50 |

Spot costs much more than options and perps.

## Rules that are easy to miss

1. **Rolling window.** Volume is always the last 28 days. If you stop trading, your volume drops and you can fall a tier.
2. **Updates every hour.** Your tier can change during the day.
3. **Any one route** gets you to Tiers 2–4. **Both routes** are needed for Tier 5.
4. **Rebates are for verified market makers only.** Show the 0% floor to everyone else.
5. **Only staked DRV counts.** DRV sitting in your wallet does nothing for your fees.
6. **Spot is its own product.** The live page files it under "Option Fee Tiers", which is confusing.

## Why staking matters (the brand story)

Derive's pitch is **traders as owners**. Staking DRV:

- lowers your fees (the "own" route up the ladder)
- earns weekly stDRV staking rewards
- ties you to the protocol's success, since part of protocol fees buys back DRV. Derive's DRV page says 25% and other sources say 35%, so confirm before quoting.

The unstaking delay is deliberate: it rewards long-term commitment. Design copy should treat the ladder as **standing earned in a protocol you co-own**, not as a loyalty-points game. See `PLAN.md` §4 and §9 for tone.

## Sources

- testnet.derive.xyz/fees (fee table)
- https://docs.derive.xyz/docs/staking-rewards-program
- https://docs.derive.xyz/docs/drv
- https://derive.xyz/drv
- https://www.coindesk.com/price/drv (LYRA → DRV rebrand)
- https://blockworks.com/token-transparency/filing/derive (buyback share)
