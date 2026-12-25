# Derive: Fee Tiers, mobile redesign plan

> **As built (90-minute scope).** Prototype: `app/` (`npm run dev`, `npm test`). Reasoning: https://www.figma.com/design/Ldp2GcSZTutsoR8c15lgcC
> Current version: opens on starting fees for someone who has not joined; with an account it shows their tier and a slider that reprices their last 28 days. Three tabs (Fees, Tiers, Stake) and a tier drawer, built from the patterns in Derive's live mobile app. The strata, owner seal, simulator, FAQ and slogans described below were removed. Tiers are numbered from the bottom up (the reverse of the table in section 2).

## 1. The brief, restated

- **Goal:** Redesign the Fee Tiers page for **mobile** so it feels special, especially to the large, high-volume traders and stDRV owners who drive the liquidity flywheel.
- **What it covers:** 3 products (Options, Perps, Spot) × 2 roles (Maker, Taker) × 5 tiers. RFQ columns are out of scope.
- **The two ways to qualify:** trading volume (28D volume or 28D volume share) **or** ownership (staked DRV). The top tier needs **both**.
- **Brand constraint:** long-term, committed, no quick money grabs. The page should read like a well-built institution, not a casino or a loyalty programme.

## 2. Source data (taken from the current page)

Each tier is reached by meeting **any one** requirement, except Tier 1, which needs `(volume OR share) AND stake`.

| Tier | 28D Volume | 28D Share | Staked DRV | Opt Maker | Opt Taker | Spot Maker | Spot Taker | Perp Maker | Perp Taker |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ≥ $500M | ≥ 7.5% | **AND** ≥ 1,000,000 | −0.005%* | 0.0075% | −0.01%* | 0.05% | −0.01%* | 0.015% |
| 2 | ≥ $500M | ≥ 7.5% | or ≥ 1,000,000 | −0.0025%* | 0.01% | 0% | 0.05% | −0.005%* | 0.02% |
| 3 | ≥ $250M | ≥ 5% | or ≥ 500,000 | −0.00125%* | 0.0125% | 0.05% | 0.07% | −0.0025%* | 0.025% |
| 4 | ≥ $50M | ≥ 2% | or ≥ 200,000 | 0% | 0.015% | 0.1% | 0.09% | 0% | 0.03% |
| 5 (base) | < $50M | < 2% | < 200,000 | 0.01% | 0.03% | 0.15% | 0.15% | 0.01% | 0.03% |

\* Negative fees (rebates) are only available to verified market makers.
Tiers recalculate **every hour** on a rolling 28-day window.

## 3. What's wrong with the current page (on mobile and generally)

1. **The table doesn't fit.** Nine columns can't work on a 390px screen. On mobile it becomes horizontal scrolling and pinch-zooming.
2. **The logic is hidden.** "OR / AND" sit in small grey text between columns. The single most important rule, that the top tier needs ownership *and* trading, is easy to miss.
3. **No sense of where you stand.** Your tier is marked only by green text. There's no progress, no distance to the next tier, and no indication of which path is closest.
4. **Percentages are abstract.** "0.0125% vs 0.015%" means nothing until it's turned into dollars at *your* volume.
5. **Rebates look like errors.** "−0.005%*" with an asterisk reads like a bug, but getting paid to provide liquidity is a headline feature.
6. **Ownership is just a column.** stDRV sits as one column among nine, when it's the brand's main point: traders as owners.
7. **Spot is filed under "Option Fee Tiers".** That's confusing information architecture. Spot is a separate product.
8. **"28D Volume Share" is unexplained.** Share of what? (Total exchange volume.)

## 4. Design principles

1. **Standing, not status.** Present tiers as earned standing in a protocol you co-own. No bronze/silver/gold, confetti or streaks.
2. **Two paths, one ladder.** Show trading and owning as parallel routes up the same ladder, and make it clear that the top needs both.
3. **Money, not percentages.** Every rate can turn into "$ at your volume". Be honest when savings are small.
4. **Calm precision.** Use mono tabular numbers, hairline rules and slow eased motion. Confidence comes from restraint.
5. **One thumb, one glance.** Put the key answer ("what do I pay, how do I pay less") above the fold. Details go in sheets.

## 5. Concept: "Strata"

Tiers are drawn as **layers**, like rock strata or tree rings, which build up slowly and last. Each tier is a band, and higher tiers are denser and more refined. Your position is a single orange marker on the strata. Staking adds an **Owner** mark (a quiet embossed seal) to your standing card, optionally with tenure ("Owner for 214 days"), which rewards commitment over time instead of one-off spikes.

Stretch beyond the current design system:
- A layered "strata" visualization for the ladder (SVG, subtle grain, hairline rules)
- An Owner seal treatment on the standing card
- A fee simulator with haptics on tier boundaries
- Rebates shown as a positive green "You earn" state instead of negative numbers

Kept from the design system (shadcn base): dark neutrals, Geist / Geist Mono, 4px radius, `--brand-orange-strong #fa8840`, green scale (`#13ee9a`), badge/tabs/sheet patterns.

## 6. Information architecture (single scrolling screen + sheets)

