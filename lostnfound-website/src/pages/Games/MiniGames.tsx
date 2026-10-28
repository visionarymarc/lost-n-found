import { useEffect, useRef, useState } from 'react'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import { LOST_ITEMS, DESK, OBSTACLES, START, formatTime } from './libraryMission'
import type { LibraryEngine, GameSnapshot } from './libraryEngine'
import './libraryGame.css'

const BEST_KEY = 'lostnfound:library-mission:best:v1'
function readBest() {
  try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null } catch { return null }
}
const initial: GameSnapshot = { phase: 'ready', collected: [], nearby: null, seconds: 0, ...START, heading: 0, message: '', locked: false }

function MiniMap({ state, hints }: { state: GameSnapshot; hints: boolean }) {
  return <svg viewBox="-16 -18 32 36" role="img" aria-label="Library map. Gold marker: you. Green rectangle: main desk." className="library-minimap">
    <rect x="-14.5" y="-16.5" width="29" height="33" rx="0.8" fill="#162c29" stroke="#839386" strokeWidth="0.2" />
    <path d="M0 -14V9" stroke="#425c4d" strokeWidth="4.5" />
    {OBSTACLES.map((item, i) => <rect key={i} x={item.x - item.width / 2} y={item.z - item.depth / 2} width={item.width} height={item.depth} rx="0.1" fill="#718477" opacity="0.55" />)}
    <rect x={DESK.x - 3.3} y={DESK.z - 0.9} width="6.6" height="1.8" fill="#90d4b0" />
    {hints && LOST_ITEMS.filter(item => !state.collected.includes(item.id)).map(item => <circle key={item.id} cx={item.x} cy={item.z} r="0.45" fill="#eed391" />)}
    <g transform={`translate(${state.x},${state.z}) rotate(${-state.heading * 180 / Math.PI})`}>
      <path d="M0 -1.3L.8 .8L0 .4L-.8 .8Z" fill="#ffda8f" stroke="#fff3d4" strokeWidth="0.15" />
    </g>
  </svg>
}

