import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react'
import {useAuth} from './AuthContext'
import {readAvatar,selectChibi,uploadAvatar,resetAvatar} from '../services/avatarApi'

const AvatarContext=createContext(null)
export function AvatarProvider({children}) {
  const {user,isAuthenticated}=useAuth()
  const key=isAuthenticated?String(user?.userId??user?.id??user?.email??''):''
  const [record,setRecord]=useState({key:'',value:null,ready:false,error:''})
  const [dialog,setDialog]=useState('')
  const revision=useRef(0)
  const activeKey=useRef(key)
  activeKey.current=key
  const refresh=useCallback(async()=>{
    const rid=++revision.current
    const requested=key
    if (!requested) return
    setRecord(old=>({key:requested,value:old.key===requested?old.value:null,ready:false,error:''}))
    try{
      const data=await readAvatar()
      if (revision.current===rid && activeKey.current===requested) setRecord({key:requested,value:data?.avatarUrl??null,ready:true,error:''})
    }catch(e){
      if (revision.current===rid && activeKey.current===requested) setRecord(old=>({key:requested,value:old.key===requested?old.value:null,ready:true,error:e?.response?.data?.message||'Không tải được ảnh đại diện. Kiểm tra backend V52.'}))
    }
  },[key])
  useEffect(()=>{setDialog(''); if(key) refresh();else {++revision.current;setRecord({key:'',value:null,ready:false,error:''})};return()=>{++revision.current}},[key,refresh])
  const save=useCallback(async(choice)=>{
    if (!key) throw new Error('Vui lòng đăng nhập lại.')
    const rid=++revision.current
    const data=choice.kind==='photo'?await uploadAvatar(choice.blob):choice.kind==='default'?await resetAvatar():await selectChibi(choice.index)
    if (activeKey.current!==key || revision.current!==rid) throw new Error('Phiên tài khoản đã thay đổi.')
    setRecord({key,value:data?.avatarUrl??null,ready:true,error:''})
  },[key])
  const value=useMemo(()=>({user,key,avatar:record.key===key?record.value:null,loading:!!key&&(record.key!==key||!record.ready),error:record.key===key?record.error:'',refresh,save,dialogOpen:!!key&&dialog===key,openEditor:()=>setDialog(key),closeEditor:()=>setDialog('')}),[user,key,record,dialog,refresh,save])
  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>
}
export function useAvatar(){const ctx=useContext(AvatarContext);if(!ctx)throw new Error('Missing AvatarProvider');return ctx}
