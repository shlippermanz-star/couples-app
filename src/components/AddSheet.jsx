import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { uploadPhoto } from '../lib/upload'
import { CATEGORIES } from '../pages/Plans'

const KINDS = [['date', 'A date'], ['memory', 'A memory'], ['photos', 'Just photos'], ['bucket', 'Bucket list idea'], ['goal', 'A goal']]

export default function AddSheet({ onClose }) {
  const [kind, setKind] = useState('date')
  const [f, setF] = useState({ happened_on: new Date().toISOString().slice(0, 10), category: 'Travel', unit: '' })
  const [files, setFiles] = useState([]), [busy, setBusy] = useState(''), [error, setError] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault(); setError('')
    try {
      if (kind === 'date' || kind === 'memory') {
        setBusy('Saving')
        const { data, error } = await supabase.from('entries').insert({ kind, title: f.title, happened_on: f.happened_on,
          place: f.place || null, notes: f.notes || null, rating: f.rating ? +f.rating : null, cost: f.cost ? +f.cost : null }).select().single()
        if (error) throw error
        for (const [i, file] of files.entries()) { setBusy(`Uploading photo ${i + 1} of ${files.length}`); await uploadPhoto(file, data.id) }
      } else if (kind === 'photos') {
        for (const [i, file] of files.entries()) { setBusy(`Uploading photo ${i + 1} of ${files.length}`); await uploadPhoto(file) }
      } else if (kind === 'bucket') {
        setBusy('Saving'); const { error } = await supabase.from('bucket_items').insert({ title: f.title, category: f.category, target: f.target || null }); if (error) throw error
      } else {
        setBusy('Saving'); const { error } = await supabase.from('goals').insert({ title: f.title, target_value: +f.target_value || 1, unit: f.unit || null }); if (error) throw error
      }
      onClose(true)
    } catch (err) { setError(`Couldn’t save: ${err.message}. Check your connection and try again.`); setBusy('') }
  }

  const entry = kind === 'date' || kind === 'memory'
  return (
    <div className="sheet-bg" onClick={() => onClose(false)}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={save}>
        <div className="grab" />
        <div className="chips wrap">{KINDS.map(([k, l]) => <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}</div>
        {kind !== 'photos' && <label>{kind === 'goal' ? 'Goal' : kind === 'bucket' ? 'What do you want to do?' : 'Title'}<input required value={f.title || ''} onChange={set('title')} /></label>}
        {entry && <>
          <div className="two"><label>Day<input type="date" required value={f.happened_on} onChange={set('happened_on')} /></label>
            <label>Place<input value={f.place || ''} onChange={set('place')} placeholder="Rideau Canal" /></label></div>
          {kind === 'date' && <div className="two"><label>Rating<select value={f.rating || ''} onChange={set('rating')}><option value="">None</option>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
            <label>Cost ($)<input inputMode="decimal" value={f.cost || ''} onChange={set('cost')} /></label></div>}
          <label>Notes<textarea rows={3} value={f.notes || ''} onChange={set('notes')} /></label>
        </>}
        {(entry || kind === 'photos') && <label className="file">{files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} chosen` : 'Add photos'}
          <input type="file" accept="image/*" multiple onChange={e => setFiles([...e.target.files])} required={kind === 'photos'} /></label>}
        {kind === 'bucket' && <div className="two"><label>Category<select value={f.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>When / where<input value={f.target || ''} onChange={set('target')} placeholder="Summer 2027" /></label></div>}
        {kind === 'goal' && <div className="two"><label>Target<input inputMode="decimal" required value={f.target_value || ''} onChange={set('target_value')} placeholder="6000" /></label>
          <label>Unit<select value={f.unit} onChange={set('unit')}><option value="">Count</option><option value="$">Dollars</option></select></label></div>}
        {error && <p className="err">{error}</p>}
        <button className="btn" disabled={!!busy}>{busy || 'Save'}</button>
      </form>
    </div>
  )
}
