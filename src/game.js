import { createRun, tickRun, changeLane, choose } from './drive/commute'
import { createGarageAudio } from './garageAudio'
import { createDriveAudio } from './drive/audio'
import { nextJoke, nextFarewell } from './drive/entrance'
import { drawFallback } from './fallback'

const read = (key) => {
  try {
    return localStorage.getItem('commute.' + key)
  } catch {
    return null
  }
}
function save(key, value) {
  try {
    localStorage.setItem('commute.' + key, String(value))
  } catch {
    /* Private browsing */
  }
}
const keys = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'gas',
  KeyW: 'gas',
  ArrowDown: 'brake',
  KeyS: 'brake',
}
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function makeGame(canvas, overhead, onChange) {
  const voice = createGarageAudio()
  let scene,
    run,
    road,
    page = 'menu',
    frame = 0,
    last = 0,
    lastDisplay = 0,
    countdown = 0,
    loading = false,
    dead = false
  let sound = read('sound') !== 'off',
    best = Number(read('best')) || 0,
    seed,
    record = false,
    comment,
    story,
    storyAt,
    lastNotice = 0
  let simple = read('display') === '2d',
    unavailable = false,
    caption = ''
  const held = new Map()
  const active = () => page === 'playing' || page === 'countdown'
  function paint() {
    if (dead) return
    const g = run?.game
    onChange({
      page,
      sound,
      simple,
      unavailable,
      best,
      record,
      loading,
      caption,
      count: Math.ceil(countdown),
      game: g ? { ...g } : null,
      mph: Math.round(run?.mph || 0),
      distance: Math.floor(run?.distance || 0),
      cabin: run?.preset === 'cabin',
      buttons: new Set(held.values()),
      listening: !!story,
      closing: run && run.ahead < 32 && run.speed > run.leader?.speed + 1 && !run.pass,
    })
  }
  function ding(notes) {
    const ctx = voice.context
    if (!sound || !ctx || ctx.state !== 'running') return
    for (const [i, hz] of notes.entries()) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain(),
        at = ctx.currentTime + i * 0.083
      osc.type = hz < 240 ? 'triangle' : 'sine'
      osc.frequency.value = hz
      amp.gain.setValueAtTime(0, at)
      amp.gain.linearRampToValueAtTime(0.075, at + 0.013)
      amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
      osc.connect(amp).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.25)
    }
  }
  function draw(dt = 0) {
    if (!run) return
    if (!simple) {
      try {
        scene.draw(run.preset === 'cabin' ? 0 : Math.PI, run.preset === 'cabin' ? -0.17 : 0.2, 1, {
          drive: run,
          view: run.preset === 'cabin' ? 'cabin' : 'exterior',
          dt,
        })
        return
      } catch (error) {
        console.warn('Using overhead camera', error)
        toOverhead()
        return
      }
    }
    drawFallback(overhead, run)
    road?.update(run, flatCamera)
  }
  const flatCamera = { position: { x: 7, y: 3, z: 0 }, matrixWorld: { elements: [0, 0, -1] } }
  function toOverhead(e) {
    e?.preventDefault()
    simple = unavailable = true
    if (run) run.preset = 'chase'
    if (active()) pause()
    paint()
    requestAnimationFrame(() => draw())
  }
  function schedule() {
    if (!frame && !dead) frame = requestAnimationFrame(step)
  }
  function say(line, seconds) {
    if (sound) voice.say(line, seconds)
    caption = line.cues.findLast(([t]) => t <= seconds)?.[1] || ''
  }
  function audio() {
    if (!sound || !run) return
    const ctx = voice.unlock()
    if (!ctx) return
    if (comment) voice.prepareGreeting(comment)
    try {
      road ??= createDriveAudio(run.lanes, () => {}, ctx)
      run.audio = road
      road.setActive(active())
    } catch {
      sound = false
    }
  }
  function quiet() {
    held.clear()
    voice.stop()
    road?.setActive(false)
    caption = ''
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    story = comment = null
    quiet()
    road?.close()
    road = null
    run = null
  }
  function home() {
    if (loading) return
    stop()
    page = 'menu'
    paint()
  }
  function finishOrAsk() {
    page = run.game.status
    if (page === 'playing') return
    quiet()
    run.paused = true
    if (page === 'choice') return
    record = run.game.score > best
    if (record) {
      best = run.game.score
      save('best', best)
    }
    road?.close()
    road = null
    run.audio = null
    if (sound) {
      voice.unlock()
      ding(page === 'won' ? [440, 554, 659, 880] : [392, 330, 247, 196])
    }
  }
  function step(now) {
    frame = 0
    if (!run || dead) return
    if (story) {
      const elapsed = (now - storyAt) / 1000
      if (elapsed >= story.duration) {
        story = null
        voice.stop()
        caption = ''
      } else {
        const text = story.cues.findLast(([t]) => t <= elapsed)?.[1] || ''
        schedule()
        if (text === caption) return
        caption = text
      }
      paint()
      return
    }
    if (!active()) return
    const dt = last ? Math.max(0, Math.min((now - last) / 1000, 0.25)) : 0
    last = now
    if (page === 'countdown') {
      const n = Math.ceil(countdown)
      countdown = Math.max(0, countdown - dt)
      if (n !== Math.ceil(countdown)) ding(countdown ? [440] : [880])
      if (!countdown) page = 'playing'
    } else {
      const buttons = new Set(held.values())
      tickRun(run, dt, { gas: buttons.has('gas'), brake: buttons.has('brake') })
      const notice = run.game.notice
      if (notice && notice.id !== lastNotice) {
        lastNotice = notice.id
        ding(notice.kind === 'bad' ? [145, 91] : notice.kind === 'good' ? [660, 990] : [440])
      }
      if (comment) {
        const elapsed = run.elapsed + 2.5
        if (elapsed >= comment.duration + 0.15) {
          comment = null
          caption = ''
        } else caption = comment.cues.findLast(([t]) => t <= elapsed)?.[1] || ''
      }
      draw(dt)
      finishOrAsk()
    }
    if (!active() || now - lastDisplay > 45) {
      paint()
      lastDisplay = now
    }
    if (active()) schedule()
  }
  async function start(retry = false) {
    if (loading || dead) return
    stop()
    if (!retry || seed == null) seed = Date.now() >>> 0
    loading = true
    page = 'loading'
    record = false
    run = createRun(seed)
    run.reduced = reduce()
    lastNotice = 0
    comment = nextJoke()
    if (sound) voice.prepareGreeting(comment)
    paint()
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    if (dead) return
    if (!simple && !scene) {
      try {
        const [{ createScene }, { createHighway }] = await Promise.all([
          import('./scene'),
          import('./drive/world'),
        ])
        if (dead) return
        scene = createScene(canvas)
        scene.prepareDrive(createHighway)
      } catch (error) {
        console.warn('Overhead mode', error)
        simple = unavailable = true
      }
    }
    if (simple) {
      paint()
      await new Promise((done) => requestAnimationFrame(done))
    }
    if (dead) return
    draw()
    loading = false
    countdown = 2.5
    page = 'countdown'
    last = 0
    lastDisplay = 0
    if (document.hidden) {
      pause()
      return
    }
    audio()
    say(comment, 0)
    paint()
    schedule()
  }
  function pause() {
    if (!active()) return
    quiet()
    run.paused = true
    page = 'paused'
    paint()
  }
  function resume() {
    if (page !== 'paused') return
    run.paused = false
    page = countdown ? 'countdown' : 'playing'
    last = 0
    audio()
    if (comment) say(comment, 2.5 - countdown + run.elapsed)
    paint()
    schedule()
  }
  function respond(idx) {
    if (page !== 'choice') return
    run.paused = false
    if (!choose(run, idx)) {
      run.paused = true
      return
    }
    finishOrAsk()
    if (active()) {
      last = 0
      audio()
      schedule()
    }
    paint()
  }
  function press(action, id) {
    if (!active() || held.has(id)) return
    held.set(id, action)
    if (page === 'playing' && (action === 'left' || action === 'right'))
      changeLane(run, action === 'left' ? 1 : -1)
    paint()
  }
  function release(id) {
    if (held.delete(id)) paint()
  }
  function camera() {
    if (!active() || simple) return
    run.preset = run.preset === 'chase' ? 'cabin' : 'chase'
    draw()
    paint()
  }
  function listen() {
    if (!['won', 'lost'].includes(page)) return
    voice.stop()
    caption = ''
    if (story) story = null
    else {
      sound = true
      save('sound', 'on')
      story = nextFarewell()
      voice.prepareGreeting(story)
      storyAt = performance.now()
      say(story, 0)
      schedule()
    }
    paint()
  }
  function toggleSound() {
    sound = !sound
    save('sound', sound ? 'on' : 'off')
    if (!sound) {
      voice.stop()
      road?.setActive(false)
      if (story) {
        story = null
        caption = ''
      }
    } else if (active()) {
      audio()
      if (comment) say(comment, 2.5 - countdown + run.elapsed)
    } else {
      voice.unlock()
      ding([523, 784])
    }
    paint()
  }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.code
    if (active() && keys[k]) {
      e.preventDefault()
      if (!e.repeat) press(keys[k], k)
      return
    }
    if (e.repeat) return
    if (k === 'Escape' || k === 'KeyP' || (k === 'Space' && e.target.tagName !== 'BUTTON')) {
      if (active()) {
        e.preventDefault()
        pause()
      } else if (page === 'paused') {
        e.preventDefault()
        resume()
      } else if (page === 'help') home()
    } else if (page === 'choice' && ['Digit1', 'Digit2'].includes(k))
      respond(k === 'Digit1' ? 0 : 1)
    else if (k === 'KeyC') camera()
    else if (k === 'KeyM' && !loading) toggleSound()
  }
  function blur() {
    if (active()) pause()
    if (story) listen()
  }
  const visibility = () => {
    if (document.hidden) blur()
  }
  const keyUp = (e) => release(e.code)
  const resize = () =>
    requestAnimationFrame(() => {
      if (!dead && run && !loading) draw()
    })
  canvas.addEventListener('webglcontextlost', toOverhead)
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', blur)
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', visibility)
  paint()
  return {
    home,
    start,
    press,
    release,
    toggleSound,
    pause,
    resume,
    respond,
    listen,
    camera,
    help() {
      page = 'help'
      paint()
    },
    toggleMode() {
      if (!unavailable) {
        simple = !simple
        save('display', simple ? '2d' : '3d')
        paint()
      }
    },
    dispose() {
      dead = true
      stop()
      voice.dispose()
      canvas.removeEventListener('webglcontextlost', toOverhead)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', visibility)
      scene?.dispose()
    },
  }
}
