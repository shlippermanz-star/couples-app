import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { fmt } from '../lib/format'

// A sealed note from the other person. Tap the wax seal to open it.
export default function Envelope({ note, from, onDone }) {
  const [open, setOpen] = useState(false)
  async function reveal() { setOpen(true); await supabase.from('notes').update({ opened_at: new Date().toISOString() }).eq('id', note.id) }
  return (
    <div className="sheet-bg center-bg" onClick={() => open && onDone()}>
      <div className={'env' + (open ? ' open' : '')} onClick={e => e.stopPropagation()}>
        <div className="env-back" />
        <div className="letter"><small>From {from} · {fmt(note.created_at)}</small><p>{note.body}</p>
          <button className="btn ghost sm" onClick={onDone}>Keep it</button></div>
        <div className="env-front" />
        <div className="flap" />
        {!open && <button className="wax" onClick={reveal} aria-label="Open the note"><span>S·A</span></button>}
      </div>
      {!open && <p className="env-hint">A note from {from}. Tap the seal.</p>}
    </div>
  )
}
