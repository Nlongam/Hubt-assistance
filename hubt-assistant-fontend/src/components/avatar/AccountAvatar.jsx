import {useEffect,useState} from 'react'
import {useAvatar} from '../../context/AvatarContext'
import {avatarChoice,defaultIndex} from './avatarUtils'
import './Avatar.v52.css'

function photoUrl(src) {
  if (!src?.startsWith('/uploads/')) return src
  const base=import.meta.env.VITE_API_BASE_URL
  if (base && /^https?:\/\//i.test(base)) {
    try {return new URL(src,base).href}catch{/* same-origin fallback */}
  }
  return src
}
export function AvatarFace({choice,className='',label='Ảnh đại diện',fallbackIndex=0}) {
  const [failed,setFailed]=useState(false)
  useEffect(()=>setFailed(false),[choice?.src])
  const photo=choice?.kind==='photo'&&!failed
  const n=choice?.kind==='chibi'?choice.index:fallbackIndex
  const style=photo?undefined:{'--av52-pos':`${(n%4)*100/3}% ${Math.floor(n/4)*100/3}%`}
  return <span className={`hubt-avatar52 ${photo?'av52-photo':'av52-chibi'} ${className}`} style={style} role="img" aria-label={label}>
    {photo&&<img src={photoUrl(choice.src)} alt="" draggable="false" onError={()=>setFailed(true)}/>}
  </span>
}
export default function AccountAvatar({className=''}) {
  const {user,avatar}=useAvatar()
  return <AvatarFace className={className} choice={avatarChoice(avatar,user)} fallbackIndex={defaultIndex(user)} label={'Ảnh đại diện của '+(user?.fullName||'tài khoản')}/>
}
