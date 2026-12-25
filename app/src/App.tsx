import { MotionConfig } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { Compact } from './Compact'
import { PERSONAS } from './data'
import { FeesScreen, type Tab } from './FeesScreen'
import { FlowsIos } from './FlowsIos'
import { Ios } from './Ios'
import { Playground } from './Playground'
import { Simple } from './Simple'
import { SimpleIos } from './SimpleIos'

const VERSIONS = [
  { id: 'a', label: 'A. Structure', blurb: 'Starting fees, then a tier slider' },
  { id: 'b', label: 'B. Playground', blurb: 'Enter amounts, see the cost, join' },
  { id: 'c', label: 'C. One level', blurb: 'Balance, level slider, fees' },
  { id: 'd', label: 'D. iOS style', blurb: 'The flow from A with iOS components' },
  { id: 'e', label: 'E. One level, iOS', blurb: 'C with large controls and a bottom bar' },
  { id: 'f', label: 'F. Compact', blurb: 'Your tier and why, the next step, all rates' },
  { id: 'g', label: 'G. One level, iOS compact', blurb: 'E, smaller and with squarer corners' },
  { id: 'h', label: 'H. iOS, full flows', blurb: 'G with staking, deposits and explanations' },
  { id: 'all', label: 'Compare all', blurb: 'Side by side' },
] as const
type Version = (typeof VERSIONS)[number]['id']
const ARCHIVED: readonly Version[] = ['a', 'b', 'd', 'all']
const CURRENT = VERSIONS.filter((v) => !ARCHIVED.includes(v.id))
const ARCHIVE = VERSIONS.filter((v) => ARCHIVED.includes(v.id))

const params = new URLSearchParams(location.search)
const initialSheet = params.has('sheet') ? Number(params.get('sheet')) : null
const initialPreview = params.has('preview') ? Number(params.get('preview')) : null
const initialTab = (['fees', 'tiers', 'stake'] as const).find((t) => t === params.get('tab')) ?? ('fees' satisfies Tab)

export default function App() {
  const [version, setVersion] = useState<Version>(VERSIONS.find((v) => v.id === params.get('v'))?.id ?? CURRENT[0].id)
  const [archiveOpen, setArchiveOpen] = useState(ARCHIVED.includes(version))
  const [pid, setPid] = useState(params.get('p') ?? 'guest')
  const persona = PERSONAS.find((p) => p.id === pid) ?? PERSONAS[0]

  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('v', version)
    u.searchParams.set('p', pid)
    history.replaceState(null, '', u)
  }, [version, pid])

  const screens = {
    a: (
      <FeesScreen
        key={pid}
        account={persona.account}
        onConnect={() => setPid('trader')}
        initialTab={initialTab}
        initialSheet={initialSheet}
        initialPreview={initialPreview}
      />
    ),
    b: <Playground />,
    c: <Simple key={pid} account={persona.account} />,
    d: <Ios pid={pid} onPid={setPid} initialTab={initialTab} initialSheet={initialSheet} initialPreview={initialPreview} />,
    e: <SimpleIos key={pid} account={persona.account} pid={pid} onPid={setPid} />,
    g: <SimpleIos key={pid} dense account={persona.account} pid={pid} onPid={setPid} />,
    h: <FlowsIos key={pid} account={persona.account} pid={pid} onPid={setPid} />,
    f: <Compact key={pid} account={persona.account} pid={pid} />,
  }
  const shown = version === 'all' ? (['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const) : [version]

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-full bg-black md:flex md:h-auto md:min-h-full md:p-10">
        <div className="h-full md:m-auto md:flex md:h-auto md:items-center md:gap-14">
          <aside className="hidden w-[240px] shrink-0 space-y-6 md:block">
            <div>
              <Options title="Versions" items={CURRENT} value={version} onChange={setVersion} />
              <button
                onClick={() => setArchiveOpen((o) => !o)}
                aria-expanded={archiveOpen}
                className="mt-3 flex w-full items-center gap-1.5 text-[12px] text-muted hover:text-fg"
              >
                <svg viewBox="0 0 12 12" className={`size-3 transition-transform ${archiveOpen ? 'rotate-90' : ''}`} aria-hidden>
                  <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Archive ({ARCHIVE.length})
              </button>
              {archiveOpen && (
                <div className="pt-2">
                  <Options compact items={ARCHIVE} value={version} onChange={setVersion} />
                </div>
              )}
            </div>
            {version === 'b' ? (
              <p className="text-[12px] leading-[18px] text-muted">B always starts before joining.</p>
            ) : (
              <Options title="Example accounts" items={PERSONAS} value={pid} onChange={setPid} />
            )}
          </aside>
          {shown.map((v) => (
            <Phone key={v} home={v === 'h'} bleed={v === 'd' || v === 'e' || v === 'g' || v === 'h'} label={version === 'all' ? VERSIONS.find((x) => x.id === v)!.label : undefined}>
              {screens[v]}
            </Phone>
          ))}
        </div>
      </div>
    </MotionConfig>
  )
}

function Options<T extends string>(props: { title?: string; compact?: boolean; items: readonly { id: T; label: string; blurb: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <section>
      {props.title && <h2 className="pb-2 text-[14px] font-medium">{props.title}</h2>}
      <div className="divide-y divide-line overflow-hidden rounded border border-line bg-card">
        {props.items.map((i) => (
          <button
            key={i.id}
            onClick={() => props.onChange(i.id)}
            aria-pressed={i.id === props.value}
            title={props.compact ? i.blurb : undefined}
            className={`block w-full text-left ${props.compact ? 'px-3 py-1.5' : 'px-3 py-2.5'} ${i.id === props.value ? 'bg-secondary' : ''}`}
          >
            <span className={`block ${props.compact ? `text-[12px] ${i.id === props.value ? 'text-fg' : 'text-muted'}` : 'text-[14px]'}`}>{i.label}</span>
            {!props.compact && <span className="block text-[12px] text-muted">{i.blurb}</span>}
          </button>
        ))}
      </div>
    </section>
  )
}

/** `bleed` lets the screen run under the status bar. `home` draws the iPhone home indicator. */
function Phone({ label, bleed, home, children }: { label?: string; bleed?: boolean; home?: boolean; children: ReactNode }) {
  return (
    <div className="h-full shrink-0 md:h-auto">
      {label && <p className="hidden pb-5 text-center text-[14px] font-medium md:block">{label}</p>}
      <div className="relative h-dvh w-full overflow-hidden bg-bg md:h-[844px] md:w-[390px] md:rounded-[54px] md:shadow-[0_0_0_10px_#141414,0_0_0_11px_#2a2a2a] md:[--frame-top:50px] md:[--pad-bottom:20px]">
        <div className={`hidden h-[50px] items-end px-9 pb-1.5 text-[15px] font-semibold md:flex ${bleed ? 'pointer-events-none absolute inset-x-0 top-0 z-30' : ''}`} aria-hidden>
          9:41
          <span className="absolute left-1/2 top-3 h-[30px] w-[118px] -translate-x-1/2 rounded-full bg-black" />
        </div>
        <div className={bleed ? 'h-full' : 'h-full md:h-[calc(100%-50px)]'}>{children}</div>
        {home && <span className="pointer-events-none absolute bottom-2 left-1/2 z-50 hidden h-[5px] w-[139px] -translate-x-1/2 rounded-full bg-white/90 md:block" aria-hidden />}
      </div>
    </div>
  )
}
