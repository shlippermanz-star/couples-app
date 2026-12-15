import imageCompression from 'browser-image-compression'
import exifr from 'exifr'
import { supabase } from './supabase'

// Shrinks a photo to ~300 KB, reads where and when it was taken, then stores it.
// iPhones often remove the date and location when a browser uploads a photo, so the memory's own day is the backup.
export async function uploadPhoto(file, entryId, fallbackDay) {
  let gps = null, taken = null
  try { gps = await exifr.gps(file) } catch { /* photo has no location */ }
  try { taken = (await exifr.parse(file, ['DateTimeOriginal']))?.DateTimeOriginal } catch { /* no date */ }
  const small = await imageCompression(file, { maxSizeMB: 0.3, maxWidthOrHeight: 1800, useWebWorker: true, fileType: 'image/jpeg' })
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from('photos').upload(path, small, { contentType: 'image/jpeg' })
  if (error) throw error
  const row = { path, entry_id: entryId ?? null, lat: gps?.latitude ?? null, lng: gps?.longitude ?? null,
    taken_on: taken ? new Date(taken).toLocaleDateString('en-CA') : fallbackDay || (file.lastModified ? new Date(file.lastModified).toLocaleDateString('en-CA') : null) }
  const { error: e2 } = await supabase.from('photos').insert(row)
  if (e2) throw e2
  return row
}