export default function MiniGames() {
  const viewport = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const game = useRef<LibraryEngine | null>(null)
  const [state, setState] = useState(initial)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [inventory, setInventory] = useState(false)
  const [hints, setHints] = useState(false)
  const [quality, setQuality] = useState(true)
  const [sound, setSound] = useState(true)
  const [best, setBest] = useState(readBest)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')

  useEffect(() => {
    let cancelled = false
    let engine: LibraryEngine | null = null
    let lastPhase = 'ready'
    void import('./libraryEngine').then(({ createLibraryGame }) => {
      if (cancelled || !viewport.current) return
      engine = createLibraryGame(viewport.current, next => {
        if (cancelled) return
        setState(next)
        if (next.phase === 'complete' && lastPhase !== 'complete') {
          const previous = readBest(), record = Math.max(1, next.seconds)
          if (!previous || record < previous) {
            try { localStorage.setItem(BEST_KEY, String(record)) } catch { /* Keep the time for this session. */ }
            setBest(record)
          }
        }
        lastPhase = next.phase
      }, message => { if (!cancelled) setError(message) })
      game.current = engine; setLoaded(true)
    }).catch(() => {
      if (!cancelled) setError('The 3D library could not start. Try reloading, or enable graphics acceleration in your browser.')
    })
    return () => { cancelled = true; engine?.dispose(); game.current = null }
  }, [attempt])

  useEffect(() => {
    function changed() { setFullscreen(document.fullscreenElement === stage.current) }
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])

  async function toggleFullscreen() {
    try {
      setFullscreenError('')
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (stage.current?.requestFullscreen) await stage.current.requestFullscreen()
      else setFullscreenError('Fullscreen is unavailable in this browser. You can still play here.')
    } catch { setFullscreenError('Fullscreen is unavailable. You can still play here.') }
  }
  function retry() { setError(''); setLoaded(false); setState(initial); setAttempt(value => value + 1); setQuality(true); setSound(true) }
  function begin(restart = false) { setInventory(false); if (restart) game.current?.restart(); else game.current?.start() }
  const nearbyItem = LOST_ITEMS.find(item => item.id === state.nearby)
  const allFound = state.collected.length === 10
  const overlay = state.phase === 'ready' || state.phase === 'paused' || state.phase === 'complete' || !!error

  return <AppShell>
    <div className="library-page-heading">
      <div><p className="eyebrow">THE PLAY ROOM / 01</p><h1>The Library After Hours</h1><p>A little exploration. Ten lost belongings. One good deed.</p></div>
      <span className="library-3d-badge"><span />FIRST-PERSON EXPLORATION</span>
    </div>
    <div ref={stage} className={`library-stage ${state.locked ? 'is-captured' : ''}`} aria-label="The Library After Hours game" onKeyDown={event => {
      if (event.repeat || state.phase === 'ready' || state.phase === 'complete') return
      if (event.code === 'KeyI') { event.preventDefault(); game.current?.pause(); setInventory(value => !value) }
      if (event.code === 'KeyH') { event.preventDefault(); setHints(value => !value) }
    }}>
      <div ref={viewport} className="library-viewport" />
      <div className="library-vignette" />
      {!overlay && <>
        <div className="library-crosshair" aria-hidden="true" />
        {!state.locked && <p className="library-capture-hint">Click the scene to capture your mouse · Esc to release</p>}
        <div className="library-hud-top">
          <div className="library-objective"><span className="library-label">{allFound ? 'FINAL OBJECTIVE' : 'YOUR MISSION'}</span><strong>{allFound ? 'Return to the main desk' : 'Find the lost belongings'}</strong><span>{allFound ? 'Press E at the desk to report all 10 items.' : 'Explore the aisles. Look for a golden glimmer.'}</span><div className="library-progress"><i style={{ width: `${state.collected.length * 10}%` }} /></div><div className="library-objective-meta"><b>{state.collected.length} <span>/ 10 collected</span></b><time>{formatTime(state.seconds)}</time></div></div>
          <div className="library-hud-actions"><button onClick={() => game.current?.pause()} aria-label="Pause game" title="Pause (Esc)">Ⅱ</button><button onClick={toggleFullscreen} aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title="Fullscreen">⛶</button></div>
        </div>
        <div className="library-map-wrap"><MiniMap state={state} hints={hints} /><span>AURELIA LIBRARY <b>N ↑</b></span></div>
        <div className="library-bottom-bar">
          <div className="library-control-hint"><kbd>W A S D</kbd> Move <i /> Mouse to look <i /> <kbd>SHIFT</kbd> Sprint <i /> <kbd>ESC</kbd> Release mouse</div>
          <div className="library-bottom-actions"><button aria-pressed={hints} onClick={() => setHints(value => !value)}><Icon name="compass" className="size-4" />{hints ? 'Hints on' : 'Hints'}</button><button aria-expanded={inventory} onClick={() => setInventory(value => !value)}><Icon name="bag" className="size-4" />Satchel <span>{state.collected.length}/10</span></button></div>
        </div>
        {state.nearby && <button className="library-interact" onClick={() => game.current?.interact()}><kbd>E</kbd><span><small>{state.nearby === 'desk' ? 'MAIN DESK' : 'LOST BELONGING'}</small><strong>{state.nearby === 'desk' ? allFound ? 'Report all 10 items' : 'Check in at the desk' : `Collect ${nearbyItem?.name.toLowerCase()}`}</strong></span><Icon name="arrow" className="size-4" /></button>}
        {state.message && <p className="library-toast" role="status"><Icon name="check" className="size-4" />{state.message}</p>}
        <div className="library-touch-controls" aria-label="Touch movement controls">
          {[{ label: 'Move forward', x: 0, y: -1, text: '↑', cls: 'touch-up' }, { label: 'Move left', x: -1, y: 0, text: '←', cls: 'touch-left' }, { label: 'Move backward', x: 0, y: 1, text: '↓', cls: 'touch-down' }, { label: 'Move right', x: 1, y: 0, text: '→', cls: 'touch-right' }].map(control => <button key={control.label} className={control.cls} aria-label={control.label} onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); game.current?.setInput(control.x, control.y) }} onPointerUp={() => game.current?.setInput(0, 0)} onPointerCancel={() => game.current?.setInput(0, 0)} onLostPointerCapture={() => game.current?.setInput(0, 0)}>{control.text}</button>)}
        </div>
      </>}
      {inventory && state.phase !== 'ready' && state.phase !== 'complete' && !error && <section className="library-inventory" aria-label="Your satchel"><div><h2>Your satchel</h2><button onClick={() => setInventory(false)} aria-label="Close satchel"><Icon name="close" /></button></div><p>Return all ten to the main desk.</p><ul>{LOST_ITEMS.map(item => <li key={item.id} className={state.collected.includes(item.id) ? 'is-collected' : ''}><span>{state.collected.includes(item.id) ? '✓' : '○'}</span><div><strong>{item.name}</strong><small>{state.collected.includes(item.id) ? 'Safely collected' : hints ? item.clue : 'Waiting to be found'}</small></div></li>)}</ul></section>}
      {overlay && <div className={`library-overlay ${state.phase === 'ready' ? 'library-intro' : ''}`}>
        <div className="library-menu">
          <p className="library-label">{error ? 'A SMALL INTERRUPTION' : state.phase === 'complete' ? 'MISSION COMPLETE' : state.phase === 'paused' ? 'TAKE YOUR TIME' : 'LOST&FOUND ORIGINAL · CHAPTER 01'}</p>
          <h2>{error ? 'Let’s get you back in.' : state.phase === 'complete' ? <>Every little thing,<br />back where it belongs.</> : state.phase === 'paused' ? 'A moment of quiet.' : <>The Library<br /><em>After Hours.</em></>}</h2>
          <p className="library-menu-description">{error || (state.phase === 'complete' ? 'Ten belongings recovered and reported to the main desk. Someone’s tomorrow just got a little better.' : state.phase === 'paused' ? 'Your adventure is right where you left it. The clock is paused.' : 'The last readers have left, but a few things stayed behind. Explore the library, recover 10 lost belongings, and bring them to the main desk.')}</p>
          {state.phase === 'complete' && !error && <div className="library-results"><div><span>RECOVERED</span><strong>10 / 10</strong></div><div><span>YOUR TIME</span><strong>{formatTime(state.seconds)}</strong></div><div><span>PERSONAL BEST</span><strong>{best ? formatTime(best) : '—'}</strong></div></div>}
          {state.phase === 'ready' && !error && <div className="library-intro-controls"><span><kbd>W A S D</kbd> Walk</span><span><kbd>MOUSE</kbd> Look around</span><span><kbd>E</kbd> Collect & report</span></div>}
          <div className="library-menu-actions">{error ? <button className="library-play" onClick={retry}>Reload game <Icon name="refresh" /></button> : <button className="library-play" disabled={!loaded} onClick={() => begin(state.phase === 'complete')}>{!loaded ? 'Preparing the library…' : state.phase === 'paused' ? 'Resume exploring' : state.phase === 'complete' ? 'Play again' : 'Enter the library'}<Icon name={loaded ? 'arrow' : 'clock'} /></button>}{state.phase === 'paused' && !error && <button className="library-text-button" onClick={() => begin(true)}>Restart mission</button>}</div>
          {!error && <div className="library-settings">{state.phase === 'paused' && <><button onClick={() => setInventory(value => !value)}>Satchel ({state.collected.length}/10) · I</button><button onClick={() => setHints(value => !value)}>Hints: {hints ? 'On' : 'Off'} · H</button></>}<button disabled={!loaded} onClick={() => { setQuality(!quality); game.current?.setQuality(!quality) }}>Graphics: <b>{quality ? 'High' : 'Balanced'}</b></button><button disabled={!loaded} onClick={() => { setSound(!sound); game.current?.setSound(!sound) }}>Sound: <b>{sound ? 'On' : 'Off'}</b></button><button onClick={toggleFullscreen}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'} ↗</button></div>}
          {state.phase === 'ready' && <p className="library-menu-footnote">Click to enter and capture the mouse. Esc releases it. Touch: drag to look.</p>}
          {fullscreenError && <p role="status" className="library-menu-footnote">{fullscreenError}</p>}
        </div>
        <span className="library-scene-caption">AURELIA LIBRARY <span>EST. 1924</span></span>
      </div>}
      <p className="sr-only" aria-live="polite">{state.collected.length} of 10 items collected. {allFound ? 'Return to the main desk.' : ''}</p>
    </div>
    <div className="library-mission-notes"><div><span>01</span><div><strong>Explore the library</strong><p>Explore at eye level. Click to capture your mouse; move it to look around.</p></div></div><div><span>02</span><div><strong>Recover ten belongings</strong><p>Move close to a golden marker and press E, or tap Collect.</p></div></div><div><span>03</span><div><strong>Make the return</strong><p>Bring everything to the main desk. Your best time stays on this device.</p></div></div></div>
  </AppShell>
}