```
Fees
├─ Header: "Fees" · "Updated 12 min ago · next in 48 min"
├─ 1. Your Standing (hero card)
│    • Current tier + Owner seal (if staked)
│    • Your rates for the selected product (maker / taker)
│    • Two progress tracks to the next tier:
│        Trade  ▸ $9.8K / $50M   (or share 0.00% / 2%)
│        Own    ▸ 0 / 200,000 stDRV
│    • "Closest path" hint + "At your volume, next tier saves ≈ $X / 28d"
├─ 2. Product switcher: Options | Perps | Spot   (+ Maker/Taker legend)
├─ 3. The Ladder (Strata)
│    • 5 bands, best at top, auto-scrolled to your band
│    • Each band: requirements as chips ("$250M · or 5% share · or 500K stDRV")
│      + maker / taker for the selected product
│    • Tier 1 band shows the "Trade AND Own" lockup explicitly
│    • Tap band → Tier Sheet
├─ 4. Owners pay less (stDRV section)
│    • Why: "Traders who own the protocol share in its success."
│    • What staking unlocks at each level; CTA: Stake DRV (secondary)
├─ 5. Simulator entry: "See where you'd land" → Simulator Sheet
└─ 6. Fine print / FAQ (accordion)
     • How 28D volume and share are calculated · hourly updates
     • Rebates: verified market makers only → Apply
     • RFQ fees are discounted separately (link)

Sheets
├─ Tier Sheet: all 6 rates for that tier, requirements, delta vs your tier
└─ Simulator Sheet: sliders for 28D volume + stDRV → live tier, rates, est. fees
```

## 7. States and personas to design for

| Persona | Data | What the page should do |
|---|---|---|
| Not connected | none | Show ladder + simulator; Standing card becomes a "Connect to see your standing" card |
| Newcomer (from screenshot) | $9.8K vol, 0 stDRV | Base tier. Be honest that savings at this volume are small, and point to the stake path |
| Active trader | $120M vol, 0 stDRV | Tier 4. Show the Trade track at 48% to Tier 3 and the $ savings |
| Owner, light trader | $2M vol, 600K stDRV | Tier 3 through ownership. Owner seal; next tier at 1M stDRV |
| Whale / MM | $800M vol, 1.2M stDRV, verified | Tier 1. Rebates shown as "You earn". A restrained "top of the ladder" state |
| Loading / error | — | Skeleton bands; stale-data notice if the hourly update fails |

A persona switcher sits outside the phone frame in the prototype so reviewers can flip between states.

## 8. Build plan (coded, interactive prototype)

**Stack:** Vite + React 19 + TypeScript + Tailwind v4 + Motion (`motion/react`) + `geist` fonts. Deploy to Vercel.
Presented on desktop inside a 390×844 phone frame; full-bleed on a real phone.

```
src/
  data/feeTiers.ts        # typed tier table above (single source of truth)
  data/personas.ts        # mock accounts for §7
  lib/tiering.ts          # getTier(account) incl. the Tier-1 AND rule; progressToNext(); estSavings()
  lib/format.ts           # %, bps, $, compact numbers, rebate formatting
  components/
    PhoneFrame.tsx
    FeesScreen.tsx
    StandingCard.tsx      # tier, owner seal, rates, two ProgressTracks
    ProgressTrack.tsx
    ProductTabs.tsx
    Strata.tsx            # ladder visualization
    TierBand.tsx
    TierSheet.tsx
    OwnershipSection.tsx
    SimulatorSheet.tsx
    FinePrint.tsx
  App.tsx                 # frame + persona switcher
```

### Phases

| # | Phase | Output |
|---|---|---|
| 0 | Research ✅ | Current page audit, design system tokens, data extracted (this doc) |
| 1 | Concept & IA | Low-fi wireframes for the main screen + 2 sheets; lock the copy tone |
| 2 | Visual direction | Tokens (extend DS), type scale, strata visual, owner seal; 1 hero frame |
| 3 | Scaffold + data/logic | Vite app, `feeTiers.ts`, `tiering.ts` with unit tests for tier edge cases |
| 4 | Core screen | Standing card, product tabs, strata ladder, ownership, fine print |
| 5 | Sheets | Tier sheet, simulator (sliders, live tier, haptics via `navigator.vibrate`) |
| 6 | Motion & polish | Entrance sequence, tier-change transitions, reduced-motion, a11y pass |
| 7 | States | Personas, not-connected, loading, error |
| 8 | Presentation | Short deck/README: problem → principles → concept → walkthrough → tradeoffs |

## 9. Copy tone (examples)

- Header sub: "Trade more or own more to pay less. Tiers update every hour."
- Ownership: "Owners pay less. Stake DRV to share in the protocol you trade on."
- Tier 1 lockup: "Reserved for those who trade **and** own."
- Small-volume honesty: "At your current volume, fees are already low. Here's how the ladder works as you grow."
- Rebate: "You earn 0.005% on maker fills" (not "−0.005%*")

Avoid: "Unlock!", "Level up!", "Don't miss out", countdown pressure, and token-price hype.

## 10. Open questions / assumptions

1. **Deliverable format.** Assumed: a coded interactive prototype plus a short rationale deck. Alternative: Figma only, or both.
2. **Units.** Assumed % primary with bps on tap. Traders often think in bps; we could flip that.
3. **Savings estimate.** How Derive calculates option fees in detail was not checked, so the "$ saved" figure is illustrative only (simple notional × rate delta with an assumed 50/50 maker/taker mix). It should be labeled as such.
4. **Owner tenure.** "Owner for N days" needs staking-start data. It's a stretch idea, so check whether it's available.
5. **Tier naming.** Assumed numbered tiers (Tier 1–5). Named tiers are possible but risk feeling gamified.
6. **Light mode.** Out of scope; dark only, matching the app.
