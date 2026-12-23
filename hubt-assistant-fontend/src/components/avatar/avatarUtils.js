export const AVATAR_COUNT = 16
export function defaultIndex(user) {
  // Stable pseudo-random selection for each account on all devices.
  const seed = String(user?.userId ?? user?.id ?? user?.email ?? 'hubt')
  let hash = 2166136261
  for (let i=0; i<seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619)
  return (hash >>> 0) % AVATAR_COUNT
}
export function avatarChoice(value, user) {
  if (typeof value === 'string') {
    const m = /^chibi:(\d{1,2})$/.exec(value)
    if (m && Number(m[1]) < AVATAR_COUNT) return {kind:'chibi', index:Number(m[1])}
    if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) && value.length < 1500000)
      return {kind:'photo', src:value}
    if (/^\/uploads\/avatars\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(value))
      return {kind:'photo', src:value}
  }
  return {kind:'chibi', index:defaultIndex(user)}
}
export function randomOther(current, random=Math.random) {
  const n = Math.floor(random() * (AVATAR_COUNT-1))
  return n >= current ? n+1 : n
}
export async function preparePhoto(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type))
    throw new Error('Vui lòng chọn ảnh JPG, PNG hoặc WEBP.')
  if (file.size > 5*1024*1024) throw new Error('Ảnh tối đa 5 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const w=image.naturalWidth, h=image.naturalHeight
    if (!w || !h || w*h > 40000000) throw new Error('Ảnh quá lớn hoặc không hợp lệ.')
    const canvas=document.createElement('canvas')
    canvas.width=384;canvas.height=384
    const ctx=canvas.getContext('2d')
    if (!ctx) throw new Error('Trình duyệt không thể xử lý ảnh.')
    ctx.fillStyle='#fff';ctx.fillRect(0,0,384,384)
    const side=Math.min(w,h)
    ctx.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,384,384)
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Không thể nén ảnh.')),'image/jpeg',0.9))
    return {blob, preview:canvas.toDataURL('image/jpeg',0.9)}
  } catch (e) {
    throw new Error(e?.message || 'Không đọc được ảnh.')
  } finally {URL.revokeObjectURL(url)}
}
