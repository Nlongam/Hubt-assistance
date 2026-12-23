import {useEffect,useRef,useState} from 'react'
import {Camera,Check,ImagePlus,Shuffle,RotateCcw,X,Loader2} from 'lucide-react'
import {useAvatar} from '../../context/AvatarContext'
import AccountAvatar,{AvatarFace} from './AccountAvatar'
import {AVATAR_COUNT,avatarChoice,defaultIndex,preparePhoto,randomOther} from './avatarUtils'

export function ProfileAvatarCard(){
  const {openEditor}=useAvatar()
  return <div className="av53-profile-heading">
    <button type="button" className="av53-avatar-button" onClick={openEditor} aria-label="Đổi ảnh đại diện">
      <AccountAvatar/><span className="av52-camera"><Camera size={12}/></span>
    </button>
    <div className="av53-profile-copy">
      <h2>Hồ sơ của bạn</h2>
      <button type="button" className="av53-edit-link" onClick={openEditor}>Đổi ảnh đại diện</button>
    </div>
  </div>
}

export default function AvatarEditor(){
  const {dialogOpen,closeEditor,avatar,user,loading,error,refresh,save,key}=useAvatar()
  return dialogOpen&&<AvatarDialog key={key} {...{closeEditor,avatar,user,loading,error,refresh,save}}/>
}
function AvatarDialog({closeEditor,avatar,user,loading,error,refresh,save}){
  const dialog=useRef(null), file=useRef(null), processing=useRef(0), closeButton=useRef(null)
  const [selected,setSelected]=useState(null),[message,setMessage]=useState(''),[working,setWorking]=useState(false),[saving,setSaving]=useState(false)
  const original=avatarChoice(avatar,user)
  const visible=selected?.kind==='photo'?{kind:'photo',src:selected.preview}:selected?.kind==='default'?{kind:'chibi',index:defaultIndex(user)}:selected||original
  const busy=working||saving||loading
  useEffect(()=>{
    const element=dialog.current,previous=document.activeElement
    element.showModal();closeButton.current?.focus()
    return()=>{++processing.current;if(element.open)element.close();if(previous?.isConnected)previous.focus()}
  },[])
  function choose(next){++processing.current;setWorking(false);setMessage('');setSelected(next)}
  async function chooseFile(event){
    const selectedFile=event.target.files?.[0]
    event.target.value=''
    if (!selectedFile) return
    const id=++processing.current
    setWorking(true);setMessage('')
    try{
      const p=await preparePhoto(selectedFile)
      if(id===processing.current)setSelected({kind:'photo',...p})
    }catch(e){if(id===processing.current)setMessage(e.message||'Không đọc được ảnh.')}
    finally{if(id===processing.current)setWorking(false)}
  }
  async function confirm(){
    if(!selected||busy)return
    setSaving(true);setMessage('')
    try{await save(selected);closeEditor()}
    catch(e){setMessage(e?.response?.data?.message||'Không lưu được avatar. Hãy kiểm tra kết nối backend và thử lại.')}
    finally{setSaving(false)}
  }
  return <dialog ref={dialog} className="av52-dialog" aria-labelledby="av52-title" onCancel={e=>{e.preventDefault();if(!saving)closeEditor()}} onClick={e=>{if(e.target===dialog.current&&!saving)closeEditor()}}>
    <div className="av52-dialog-body">
      <div className="av52-dialog-head"><div><h2 id="av52-title">Ảnh đại diện</h2><p>Chọn một nhân vật chibi hoặc tải ảnh riêng của bạn.</p></div><button ref={closeButton} aria-label="Đóng" type="button" className="av52-close" disabled={saving} onClick={closeEditor}><X size={22}/></button></div>
      <div className="av52-preview-row">
        <AvatarFace choice={visible} className="av52-preview-face" label="Xem trước ảnh đại diện" fallbackIndex={defaultIndex(user)}/>
        <div className="av52-preview-copy"><strong>{user?.fullName||'Tài khoản'}</strong><span>{visible.kind==='photo'?'Ảnh cá nhân':'Avatar chibi'}{selected?' · Xem trước':''}</span>
        <div className="av52-tools"><button className="av52-button" disabled={busy} type="button" onClick={()=>file.current?.click()}><ImagePlus size={17}/> Tải ảnh lên</button><button className="av52-button" disabled={busy} type="button" onClick={()=>choose({kind:'chibi',index:randomOther(visible.kind==='chibi'?visible.index:defaultIndex(user))})}><Shuffle size={17}/> Ngẫu nhiên</button></div></div>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={chooseFile}/>
      </div>
      <div className="av52-picker-heading"><h3>Bộ sưu tập chibi</h3><span>16 mẫu</span></div>
      <div className="av52-grid" aria-label="Chọn avatar chibi">
        {Array.from({length:AVATAR_COUNT},(_,i)=>{
          const active=visible.kind==='chibi'&&visible.index===i
          return <button type="button" key={i} aria-label={`Chọn chibi ${i+1}`} aria-pressed={active} className={'av52-tile'+(active?' is-selected':'')} disabled={busy} onClick={()=>choose({kind:'chibi',index:i})}><AvatarFace choice={{kind:'chibi',index:i}} label={`Chibi ${i+1}`}/>{active&&<span className="av52-selected"><Check size={12} strokeWidth={3}/></span>}</button>
        })}
      </div>
      <p className="av52-hint">JPG, PNG hoặc WEBP · tối đa 5 MB · tự căn ảnh vuông và nén trước khi lưu.</p>
      {working&&<p role="status" className="av52-hint">Đang xử lý ảnh…</p>}
      {error&&<div role="alert" className="av52-alert">{error} <button type="button" className="av52-link" disabled={saving||loading} onClick={refresh}>Thử lại</button></div>}
      {message&&<div role="alert" className="av52-alert">{message}</div>}
      <div className="av52-footer"><button className="av52-link" type="button" disabled={busy} onClick={()=>choose({kind:'default'})}><RotateCcw size={16}/> Về mặc định</button><div><button className="av52-button" type="button" disabled={saving} onClick={closeEditor}>Hủy</button><button className="av52-button av52-button-primary" type="button" disabled={busy||!selected} onClick={confirm}>{saving?<Loader2 className="av52-spin" size={17}/>:<Check size={17}/>} {saving?'Đang lưu…':'Lưu ảnh đại diện'}</button></div></div>
    </div>
  </dialog>
}
