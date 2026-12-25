import { MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { PERSONAS } from './data'
import { FeesScreen, type Tab } from './FeesScreen'

const params = new URLSearchParams(location.search)
const initialSheet = params.has('sheet') ? Number(params.get('sheet')) : null
const initialPreview = params.has('preview') ? Number(params.get('preview')) : null
const initialTab = (['fees', 'tiers', 'stake'] as const).find((t) => t === params.get('tab')) ?? ('fees' satisfies Tab)

export default function App() {
  const [pid, setPid] = useState(params.get('p') ?? 'guest')
  const persona = PERSONAS.find((p) => p.id === pid) ?? PERSONAS[0]

  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('p', pid)
    history.replaceState(null, '', u)
  }, [pid])

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-full bg-black md:grid md:h-auto md:min-h-full md:place-items-center md:p-10">
        <div className="h-full md:flex md:h-auto md:items-center md:gap-20">
          <aside className="hidden w-[260px] md:block">
            <h2 className="pb-2 text-[14px] font-medium">Example accounts</h2>
            <div className="divide-y divide-line overflow-hidden rounded border border-line bg-card">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPid(p.id)}
                  aria-pressed={p.id === pid}
                  className={`block w-full px-3 py-2.5 text-left ${p.id === pid ? 'bg-secondary' : ''}`}
                >
                  <span className="block text-[14px]">{p.label}</span>
                  <span className="block text-[12px] text-muted">{p.blurb}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="relative h-dvh w-full overflow-hidden bg-bg md:h-[844px] md:w-[390px] md:rounded-[54px] md:shadow-[0_0_0_10px_#141414,0_0_0_11px_#2a2a2a] md:[--pad-bottom:20px]">
            <div className="hidden h-[50px] items-end px-9 pb-1.5 text-[15px] font-semibold md:flex" aria-hidden>
              9:41
              <span className="absolute left-1/2 top-3 h-[30px] w-[118px] -translate-x-1/2 rounded-full bg-black" />
            </div>
            <div className="h-full md:h-[calc(100%-50px)]">
              <FeesScreen
                key={pid}
                account={persona.account}
                onConnect={() => setPid('trader')}
                initialTab={initialTab}
                initialSheet={initialSheet}
                initialPreview={initialPreview}
              />
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
