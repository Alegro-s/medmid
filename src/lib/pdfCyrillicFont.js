const ROBOTO_TTF = '/fonts/roboto-cyrillic.ttf'
const ROBOTO_CDN =
  'https://cdn.jsdelivr.net/fontsource/fonts/roboto@5.0.8/cyrillic-400-normal.ttf'

const VFS_NAME = 'Roboto-Cyrillic.ttf'
const FONT_FAMILY = 'Roboto'

let fontBase64Promise = null

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function loadFontBase64() {
  if (!fontBase64Promise) {
    fontBase64Promise = fetch(ROBOTO_TTF)
      .then((res) => (res.ok ? res : fetch(ROBOTO_CDN)))
      .then((res) => {
        if (!res.ok) throw new Error(`font fetch ${res.status}`)
        return res.arrayBuffer()
      })
      .then(arrayBufferToBase64)
  }
  return fontBase64Promise
}

export async function applyCyrillicPdfFont(doc) {
  const list = doc.getFontList?.() || {}
  if (!list[FONT_FAMILY]) {
    const base64 = await loadFontBase64()
    doc.addFileToVFS(VFS_NAME, base64)
    doc.addFont(VFS_NAME, FONT_FAMILY, 'normal')
  }
  doc.setFont(FONT_FAMILY, 'normal')
}

export const PDF_TABLE_FONT = FONT_FAMILY
