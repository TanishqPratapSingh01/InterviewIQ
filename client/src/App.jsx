import React from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import { useEffect } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { setUserData } from './redux/userSlice'

import { ServerUrl } from './utils/api'

const InterviewPage = React.lazy(() => import('./pages/InterviewPage'))
const InterviewHistory = React.lazy(() => import('./pages/InterviewHistory'))
const InterviewReport = React.lazy(() => import('./pages/InterviewReport'))
const Pricing = React.lazy(() => import('./pages/Pricing'))
const Auth = React.lazy(() => import('./pages/Auth'))
function App() {

  const dispatch = useDispatch()
  const [checking, setChecking] = React.useState(true)
  const user = useSelector(state => state.user.userData)
  const protect = page => checking ? <p className="p-8">Checking session…</p> : user ? page : <Navigate to="/auth" replace/>
  useEffect(()=>{
    const controller = new AbortController()
    const getUser = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/user/current-user", {withCredentials:true,timeout:12000,signal:controller.signal})
        if (result.data?._id) dispatch(setUserData(result.data))
      } catch {
        // A visitor can still practice locally without a session.
      } finally {
        if (!controller.signal.aborted) setChecking(false)
      }
    }
    getUser()
    return () => controller.abort()

  },[dispatch])
  return (
    <React.Suspense fallback={<p className="p-8">Loading…</p>}>
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/auth' element={<Auth/>}/>
      <Route path='/interview' element={protect(<InterviewPage/>)}/>
      <Route path='/history' element={protect(<InterviewHistory/>)}/>
      <Route path='/pricing' element={<Pricing/>}/>
      <Route path='/report/:id' element={protect(<InterviewReport/>)}/>



      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
    </React.Suspense>
  )
}

export default App
