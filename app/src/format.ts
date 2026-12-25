export function pct(n: number) {
  const abs = Math.abs(n)
  if (abs === 0) return '0%'
  return `${abs.toFixed(5).replace(/0+$/, '').replace(/\.$/, '')}%`
}

export function compact(n: number, digits = 1) {
  if (n >= 1e9) return `${trim((n / 1e9).toFixed(digits))}B`
  if (n >= 1e6) return `${trim((n / 1e6).toFixed(digits))}M`
  if (n >= 1e3) return `${trim((n / 1e3).toFixed(digits))}K`
  return trim(n.toFixed(0))
}

export function usd(n: number, digits = 1) {
  return `$${compact(n, digits)}`
}

/** Exact dollars: cents only below $100. */
export function money(n: number) {
  const d = Math.abs(n) < 100 && !Number.isInteger(n) ? 2 : 0
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d })
}

function trim(s: string) {
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s
}
