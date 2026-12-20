import React, { useLayoutEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Trophy,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Camera,
  ChevronsRight,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Octagon,
  X,
  Brain,
  Fuel,
  Wrench,
  Banknote,
  Timer,
  Flag,
  House,
  RotateCcw,
  Coffee,
  TriangleAlert,
  Headphones,
  LoaderCircle,
  MapPin,
} from 'lucide-react'
import { Wordmark } from './Wordmark'
import { makeGame } from './game'
import './game.css'

const scoreText = (n) => String(n).padStart(5, '0')
function Sound({ s, a }) {
  return (
    <button
      className="round"
      type="button"
      aria-label="Sound"
      title={s.sound ? 'Mute (M)' : 'Unmute (M)'}
      aria-pressed={s.sound}
      onClick={() => a.toggleSound()}
    >
      {s.sound ? <Volume2 /> : <VolumeX />}
    </button>
  )
}
function Menu({ s, a }) {
  return (
    <section className="menu">
      <header className="bar">
        <div className="best">
          <Trophy />
          <span>Best</span>
          <b>{scoreText(s.best)}</b>
        </div>
        <div className="tools">
          <button
            className="mode"
            onClick={() => a.toggleMode()}
            disabled={s.unavailable}
            title={
              s.unavailable ? 'WebGL unavailable, using overhead view' : 'Change graphics mode'
            }
            aria-label="Graphics mode"
          >
            <span className={s.simple ? '' : 'selected'}>3D</span>
            <span className={s.simple ? 'selected' : ''}>2D</span>
          </button>
          <Sound s={s} a={a} />
        </div>
      </header>
      <div className="splash">
        <Wordmark />
        <p>Get to work. Keep your sanity.</p>
      </div>
      <img
        className="pearl"
        src="./pearl.webp"
        alt="Pearl, the white Toyota RAV4 Hybrid"
        fetchPriority="high"
      />
      <div className="actions">
        <button className="primary big" onClick={() => a.start()}>
          <Play fill="currentColor" /> Start commute
          <ChevronsRight className="chevs" />
        </button>
        <button className="how" onClick={() => a.help()}>
          <CircleHelp />
          How to play
        </button>
      </div>
      <div className="stamp">
        <MapPin /> New Jersey <i /> I-80 West
      </div>
    </section>
  )
}
function Guide({ s, a }) {
  return (
    <div className="overlay">
      <section className="panel guide">
        <button className="close round" aria-label="Close" onClick={() => a.home()}>
          <X />
        </button>
        <span className="eyebrow">Monday · 8:58:30 AM</span>
        <h2>How to play</h2>
        <p>
          Get Pearl to the office <b>1.3 miles</b> away in <b>90 seconds</b>. You need fuel, car
          health, and at least a shred of sanity.
        </p>
        <div className="instructions">
          <div>
            <b>
              <ChevronLeft />
              <ChevronRight />
            </b>
            <span>
              Tap the arrows to switch lanes. Clear a car for <strong>+100 points</strong>.
            </span>
          </div>
          <div>
            <b>
              <Gauge />
            </b>
            <span>
              Hold <strong>Gas</strong> to speed up. Release to cruise at 40 mph. Hold{' '}
              <strong>Brake</strong> to slow down.
            </span>
          </div>
          <div>
            <b>
              <Coffee />
              <Banknote />
            </b>
            <span>
              Coffee restores sanity. Cash pays for questionable decisions. Grab either for{' '}
              <strong>+50</strong>.
            </span>
          </div>
          <div>
            <b>
              <TriangleAlert />
            </b>
            <span>Dodge potholes and traffic. Three dilemmas stop the clock until you choose.</span>
          </div>
        </div>
        <p className="keys">
          Arrow keys or WASD to drive · P to pause · M for sound
          {s.simple ? '' : ' · C for cabin view'}
        </p>
        <button className="primary" onClick={() => a.start()}>
          Start commute <ChevronsRight />
        </button>
      </section>
    </div>
  )
}
function Meter({ icon: Icon, label, n, color }) {
  return (
    <div
      className="meter"
      style={{ '--tone': n <= 20 ? '#ff654f' : color }}
      aria-label={label + ' ' + Math.ceil(n)}
    >
      <Icon />
      <div>
        <span>{label}</span>
        <div className="track">
          <i style={{ transform: 'scaleX(' + n / 100 + ')' }} />
        </div>
      </div>
    </div>
  )
}
function Control({ action, name, children, s, a }) {
  return (
    <button
      aria-label={name}
      className={'control ' + action + (s.buttons.has(action) ? ' held' : '')}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        a.press(action, e.pointerId)
      }}
      onPointerUp={(e) => a.release(e.pointerId)}
      onPointerCancel={(e) => a.release(e.pointerId)}
      onLostPointerCapture={(e) => a.release(e.pointerId)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          a.press(action, 'keyboard')
        }
      }}
      onKeyUp={() => a.release('keyboard')}
      onBlur={() => a.release('keyboard')}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}
