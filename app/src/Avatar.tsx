/** Example names and colours, by example account. The real app would use the profile people set. */
const PROFILES: Record<string, { name: string; colors: [string, string, string] }> = {
  guest: { name: 'New account', colors: ['#3b3b3b', '#8a8a8a', '#d4d4d4'] },
  newcomer: { name: 'firstlight', colors: ['#12302b', '#13ee9a', '#d9f99d'] },
  trader: { name: 'nightdesk', colors: ['#1b1b4b', '#6d7bff', '#f0abfc'] },
  owner: { name: 'longhold', colors: ['#4a1d0c', '#fa8840', '#fde68a'] },
  whale: { name: 'bookside', colors: ['#0c2f4a', '#38bdf8', '#fafafa'] },
}
export const profile = (pid: string) => PROFILES[pid] ?? PROFILES.guest

export function Avatar({ pid, size }: { pid: string; size: number }) {
  const [back, mid, front] = profile(pid).colors
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="shrink-0" style={{ borderRadius: '50%' }} aria-hidden>
      <rect width="40" height="40" fill={back} />
      <circle cx="28" cy="30" r="17" fill={mid} />
      <circle cx="13" cy="14" r="7" fill={front} />
    </svg>
  )
}
