// A pretend database that lives in the browser. Only used for local testing (VITE_MOCK=1).
const KEY = 'mockdb'
const uid = () => crypto.randomUUID()
const ME = 'u1'
const grad = (a, b, c) => { const cv = document.createElement('canvas'); cv.width = 600; cv.height = 450; const g = cv.getContext('2d')
  const gr = g.createRadialGradient(400, 100, 10, 300, 225, 500); gr.addColorStop(0, a); gr.addColorStop(.5, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, 600, 450); return cv.toDataURL('image/jpeg', .8) }
function seed() {
  const files = {}, photos = [], d = new Date(), y = d.getFullYear(), md = d.toISOString().slice(5, 10)
  const pal = [['#f3c9a0', '#c9766a', '#4b3350'], ['#dfe6e3', '#8fb8cc', '#9e8660'], ['#c9c08a', '#55704a', '#1f2f26'], ['#f0c7cf', '#9c5470', '#3a1f33'], ['#b9c6e6', '#4b5e9c', '#141a33'], ['#f2d3a0', '#c08350', '#4a2a1e']]
  const mk = (i, entry_id, taken_on, lat, lng) => { const path = `p${photos.length}.jpg`; files[path] = grad(...pal[i % 6]); photos.push({ id: uid(), path, entry_id, taken_on, lat, lng, created_by: ME, created_at: taken_on + 'T12:00:00Z' }) }
  const e1 = uid(), e2 = uid(), e3 = uid(), e4 = uid()
  const entries = [
    { id: e1, kind: 'date', title: 'Sunset skate on the canal', happened_on: `${y}-12-12`, place: 'Rideau Canal', notes: 'You fell twice and laughed both times. Beavertails after.', rating: 5, cost: 25, created_by: ME },
    { id: e2, kind: 'date', title: 'Ramen and the bookshop', happened_on: `${y}-12-04`, place: 'ByWard Market', rating: 4, created_by: 'u2' },
    { id: e3, kind: 'memory', title: 'The quiet beach in Cancún', happened_on: `${y}-11-28`, place: 'Cancún, Mexico', notes: 'Found the beach past the hotels. Best snorkel ever.', created_by: ME },
    { id: e4, kind: 'memory', title: 'First Christmas market', happened_on: `${y - 1}-${md}`, place: 'Ottawa', created_by: 'u2' }]
  mk(0, e1, `${y}-12-12`, 45.42, -75.69); mk(4, e1, `${y}-12-12`, 45.42, -75.69); mk(1, e3, `${y}-11-28`, 21.16, -86.85); mk(1, e3, `${y}-11-28`, 21.16, -86.85)
  mk(3, e4, `${y - 1}-${md}`, 45.42, -75.7); mk(5, e4, `${y - 1}-${md}`, 45.42, -75.7); mk(2, null, `${y - 2}-${md}`, 38.72, -9.14); mk(5, null, `${y}-06-10`, 38.72, -9.14)
  return { files, tables: {
    members: [{ user_id: ME, display_name: 'Sam' }, { user_id: 'u2', display_name: 'Alex' }],
    settings: [{ id: 1, together_since: `${y - 2}-09-24`, app_title: 'S · A' }],
    entries: entries.map(e => ({ created_at: e.happened_on + 'T12:00:00Z', ...e })), photos,
    bucket_items: [
      { id: uid(), title: 'See the northern lights', category: 'Travel', target: 'Yukon or Iceland · 2027', created_at: '1' },
      { id: uid(), title: 'The Cabot Trail by car', category: 'Adventure', target: 'Summer 2027', created_at: '2' },
      { id: uid(), title: 'Omakase, counter seats', category: 'Food', target: 'For the anniversary', created_at: '3' },
      { id: uid(), title: 'Snorkel in Mexico', category: 'Travel', done_on: `${y}-11-28`, entry_id: e3, created_at: '4' }],
    countdowns: [{ id: uid(), title: 'Lisbon again', on_date: `${y + 1}-01-08`, created_by: ME, created_at: '1' }],
    notes: [{ id: uid(), body: 'Thank you for tonight. I love the way you laugh when you fall over.', from_user: 'u2', opened_at: null, created_at: new Date().toISOString() }],
    goals: [{ id: uid(), title: 'Japan fund', current_value: 2400, target_value: 6000, unit: '$', created_at: '1' },
      { id: uid(), title: 'A new restaurant every month', current_value: 11, target_value: 12, unit: null, created_at: '2' }] } }
}
export function createMock() {
const empty = () => ({ files: {}, tables: { members: [{ user_id: ME, display_name: null }, { user_id: 'u2', display_name: null }], settings: [{ id: 1, together_since: null, app_title: null }],
  entries: [], photos: [], bucket_items: [], countdowns: [], notes: [], goals: [] } })
// Open the app with ?fresh once to test what a brand-new, empty app looks like.
if (location.search.includes('fresh')) localStorage.removeItem(KEY)
const db = JSON.parse(localStorage.getItem(KEY) || 'null') || (location.search.includes('fresh') ? empty() : seed())
const save = () => localStorage.setItem(KEY, JSON.stringify(db))
save()

class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select' }
  select(cols = '*') { this.cols = cols; if (this.op === 'select') this.op = 'select'; else this.ret = true; return this }
  insert(v) { this.op = 'insert'; this.v = v; return this }
  upsert(v) { this.op = 'insert'; this.v = v; return this }
  update(v) { this.op = 'update'; this.v = v; return this }
  delete() { this.op = 'delete'; return this }
  eq(k, v) { this.f.push(r => r[k] === v); return this }
  neq(k, v) { this.f.push(r => r[k] !== v); return this }
  is(k, v) { this.f.push(r => (r[k] ?? null) === v); return this }
  gte(k, v) { this.f.push(r => r[k] >= v); return this }
  not(k, _is, v) { this.f.push(r => r[k] !== v && r[k] !== undefined); return this }
  order(k, o = {}) { this.o = [k, o.ascending !== false]; return this }
  limit(n) { this.l = n; return this }
  single() { this.one = true; return this }
  then(res, rej) { return Promise.resolve(this.run()).then(res, rej) }
  run() {
    const rows = db.tables[this.t] ||= []
    const match = r => this.f.every(fn => fn(r))
    let out
    if (this.op === 'insert') { const arr = [].concat(this.v).map(v => ({ id: uid(), created_at: new Date().toISOString(), created_by: ME, ...v })); rows.push(...arr); out = arr }
    else if (this.op === 'update') { out = rows.filter(match); out.forEach(r => Object.assign(r, this.v)) }
    else if (this.op === 'delete') { out = rows.filter(match); db.tables[this.t] = rows.filter(r => !match(r)) }
    else {
      out = rows.filter(match).map(r => ({ ...r }))
      if (this.cols?.includes('photos(')) out.forEach(r => r.photos = db.tables.photos.filter(p => p.entry_id === r.id).map(p => ({ ...p })))
      if (this.o) { const [k, asc] = this.o; out.sort((a, b) => ((a[k] ?? '') > (b[k] ?? '') ? 1 : -1) * (asc ? 1 : -1)) }
      if (this.l) out = out.slice(0, this.l)
    }
    save()
    return { data: this.one ? out[0] ?? null : out, error: null }
  }
}
const session = { user: { id: ME, email: 'sam@example.com' } }
let authed = !!localStorage.getItem('mockauth'); const subs = []
return {
  from: t => new Q(t),
  channel: () => { const ch = { on: () => ch, subscribe: () => ch }; return ch },
  removeChannel: () => {},
  auth: {
    getSession: async () => ({ data: { session: authed ? session : null } }),
    onAuthStateChange: cb => { subs.push(cb); return { data: { subscription: { unsubscribe() {} } } } },
    signInWithPassword: async () => { authed = true; localStorage.setItem('mockauth', '1'); subs.forEach(cb => cb('SIGNED_IN', session)); return { error: null } },
    signOut: async () => { authed = false; localStorage.removeItem('mockauth'); subs.forEach(cb => cb('SIGNED_OUT', null)) },
  },
  storage: { from: () => ({
    upload: async (path, blob) => { db.files[path] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob) }); save(); return { error: null } },
    createSignedUrls: async paths => ({ data: paths.map(p => ({ path: p, signedUrl: db.files[p] })) }),
    remove: async paths => { paths.forEach(p => delete db.files[p]); save(); return { error: null } },
  }) },
}
}
