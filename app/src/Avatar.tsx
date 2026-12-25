import { profile } from './profiles'

export function Avatar({ pid, size }: { pid: string; size: number }) {
  const { photo } = profile(pid)
  return (
    <span className="relative block shrink-0 overflow-hidden bg-[#3a3a3a]" style={{ width: size, height: size, borderRadius: '50%' }} aria-hidden>
      {photo ? (
        <img src={photo} alt="" width={size} height={size} className="size-full object-cover" />
      ) : (
        <svg viewBox="0 0 40 40" className="size-full" fill="#a3a3a3">
          <circle cx="20" cy="15.5" r="6.5" />
          <path d="M6.5 36c0-7.5 6-11 13.5-11s13.5 3.5 13.5 11v4h-27z" />
        </svg>
      )}
      {/* Keeps dark photos from melting into the dark background */}
      <span className="absolute inset-0 ring-1 ring-inset ring-white/15" style={{ borderRadius: '50%' }} />
    </span>
  )
}
