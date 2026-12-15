export const fmt = (d, o = { day: 'numeric', month: 'short' }) =>
  new Date(d + 'T12:00:00').toLocaleDateString('en-CA', o).toUpperCase()
export const daysSince = d => d ? Math.floor((Date.now() - new Date(d + 'T00:00:00')) / 864e5) : null
export const stars = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''