function Hud({ s, a }) {
  const g = s.game
  const left = g.target - s.distance
  const remaining = Math.ceil(g.remaining)
  const controls = { s, a }
  return (
    <>
      <div className="hud">
        <div className="top">
          <div className="score">
            <small>Score</small> {scoreText(g.score)}
          </div>
          <div className={'time' + (remaining < 16 ? ' urgent' : '')}>
            <Timer />
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
          </div>
          <div className="tools">
            {!s.simple && (
              <button
                className="round"
                aria-pressed={s.cabin}
                aria-label="Camera"
                title="Switch camera (C)"
                onClick={() => a.camera()}
              >
                <Camera />
              </button>
            )}
            <Sound {...controls} />
            <button className="round" aria-label="Pause" onClick={() => a.pause()}>
              <Pause fill="currentColor" />
            </button>
          </div>
        </div>
        <div className="route">
          <div className="track">
            <i style={{ transform: 'scaleX(' + s.distance / g.target + ')' }} />
          </div>
          <Flag />
          {left < 160 ? Math.ceil(left * 3.28084) + ' ft' : (left / 1609.344).toFixed(2) + ' mi'}
        </div>
        <div className="meters">
          <Meter icon={Brain} label="Sanity" n={g.sanity} color="#4fe7ef" />
          <Meter icon={Wrench} label="Health" n={g.health} color="#ffb354" />
          <Meter icon={Fuel} label="Fuel" n={g.fuel} color="#d6f369" />
          <div className="money">
            <Banknote /> ${g.cash}
          </div>
        </div>
      </div>
      <div className="controls">
        <div>
          <Control action="left" name="Move left" {...controls}>
            <ChevronLeft />
          </Control>
          <Control action="right" name="Move right" {...controls}>
            <ChevronRight />
          </Control>
        </div>
        <div className="mph">
          <b>{s.mph}</b>
          <span>MPH</span>
        </div>
        <div>
          <Control action="brake" name="Brake" {...controls}>
            <Octagon />
            <span>Brake</span>
          </Control>
          <Control action="gas" name="Gas" {...controls}>
            <Gauge />
            <span>Gas</span>
          </Control>
        </div>
      </div>
      {s.page === 'countdown' ? (
        <div className="count">
          <b key={s.count}>{s.count}</b>
          <strong>Hold gas to accelerate</strong>
        </div>
      ) : (
        <div className="callout" role="status">
          {s.closing ? (
            <strong className="bad">Brake or change lanes!</strong>
          ) : g.notice ? (
            <strong key={g.notice.id} className={g.notice.kind}>
              {g.notice.text}
            </strong>
          ) : null}
        </div>
      )}
      {s.caption && <div className="caption">{s.caption}</div>}
    </>
  )
}
function Summary({ s }) {
  const { game: g } = s
  return (
    <div className="stats">
      <div>
        <b>{(s.distance / 1609.344).toFixed(2)}</b>miles
      </div>
      <div>
        <b>{g.passes}</b>passes
      </div>
      <div>
        <b>{g.hits}</b>hits
      </div>
      <div>
        <b>{Math.ceil(g.sanity)}%</b>sanity
      </div>
      <div>
        <b>${g.cash}</b>cash
      </div>
    </div>
  )
}
function Intermission({ s, a }) {
  const { page, game: g } = s
  const won = page === 'won'
  if (page === 'choice')
    return (
      <div className="overlay">
        <section className="panel dilemma">
          <span className="eyebrow">
            <Timer />
            Clock stopped
          </span>
          <h2>{g.event.title}</h2>
          <p>{g.event.body}</p>
          <div className="balances">
            <span>
              <Timer />
              {Math.ceil(g.remaining)}s
            </span>
            <span>
              <Brain />
              {Math.ceil(g.sanity)}%
            </span>
            <span>
              <Wrench />
              {Math.ceil(g.health)}%
            </span>
            <span>
              <Fuel />
              {Math.ceil(g.fuel)}%
            </span>
            <span>${g.cash}</span>
          </div>
          {g.event.options.map((o, i) => (
            <button
              className="option"
              disabled={g.cash + (o.changes.cash || 0) < 0}
              key={o.label}
              onClick={() => a.respond(i)}
            >
              <b>{i + 1}</b>
              <span>
                {o.label}
                <small>
                  {o.effect}
                  {g.cash + (o.changes.cash || 0) < 0 ? ' · Not enough cash' : ''}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </section>
      </div>
    )
  return (
    <div className="overlay">
      <section className="panel results">
        <button className="round close" aria-label="Home" onClick={() => a.home()}>
          <House />
        </button>
        {page === 'paused' ? (
          <>
            <span className="eyebrow">Monday on hold</span>
            <h2>Paused</h2>
            <Summary s={s} />
            <button className="primary" onClick={() => a.resume()}>
              <Play fill="currentColor" />
              Resume
            </button>
            <button className="secondary" onClick={() => a.start(true)}>
              <RotateCcw />
              Retry route
            </button>
          </>
        ) : (
          <>
            <span className="eyebrow">
              {s.record ? (
                <>
                  <Trophy />
                  New high score
                </>
              ) : (
                'Monday report'
              )}
            </span>
            <h2>{won ? 'Clocked in!' : !g.remaining ? 'Late again!' : 'Commute over'}</h2>
            <p>{g.reason}</p>
            <div className="finalScore">
              {scoreText(g.score)} <small>pts</small>
            </div>
            <Summary s={s} />
            <button className="primary" onClick={() => a.start(!won)}>
              {won ? 'New commute' : 'Try again'}
              <ChevronsRight />
            </button>
            <button className="secondary" onClick={() => a.start(won)}>
              {won ? 'Retry route' : 'New commute'}
            </button>
            <button className="story" onClick={() => a.listen()}>
              <Headphones />
              {s.listening ? 'Stop listening' : 'Hear the driver’s thoughts'}
            </button>
            {s.listening && <p className="transcript">{s.caption}</p>}
          </>
        )}
      </section>
    </div>
  )
}
function App() {
  const gl = useRef(),
    flat = useRef(),
    ctl = useRef()
  const [s, set] = useState(null)
  useLayoutEffect(() => {
    ctl.current = makeGame(gl.current, flat.current, set)
    return () => ctl.current.dispose()
  }, [])
  const a = ctl.current
  const page = s?.page
  const menu = page === 'menu' || page === 'help'
  const playing = page === 'countdown' || page === 'playing'
  return (
    <main data-page={page}>
      <canvas ref={gl} className={s?.simple || menu ? 'hidden' : ''} aria-hidden="true" />
      <canvas ref={flat} className={!s?.simple || menu ? 'hidden' : ''} aria-hidden="true" />
      {menu && (
        <div inert={page === 'help'}>
          <Menu s={s} a={a} />
        </div>
      )}
      {page === 'help' && <Guide s={s} a={a} />}
      {s?.loading && (
        <div className="loading" role="status">
          <LoaderCircle />
          Starting Pearl...
        </div>
      )}
      {playing && <Hud s={s} a={a} />}
      {['choice', 'paused', 'won', 'lost'].includes(page) && <Intermission s={s} a={a} />}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<App />)
