import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { CATEGORIES, localDay } from '../lib/format'
import PlaceInput from './PlaceInput'

const KINDS = [['date', 'A date'], ['memory', 'A memory'], ['photos', 'Photos'], ['bucket', 'Bucket list'], ['goal', 'A goal'], ['countdown', 'Countdown'], ['note', 'Love note']]
const today = () => localDay()

// One sheet for adding everything. Pass `entry` to edit a date/memory, or `bucket` to turn a ticked-off idea into a memory.
export default function AddSheet({ kind: startKind, entry, bucket, title: startTitle, day, onClose }) {
  const [kind, setKind] = useState(entry?.kind || startKind || 'date')
  const [f, setF] = useState(entry ? { ...entry, rating: entry.rating ?? '', cost: entry.cost ?? '' }
    : { happened_on: day || today(), on_date: day, category: 'Travel', unit: '', title: bucket?.title || startTitle || '' })
  const [files, setFiles] = useState([]), [busy, setBusy] = useState(''), [error, setError] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const editing = !!entry

  async function save(e) {
    e.preventDefault(); setError('')
    try {
      // The photo tools are only downloaded when you actually save photos.
      const { uploadPhoto } = files.length ? await import('../lib/upload') : {}
      let msg = 'Saved'
      if (kind === 'date' || kind === 'memory') {
        setBusy('Saving')
        const row = { kind, title: f.title, happened_on: f.happened_on, place: f.place || null, lat: f.lat ?? null, lng: f.lng ?? null, notes: f.notes || null,
          rating: f.rating ? +f.rating : null, cost: f.cost ? +f.cost : null }
        const q = editing ? supabase.from('entries').update(row).eq('id', entry.id).select().single()
          : supabase.from('entries').insert(row).select().single()
        const { data, error } = await q; if (error) throw error
        const id = editing ? entry.id : data.id
        for (const [i, file] of files.entries()) { setBusy(`Uploading photo ${i + 1} of ${files.length}`); await uploadPhoto(file, id, f.happened_on) }
        if (bucket) await supabase.from('bucket_items').update({ done_on: f.happened_on, entry_id: id }).eq('id', bucket.id)
        msg = editing ? 'Changes saved' : kind === 'date' ? 'Date added to the book' : 'Memory kept'
      } else if (kind === 'photos') {
        for (const [i, file] of files.entries()) { setBusy(`Uploading photo ${i + 1} of ${files.length}`); await uploadPhoto(file) }
        msg = `${files.length} photo${files.length > 1 ? 's' : ''} added`
      } else if (kind === 'bucket') {
        setBusy('Saving'); const { error } = await supabase.from('bucket_items').insert({ title: f.title, category: f.category, target: f.target || null }); if (error) throw error
        msg = 'Added to someday'
      } else if (kind === 'countdown') {
        setBusy('Saving'); const { error } = await supabase.from('countdowns').insert({ title: f.title, on_date: f.on_date }); if (error) throw error
        msg = 'Counting down'
      } else if (kind === 'note') {
        setBusy('Sealing'); const { error } = await supabase.from('notes').insert({ body: f.body }); if (error) throw error
        msg = 'Note sealed and sent'
      } else {
        setBusy('Saving'); const { error } = await supabase.from('goals').insert({ title: f.title, target_value: +f.target_value || 1, unit: f.unit || null }); if (error) throw error
        msg = 'Goal set'
      }
      onClose(msg)
    } catch (err) { setError(`Couldn’t save: ${err.message}. Check your connection and try again.`); setBusy('') }
  }

  const isEntry = kind === 'date' || kind === 'memory'
  return (
    <div className="sheet-bg" onClick={() => onClose()}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={save}>
        <div className="grab" />
        <h2 className="sheet-title">{editing ? 'Edit' : bucket ? 'Make it a memory' : 'Add to the book'}</h2>
        {!editing && !bucket && <div className="chips wrap">{KINDS.map(([k, l]) =>
          <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}</div>}
        {kind !== 'photos' && kind !== 'note' && <label>{kind === 'countdown' ? 'What are you looking forward to?' : kind === 'goal' ? 'Goal' : kind === 'bucket' ? 'What do you want to do?' : 'Title'}
          <input required value={f.title || ''} onChange={set('title')} placeholder={kind === 'date' ? 'Sunset skate on the canal' : ''} /></label>}
        {isEntry && <>
          <div className="two"><label>Day<input type="date" required value={f.happened_on} onChange={set('happened_on')} /></label>
            <label>Place<PlaceInput value={f.place} lat={f.lat} onChange={v => setF(o => ({ ...o, ...v }))} /></label></div>
          {kind === 'date' && <div className="two">
            <div className="field"><span>Rating</span><div className="stars-pick" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map(n =>
              <button type="button" key={n} className={n <= f.rating ? 'on' : ''} aria-label={`${n} stars`} onClick={() => setF({ ...f, rating: f.rating == n ? '' : n })}>★</button>)}</div></div>
            <label>Cost ($)<input inputMode="decimal" value={f.cost || ''} onChange={set('cost')} /></label></div>}
          <label>Notes<textarea rows={3} value={f.notes || ''} onChange={set('notes')} placeholder="What made it special?" /></label>
        </>}
        {(isEntry || kind === 'photos') && <label className="file">
          {files.length ? <span className="thumbs">{files.slice(0, 6).map(fl => <img key={fl.name + fl.size} src={URL.createObjectURL(fl)} alt="" />)}{files.length > 6 && <b>+{files.length - 6}</b>}</span>
            : editing ? 'Add more photos' : 'Add photos'}
          <input type="file" accept="image/*" multiple onChange={e => setFiles([...e.target.files])} required={kind === 'photos'} /></label>}
        {kind === 'bucket' && <div className="two"><label>Category<select value={f.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>When or where<input value={f.target || ''} onChange={set('target')} placeholder="Summer 2027" /></label></div>}
        {kind === 'goal' && <div className="two"><label>Target<input inputMode="decimal" required value={f.target_value || ''} onChange={set('target_value')} placeholder="6000" /></label>
          <label>Measured in<select value={f.unit} onChange={set('unit')}><option value="">Times</option><option value="$">Dollars</option></select></label></div>}
        {kind === 'countdown' && <label>Date<input type="date" required value={f.on_date || ''} onChange={set('on_date')} /></label>}
        {kind === 'note' && <label>A note for them<textarea rows={5} required value={f.body || ''} onChange={set('body')} placeholder="They’ll see a sealed envelope next time they open the app." /></label>}
        {error && <p className="err">{error}</p>}
        <button className="btn" disabled={!!busy}>{busy || 'Save'}</button>
      </form>
    </div>
  )
}
