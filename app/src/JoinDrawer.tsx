import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Sign-up, following the options on Derive's live sign-in (email, Coinbase Wallet,
 * WalletConnect). Simulated: nothing typed here is sent or stored.
 */
export function JoinDrawer(props: { open: boolean; summary: ReactNode; onClose: () => void; onJoined: () => void; onDeposit?: () => void }) {
  const { open, onClose, onJoined, onDeposit } = props
  const dialog = useRef<HTMLDivElement>(null)
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    dialog.current?.focus({ preventScroll: true })
    return () => void requestAnimationFrame(() => opener?.focus({ preventScroll: true }))
  }, [open])

  const join = () => {
    setJoined(true)
    dialog.current?.focus({ preventScroll: true })
  }
  const close = () => (joined ? onJoined() : onClose())
  const wallet = 'h-12 w-full rounded border border-line px-3 text-left text-[14px] active:bg-secondary'

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="join" className="absolute inset-0 z-40">
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-title"
            tabIndex={-1}
            onKeyDown={(e) => e.key === 'Escape' && close()}
            className="drawer absolute inset-x-0 bottom-0 border-t border-line bg-card px-3 outline-none"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
          >
            <div className="flex h-14 items-center justify-between">
              <h2 id="join-title" className="text-[16px] font-medium">{joined ? 'Your account is ready' : 'Create your account'}</h2>
              <button onClick={close} aria-label="Close" className="-mr-3 grid size-11 place-items-center text-muted">
                <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mb-3 rounded border border-line px-3 py-2.5 text-[14px] leading-5">{props.summary}</div>
            {joined ? (
              <div className="space-y-2 pb-2">
                {onDeposit ? (
                  <button
                    onClick={() => {
                      onJoined()
                      onDeposit()
                    }}
                    className="h-11 w-full rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80"
                  >
                    Deposit
                  </button>
                ) : (
                  <a href="https://app.derive.xyz" target="_blank" rel="noreferrer" className="grid h-11 place-items-center rounded bg-primary text-[14px] font-medium text-on-primary active:opacity-80">
                    Deposit on Derive
                  </a>
                )}
                <button onClick={onJoined} className="h-11 w-full rounded border border-line text-[14px] font-medium active:bg-secondary">
                  See my fees
                </button>
              </div>
            ) : (
              <form
                className="space-y-2 pb-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  join()
                }}
              >
                <label htmlFor="join-email" className="block text-[12px] text-muted">Email, no wallet needed</label>
                <div className="flex gap-2">
                  <input
                    id="join-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@email.com"
                    className="h-12 min-w-0 flex-1 rounded border border-line bg-bg px-3 text-[16px] outline-none placeholder:text-muted focus:border-fg"
                  />
                  <button className="h-12 rounded bg-primary px-4 text-[14px] font-medium text-on-primary active:opacity-80">Continue</button>
                </div>
                <p className="py-1 text-center text-[12px] text-muted">or connect a wallet</p>
                <button type="button" className={wallet} onClick={join}>Coinbase Wallet</button>
                <button type="button" className={wallet} onClick={join}>WalletConnect</button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
