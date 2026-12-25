import { MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { PERSONAS, type Product } from './data'
import { FeesScreen } from './FeesScreen'

const params = new URLSearchParams(location.search)
const capture = params.has('capture') // full-length, frameless render (for Figma / screenshots)
const initialSheet = params.get('sheet') ? Number(params.get('sheet')) : null
const initialProduct = (params.get('product') as Product) ?? 'options'

export default function App() {
  const [pid, setPid] = useState(params.get('p') ?? 'newcomer')
  const persona = PERSONAS.find((p) => p.id === pid) ?? PERSONAS[0]

  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('p', pid)
    history.replaceState(null, '', u)
  }, [pid])

  if (capture)
    return (
      <MotionConfig reducedMotion="always">
        <div className="relative mx-auto w-[390px] bg-bg">
          <FeesScreen
            key={pid}
            account={persona.account}
            scrollable={false}
            initialSheet={initialSheet}
            initialProduct={initialProduct}
          />
        </div>
      </MotionConfig>
    )

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-full bg-[#060606] md:grid md:place-items-center md:p-10">
        <div className="md:flex md:items-center md:gap-20">
          <aside className="hidden w-[300px] md:block">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-orange">Derive · Concept</p>
            <h1 className="mt-3 text-[28px] font-medium leading-tight tracking-[-0.02em]">Fee tiers, on mobile</h1>
            <p className="mt-3 text-[14px] leading-[1.55] text-muted">
              Two paths, one ladder. Trade more or own more to pay less. The top tier asks for both.
            </p>
            <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.1em] text-dim">View as</p>
            <div className="mt-3 space-y-1.5">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPid(p.id)}
                  className={`block w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    p.id === pid ? 'border-orange/40 bg-orange/[0.06]' : 'border-line hover:bg-white/[0.03]'
                  }`}
                >
                  <span className="block text-[14px]">{p.label}</span>
                  <span className="mt-0.5 block text-[12px] text-dim">{p.blurb}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="relative h-dvh w-full overflow-hidden bg-bg md:h-[844px] md:w-[390px] md:rounded-[54px] md:shadow-[0_0_0_10px_#141414,0_0_0_11px_#2a2a2a,0_40px_120px_-20px_rgb(250_136_64/0.15)]">
            <div className="hidden h-[50px] items-end justify-between px-8 pb-1.5 text-[15px] font-semibold md:flex">
              <span>9:41</span>
              <span className="absolute left-1/2 top-3 h-[30px] w-[118px] -translate-x-1/2 rounded-full bg-black" />
              <span className="flex items-center gap-1.5">
                <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
                  <rect x="0" y="7" width="3" height="4" rx="1" />
                  <rect x="4.5" y="5" width="3" height="6" rx="1" />
                  <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
                  <rect x="13.5" y="0" width="3" height="11" rx="1" />
                </svg>
                <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
                  <rect x="0.5" y="0.5" width="21" height="11" rx="3" stroke="currentColor" opacity=".4" />
                  <rect x="2" y="2" width="16" height="8" rx="1.5" fill="currentColor" />
                  <rect x="23" y="4" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4" />
                </svg>
              </span>
            </div>
            <div className="h-full md:h-[calc(100%-50px)]">
              <FeesScreen key={pid} account={persona.account} initialSheet={initialSheet} initialProduct={initialProduct} />
            </div>
            <div className="pointer-events-none absolute bottom-2 left-1/2 z-50 hidden h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-white/80 md:block" />
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
