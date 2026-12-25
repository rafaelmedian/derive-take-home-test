import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { Account, Tier } from './data'
import { compact, usd } from './format'
import { Group } from './ios-ui'
import { requirementNote } from './level'
import { meetsTrade, progressTo } from './tiering'

const FILL = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const

/**
 * What a tier takes and how far along you are. Bars fill from empty when the screen opens and
 * whenever `run` changes, and amounts count up when they grow.
 */
export function Progress({ account, target, member, run }: { account: Account; target: Tier; member: boolean; run: number }) {
  const p = progressTo(target, account)
  const share = target.level > 1 && p.tradeVia === 'share'
  const open = target.level === 1
  return (
    <Group title={`For Tier ${target.level}`} aside={requirementNote(target)}>
      <Meter run={run} label={member ? 'Staked' : 'Stake'} have={member ? account.stake : null} format={drv} need={open ? null : `${compact(target.stake)} DRV`} fraction={p.own} met={account.stake >= target.stake} />
      <Meter
        run={run}
        delay={0.08}
        label={member ? 'Traded, 28 days' : 'Trade, over 28 days'}
        have={member ? (share ? account.share : account.volume) : null}
        format={share ? percent : dollars}
        need={open ? null : share ? `${target.share}% of volume` : usd(target.volume)}
        fraction={p.trade}
        met={meetsTrade(target, account)}
      />
    </Group>
  )
}

const drv = (n: number) => compact(n, 2)
const dollars = (n: number) => usd(n, 2)
const percent = (n: number) => `${Number(n.toFixed(2))}%`

interface MeterProps {
  run: number
  delay?: number
  label: string
  /** Null before joining, when there is nothing to measure yet */
  have: number | null
  format: (n: number) => string
  need: string | null
  fraction: number
  met: boolean
}

function Meter({ run, delay = 0, label, have, format, need, fraction, met }: MeterProps) {
  const still = useReducedMotion()
  const fill = useMotionValue(still ? fraction : 0)
  const width = useTransform(fill, (v) => `${v * 100}%`)
  const count = useMotionValue(have ?? 0)
  const text = useTransform(count, (v) => format(v))
  const lastRun = useRef(run)

  useEffect(() => {
    if (lastRun.current !== run) fill.set(0)
    lastRun.current = run
    if (still) return fill.set(fraction)
    const a = animate(fill, fraction, { ...FILL, delay })
    return () => a.stop()
  }, [fraction, run, delay, still, fill])
  useEffect(() => {
    if (still) return count.set(have ?? 0)
    const a = animate(count, have ?? 0, FILL)
    return () => a.stop()
  }, [have, still, count])

  const done = met && have !== null
  return (
    <div className="ios-row relative px-[var(--ios-pad)] pb-3.5 pt-3">
      <div className="flex items-center justify-between text-[17px]">
        <span className="flex items-center gap-2">
          {label}
          {done && (
            <motion.svg key={`${run}-done`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', duration: 0.5, bounce: 0.5, delay: 0.75 }} width="16" height="16" viewBox="0 0 20 20" fill="none" role="img" aria-label="Done">
              <circle cx="10" cy="10" r="10" className="fill-orange" />
              <path d="m6 10.5 2.7 2.7L14 7.5" className="stroke-bg" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </motion.svg>
          )}
        </span>
        <span className="tabular-nums text-muted">
          {have !== null && <motion.span className="font-medium text-fg">{text}</motion.span>}
          {need && (have !== null ? ` of ${need}` : need)}
        </span>
      </div>
      {have !== null && (
        <div className="ios-meter mt-2.5" aria-hidden>
          <motion.div className={done ? 'is-done' : ''} style={{ width }} />
        </div>
      )}
    </div>
  )
}
