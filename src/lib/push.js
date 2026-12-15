import { supabase } from './supabase'

// Public half of the notification keys (safe to share; the private half stays in the database).
const VAPID = 'BHN7RoaYc2fHU-8DIElY1cqp0mbHkJU-ru_aW-gg3qive_dcXcXpTmUjfLA_uKj5szl-NdNLHOONbcpx2TRkE_o'
const toBytes = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)) }

// iPhones only allow notifications for web apps added to the Home Screen (iOS 16.4+).
export function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    const ios = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
    return ios && !installed ? 'install-first' : 'unsupported'
  }
  return Notification.permission // 'default' | 'granted' | 'denied'
}

export async function turnOnPush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return perm
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID) })
  const j = sub.toJSON()
  const { error } = await supabase.from('push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth })
  if (error) throw error
  return 'granted'
}
