import { createElement, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { FiArrowRight, FiArrowUpRight, FiCode, FiLayers, FiMessageSquare, FiX, FiClock, FiLogOut } from 'react-icons/fi'
import axios from 'axios'
import { ServerUrl } from '../utils/api'
import { setUserData } from '../redux/userSlice'
import { lazy, Suspense } from 'react'
const AuthModel = lazy(() => import('../components/AuthModel'))
import './Home.css'

const tracks = [
  { title: 'Technical', icon: FiCode, label: 'Code & fundamentals', questions: [
    ['How would you find the first non-repeating character in a string?', 'Compare a nested loop with two passes using a frequency map. Explain the time and space cost and what you return if every character repeats.'],
    ['When would you choose a hash map over a sorted array?', 'Describe your read and write patterns. Compare lookup time, ordering, memory use and range queries.'],
    ['How would you debug a slow database query?', 'Start with measurements. Walk through a query plan, a possible index and how you would verify the change.'],
  ] },
  { title: 'Behavioral', icon: FiMessageSquare, label: 'Teamwork & communication', questions: [
    ['Tell me about a time you disagreed with a teammate.', 'Explain the decision, what you learned from their view, how you resolved it and the outcome.'],
    ['What did you do when a deadline was at risk?', 'Describe the trade-off you made, who you informed and how you measured the result.'],
    ['Tell me about a mistake you made in a project.', 'Own the mistake, describe the impact and recovery, then give one change that prevented it from happening again.'],
  ] },
  { title: 'System design', icon: FiLayers, label: 'Scale & architecture', questions: [
    ['How would you design a URL shortener?', 'Clarify traffic and link lifetime. Cover key generation, collisions, storage, redirects and caching popular links.'],
    ['How would you prevent duplicate payments on retries?', 'Discuss idempotency keys, atomic writes and how you reconcile a timeout with the payment provider.'],
    ['How would you design a notification service?', 'Cover preferences, queues, channel selection, retries, deduplication and failed delivery monitoring.'],
  ] },
]

function Practice({ track, close }) {
  const dialog = useRef(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [review, setReview] = useState(false)
  const [question, hint] = track.questions[index]
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} onCancel={close} aria-labelledby="prompt" className="drill">
    <div className="row"><span className="eyebrow">{track.title} · {index+1} / {track.questions.length}</span>
      <button aria-label="Close practice" onClick={close}><FiX size={22}/></button></div>
    <h2 id="prompt">{question}</h2>
    <textarea aria-label="Practice answer" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Talk it through or type your answer…"/>
    <p className="note">Private practice. Your answer stays in this window and clears when you move on.</p>
    {review && <p className="hint" role="status"><strong>Check your answer</strong>{hint}</p>}
    <div className="row">
      <button className="plain" onClick={()=>setReview(!review)}>{review ? 'Hide guide' : 'Show answer guide'}</button>
      {index + 1 === track.questions.length ? <button className="primary" onClick={close}>Finish</button> :
        <button className="primary" onClick={()=>{setIndex(index+1);setAnswer('');setReview(false)}}>Next <FiArrowRight/></button>}
    </div>
  </dialog>
}

function VoiceArt() {
  return <svg viewBox="0 0 440 360" aria-hidden="true" className="voice">
    <defs>
      <linearGradient id="strand" x2="1" y2="1">
        <stop stopColor="#baffea"/><stop offset=".36" stopColor="#32efcc"/>
        <stop offset=".68" stopColor="#258daf"/><stop offset="1" stopColor="#958aff"/>
      </linearGradient>
      <radialGradient id="halo"><stop stopColor="#0ddfba" stopOpacity=".25"/><stop offset="1" stopColor="#18969b" stopOpacity="0"/></radialGradient>
    </defs>
    <circle cx="220" cy="180" r="180" fill="url(#halo)"/>
    <g fill="none" stroke="url(#strand)" strokeWidth=".95">
      {Array.from({length:80},(_,i)=><ellipse key={i} cx="220" cy="180" rx={142+10*Math.sin(i*Math.PI/20)} ry={77+13*Math.cos(i*Math.PI/40)} transform={'rotate('+i*2.25+' 220 180)'} opacity=".68"/>)}
    </g>
    {[14,32,57,36,70,47,21].map((h,i)=><rect key={i} x={181+i*12} y={180-h/2} width="6" height={h} rx="3" fill="#c6fff1"/>)}
  </svg>
}

export default function Home() {
  const { userData } = useSelector(state=>state.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [destination, setDestination] = useState('')
  const [track, setTrack] = useState(null)
  const [error, setError] = useState('')
  function visit(path) {
    if (userData) navigate(path)
    else setDestination(path)
  }
  async function logout() {
    try {
      await axios.get(ServerUrl+'/api/auth/logout',{withCredentials:true})
      dispatch(setUserData(null))
    } catch { setError('Could not sign out. Check your connection and retry.') }
  }
  return <main className="landing">
    <header className="row">
      <Link to="/" className="brand"><span className="logo"><i/><i/><i/><i/><i/></span>Interview<span>IQ</span></Link>
      <nav>
        <button aria-label="History" onClick={()=>visit('/history')}><FiClock/> History</button>
        <Link to="/pricing">{userData ? (userData.credits ?? 0)+' credits' : 'Pricing'}</Link>
        {userData ? <button aria-label="Sign out" title="Sign out" className="outline" onClick={logout}><FiLogOut/></button> :
          <button className="outline" onClick={()=>visit('/')}>Sign in <FiArrowUpRight/></button>}
      </nav>
    </header>
    {error && <p role="alert">{error}</p>}
    <section className="hero">
      <div>
        <div className="eyebrow"><b/> AI mock interviews</div>
        <h1>Practice today.<br/><em>Speak with<br className="compact"/> confidence.</em></h1>
        <p>Get questions tailored to your role and résumé. Answer by voice or text, then review feedback on each response.</p>
        <div className="actions">
          <button className="primary" onClick={()=>visit('/interview')}>Start mock interview <FiArrowRight/></button>
          <a className="outline" href="#practice">Try a question</a>
        </div>
        <div className="cost">5 questions <span>·</span> 50 credits per interview</div>
      </div>
      <VoiceArt/>
    </section>
    <section id="practice">
      <div className="row"><h2>Quick practice</h2><span className="note">Free · No sign-in needed</span></div>
      <div className="tracks">
        {tracks.map(({title,icon,label},i)=><button key={title} onClick={()=>setTrack(tracks[i])}>
          <span className="tile">{createElement(icon,{size:22})}</span><FiArrowUpRight className="arrow" size={20}/>
          <strong>{title}</strong><span className="note">{label}</span>
        </button>)}
      </div>
    </section>
    {track && <Practice track={track} close={()=>setTrack(null)}/>}
    {destination && <Suspense fallback={<p role="status">Loading sign-in…</p>}><AuthModel onClose={()=>setDestination('')} onSuccess={()=>navigate(destination)}/></Suspense>}
  </main>
}
