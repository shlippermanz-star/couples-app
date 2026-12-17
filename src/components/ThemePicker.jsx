import { useEffect, useState } from 'react'
import { THEMES, applyTheme, savedTheme } from '../lib/themes'

// Lets you switch the whole app's colours. The choice is saved on this phone.
export default function ThemePicker({ compact = false }) {
  const [cur, setCur] = useState(savedTheme)
  useEffect(() => { const f = e => setCur(e.detail.id); addEventListener('theme', f); return () => removeEventListener('theme', f) }, [])
  return <div className={'themes' + (compact ? ' compact' : '')} role="radiogroup" aria-label="Colour scheme">
    {THEMES.map(t => <button key={t.id} role="radio" aria-checked={cur === t.id} aria-label={t.name} title={t.name} className={'sw' + (cur === t.id ? ' on' : '')} onClick={() => applyTheme(t.id)}>
      <span className="sw-chip" style={{ background: t.bg }}><i style={{ background: t.block }} /><i style={{ background: t.accent }} /><i style={{ background: t.soft }} /></span>
      {!compact && <span className="sw-name">{t.name}</span>}
    </button>)}
  </div>
}
