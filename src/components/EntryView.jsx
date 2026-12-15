import { useEffect, useState } from 'react'
import { supabase, photoUrls } from '../lib/supabase'
import { fmt, stars } from '../lib/format'
import { useApp } from '../App'
import { Carousel, Confirm } from './ui'

// Full-screen view of one date or memory: swipe through its photos, then edit or delete it.
export default function EntryView({ id, onClose }) {
  const { openAdd, changed, version } = useApp()
  const [e, setE] = useState(null), [urls, setUrls] = useState([]), [ask, setAsk] = useState(false), [closing, setClosing] = useState(false)
  useEffect(() => { (async () => {
    const { data } = await supabase.from('entries').select('*,photos(path)').eq('id', id).single()
    if (!data) return onClose()
    setE(data); const u = await photoUrls(data.photos.map(p => p.path)); setUrls(data.photos.map(p => u[p.path]).filter(Boolean))
  })() }, [id, version, onClose])
  const close = () => { setClosing(true); setTimeout(onClose, 260) }
  async function remove() {
    const paths = e.photos.map(p => p.path)
    if (paths.length) await supabase.storage.from('photos').remove(paths)
    await supabase.from('photos').delete().eq('entry_id', e.id)
    await supabase.from('entries').delete().eq('id', e.id)
    onClose(); changed('Removed')
  }
  if (!e) return <div className="viewer" />
  return (
    <div className={'viewer' + (closing ? ' out' : '')}>
      <button className="x" aria-label="Close" onClick={close}>×</button>
      {urls.length ? <Carousel urls={urls} /> : <div className="noimg"><span className="mono">{e.kind === 'date' ? 'Date' : 'Memory'}</span></div>}
      <div className="vbody">
        <small>{fmt(e.happened_on, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small>
        <h1>{e.title}</h1>
        <div className="vmeta">{e.place && <span>{e.place}</span>}{e.rating && <b>{stars(e.rating)}</b>}{e.cost && <span>${e.cost}</span>}</div>
        {e.notes && <p className="vnotes">{e.notes}</p>}
        <div className="two vact"><button className="btn ghost" onClick={() => openAdd({ entry: e })}>Edit or add photos</button>
          <button className="btn ghost" onClick={() => setAsk(true)}>Delete</button></div>
      </div>
      {ask && <Confirm text={`Delete “${e.title}” and its ${e.photos.length} photo${e.photos.length === 1 ? '' : 's'}? This can’t be undone.`} yes="Delete" onYes={remove} onNo={() => setAsk(false)} />}
    </div>
  )
}
