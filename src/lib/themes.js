// The colour schemes you can pick in Us > Colours (or from the menu).
// Each one fills the same set of colour slots, so every page works in every scheme.
//  bg: page background        panel: cards and inputs    ink: main text      muted: small text
//  soft: pale blocks/chips    accent: buttons, ticks     onAccent: text on buttons
//  block: the big header blocks  onBlock / blockMuted: text on those blocks
//  hi: highlighted text       line: borders
//  glob/land: globe on the page   dglob/dland/dpin: globe inside a header block
export const THEMES = [
  { id: 'sage', name: 'Sage classic', dark: false, bg: '#ECE7DA', panel: '#F7F4EC', ink: '#2B2F27', muted: '#6B6A5C', soft: '#CBD5C0', accent: '#2F3F31', onAccent: '#F7F4EC', block: '#2F3F31', onBlock: '#F7F4EC', blockMuted: '#CBD5C0', hi: '#4E6A4A', line: '#2B2F2730', glob: '#DCE3D2', land: '#A9A086', dglob: '#3A4C3C', dland: '#9FB295', dpin: '#E3D3AE' },
  { id: 'olive', name: 'Olive and linen', dark: false, bg: '#EFE9DC', panel: '#F9F5EB', ink: '#2E2C22', muted: '#6E6A58', soft: '#D8DABF', accent: '#3B4128', onAccent: '#F9F5EB', block: '#3B4128', onBlock: '#F9F5EB', blockMuted: '#D8DABF', hi: '#5E6638', line: '#2E2C2230', glob: '#E3E4D0', land: '#B3A47F', dglob: '#4A5134', dland: '#AAAF84', dpin: '#E8D2A6' },
  { id: 'euc', name: 'Eucalyptus and stone', dark: false, bg: '#E7E8E2', panel: '#F6F6F2', ink: '#222B27', muted: '#65706B', soft: '#CFDCD3', accent: '#23372F', onAccent: '#F6F6F2', block: '#23372F', onBlock: '#F6F6F2', blockMuted: '#CFDCD3', hi: '#4C6B5C', line: '#222B2730', glob: '#DCE5DF', land: '#A7AFA2', dglob: '#2F473D', dland: '#93AFA0', dpin: '#E6DCC6' },
  { id: 'walnut', name: 'Moss and walnut', dark: false, bg: '#E7DECB', panel: '#F4EEE1', ink: '#2A241C', muted: '#6F6352', soft: '#D2D3B6', accent: '#263326', onAccent: '#F4EEE1', block: '#263326', onBlock: '#F4EEE1', blockMuted: '#D2D3B6', hi: '#6B4A33', line: '#2A241C33', glob: '#DCDEC8', land: '#A88F6E', dglob: '#334433', dland: '#8FA078', dpin: '#D9B98A' },
  { id: 'airy', name: 'Pale sage', dark: false, bg: '#F5F3EC', panel: '#FDFCF8', ink: '#2F3A31', muted: '#7A8279', soft: '#E2E9DB', accent: '#4F6B52', onAccent: '#FDFCF8', block: '#DCE5D4', onBlock: '#2F3A31', blockMuted: '#5E7A5E', hi: '#4F6B52', line: '#2F3A3124', glob: '#E6ECE1', land: '#BCC6B1', dglob: '#CFDBC8', dland: '#93AA8C', dpin: '#4F6B52' },
  { id: 'blue', name: 'Tan and blue', dark: false, bg: '#EDE6DA', panel: '#F7F2EA', ink: '#1F2A3C', muted: '#626875', soft: '#D3DEEA', accent: '#1F2A3C', onAccent: '#F7F2EA', block: '#1F2A3C', onBlock: '#F1E9DC', blockMuted: '#AEB7C8', hi: '#2F5D94', line: '#1F2A3C33', glob: '#D3DEEA', land: '#C9B79A', dglob: '#283650', dland: '#8FB3D9', dpin: '#D9BF95' },
  { id: 'brick', name: 'Brick and cream', dark: false, bg: '#F1E7DE', panel: '#FAF3EC', ink: '#3A1A1A', muted: '#7E625B', soft: '#EBD6CC', accent: '#A63A2E', onAccent: '#FAF3EC', block: '#7A2A22', onBlock: '#FAF3EC', blockMuted: '#EBD6CC', hi: '#A63A2E', line: '#3A1A1A33', glob: '#EBD6CC', land: '#C9A08F', dglob: '#8E3A30', dland: '#D9A894', dpin: '#FAF3EC' },
  { id: 'forest', name: 'Sage at night', dark: true, bg: '#26302A', panel: '#303C34', ink: '#EDE6D8', muted: '#B3B8A6', soft: '#3A473B', accent: '#D6C49C', onAccent: '#26302A', block: '#1C241F', onBlock: '#EDE6D8', blockMuted: '#A9BFA0', hi: '#D6C49C', line: '#EDE6D833', glob: '#303C34', land: '#A9BFA0AA', dglob: '#2A352D', dland: '#8FA889', dpin: '#D6C49C' },
  { id: 'club', name: "Members' club", dark: true, bg: '#0F241D', panel: '#132E25', ink: '#EDE6D6', muted: '#8FA198', soft: '#1D3A30', accent: '#C9B27A', onAccent: '#0F241D', block: '#0A1A15', onBlock: '#EDE6D6', blockMuted: '#8FA198', hi: '#C9B27A', line: '#C9B27A55', glob: '#132E25', land: '#2F5246', dglob: '#132E25', dland: '#2F5246', dpin: '#C9B27A' },
  { id: 'navy', name: 'Midnight and sand', dark: true, bg: '#1F2A3C', panel: '#283650', ink: '#F1E9DC', muted: '#AEB7C8', soft: '#2F3E5C', accent: '#D9BF95', onAccent: '#1F2A3C', block: '#162030', onBlock: '#F1E9DC', blockMuted: '#AEB7C8', hi: '#D9BF95', line: '#F1E9DC33', glob: '#283650', land: '#D9BF9599', dglob: '#22304A', dland: '#8FB3D9', dpin: '#D9BF95' },
]
export const DEFAULT_THEME = 'sage'
const KEY = 'theme'
export const savedTheme = () => { try { return localStorage.getItem(KEY) || DEFAULT_THEME } catch { return DEFAULT_THEME } }
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0]

// Puts a scheme's colours onto the page as CSS variables (--bg, --ink, ...).
export function applyTheme(id, save = true) {
  const t = themeById(id), s = document.documentElement.style
  for (const [k, v] of Object.entries(t)) if (typeof v === 'string' && v.startsWith('#')) s.setProperty('--' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v)
  document.documentElement.dataset.dark = t.dark ? '1' : ''
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg)
  if (save) try { localStorage.setItem(KEY, t.id) } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent('theme', { detail: t }))
  return t
}
