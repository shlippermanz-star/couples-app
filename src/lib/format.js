export const CATEGORIES = ['Travel', 'Food', 'Adventure', 'Cozy', 'Learn']
// Plain dates (YYYY-MM-DD) are shown as-is; full timestamps are converted to your time zone first.
export const fmt = (d, o = { day: 'numeric', month: 'short' }) =>
  new Date(d.length > 10 ? d : d + 'T12:00:00').toLocaleDateString('en-CA', o).toUpperCase()
export const daysSince = d => d ? Math.floor((Date.now() - new Date(d + 'T00:00:00')) / 864e5) : null
export const stars = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''
// Dates in your own time zone (not UTC), as YYYY-MM-DD.
export const localDay = (d = new Date()) => d.toLocaleDateString('en-CA')
export const todayMD = () => localDay().slice(5)
// The next round-number day count worth celebrating.
export function nextMilestone(days) {
  if (days == null) return null
  const marks = [100, 365, 500, 730, 1000, 1095, 1461, 1500, 1826, 2000, 2500, 3000]
  const m = marks.find(x => x > days) ?? Math.ceil((days + 1) / 1000) * 1000
  const label = m % 365 === 0 ? `${m / 365} years` : m === 1461 ? '4 years' : m === 1826 ? '5 years' : `${m.toLocaleString()} days`
  return { label, in: m - days }
}
