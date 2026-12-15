import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import { supabase, photoUrls } from '../lib/supabase'

// Photos are placed using the location your iPhone saved inside each photo.
export default function Atlas() {
  const [pins, setPins] = useState([]), [urls, setUrls] = useState({})
  useEffect(() => { (async () => {
    const { data } = await supabase.from('photos').select('path,lat,lng,taken_on').not('lat', 'is', null)
    setPins(data || []); setUrls(await photoUrls((data || []).map(p => p.path)))
  })() }, [])
  const icon = p => L.divIcon({ className: 'pin', html: urls[p.path] ? `<img src="${urls[p.path]}"/>` : '', iconSize: [52, 52] })
  return (
    <div className="page atlas">
      <div className="crest floating"><div className="mono sm">Atlas</div><small>{pins.length} photos placed</small></div>
      <MapContainer center={pins[0] ? [pins[0].lat, pins[0].lng] : [45.42, -75.69]} zoom={pins.length ? 4 : 3} zoomControl={false} className="map">
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap, &copy; CARTO" />
        {pins.map(p => <Marker key={p.path} position={[p.lat, p.lng]} icon={icon(p)}>
          <Popup>{urls[p.path] && <img className="pop" src={urls[p.path]} alt="" />}<div>{p.taken_on}</div></Popup></Marker>)}
      </MapContainer>
      {!pins.length && <p className="emptyline over">Add photos taken on your iPhone and they’ll pin themselves where you took them.</p>}
    </div>
  )
}
