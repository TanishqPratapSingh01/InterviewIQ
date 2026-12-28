import { useEffect, useRef } from 'react'
import { FaTimes } from 'react-icons/fa'
import Auth from '../pages/Auth'

export default function AuthModel({onClose, onSuccess}) {
  const ref = useRef(null)
  useEffect(()=>{
    const dialog = ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="m-auto w-[92vw] max-w-md bg-transparent text-white backdrop:bg-black/75 backdrop:backdrop-blur-sm" ref={ref} aria-label="Sign in" onCancel={onClose}>
    <button aria-label="Close sign-in" onClick={onClose} className="absolute z-10 right-5 top-9 p-2"><FaTimes/></button>
    <Auth isModal onClose={()=>{onClose();onSuccess?.()}}/>
  </dialog>
}
