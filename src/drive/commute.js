// Distances are metres along the road. Pearl faces -X. The passing lane is +Z.
const width = 3.66
const mph = 0.44704
const step = 1 / 60
const clearance = 5.25
const target = 2100
const checkpoints = [0.2, 0.48, 0.75]
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

function option(label, changes) {
  const effect = Object.entries(changes)
    .map(([key, amount]) => {
      const n = (amount > 0 ? '+' : '−') + (key === 'cash' ? '$' : '') + Math.abs(amount)
      return n + (key === 'remaining' ? 's' : key === 'cash' ? '' : ' ' + key)
    })
    .join(' · ')
  return { label, effect, changes }
}

const dilemmas = [
  {
    title: 'Exact change only',
    body: 'The Turnpike wants money. The cup holder offers three nickels and a loose Advil.',
    options: [
      option('Use E-ZPass', { cash: -18, remaining: 5 }),
      option('Take the scenic jughandle', { remaining: -4, sanity: 12 }),
    ],
  },
  {
    title: 'Quick sync?',
    body: 'Your boss moved standup up ten minutes. The first agenda item is punctuality.',
    options: [
      option('Accept the invite', { sanity: -14, cash: 20 }),
      option('Suggest an email', { remaining: 6, cash: -12 }),
    ],
  },
  {
    title: 'Service plaza',
    body: 'Pearl needs fuel. You need a breakfast sandwich the size of a hubcap.',
    options: [
      option('Fill the tank', { cash: -22, fuel: 28 }),
      option('Order the Taylor ham', { remaining: -3, sanity: 22 }),
    ],
  },
  {
    title: 'A sign from above',
    body: 'A billboard asks if you love what you do. The next one offers cash for cars.',
    options: [
      option('Believe in the mission', { sanity: -12, remaining: 6 }),
      option('Imagine a flower shop', { remaining: -2, sanity: 18 }),
    ],
  },
  {
    title: 'Mandatory fun',
    body: 'Payroll is collecting for a team outing. You already spend forty hours together.',
    options: [
      option('Sponsor the bowling shoes', { cash: -20, sanity: 15 }),
      option('Claim a prior commitment', { sanity: -8, remaining: 4 }),
    ],
  },
  {
    title: 'Route 3 poetry',
    body: 'The car ahead has a bumper sticker. You can just make out “My other car is...”',
    options: [
      option('Read the whole thing', { remaining: -3, sanity: 16 }),
      option('Write a better ending', { sanity: -7, cash: 18 }),
    ],
  },
  {
    title: 'Check engine',
    body: 'Pearl makes a noise. The radio has a knob designed for this exact situation.',
    options: [
      option('Visit the mechanic', { cash: -28, health: 32 }),
      option('Turn it up', { health: -8, sanity: 14 }),
    ],
  },
  {
    title: 'Out of office',
    body: 'A beach exit appears. For one beautiful second you forget your password.',
    options: [
      option('Take one lap of the shore', { fuel: -8, sanity: 22 }),
      option('Remember the mortgage', { sanity: -12, remaining: 5 }),
    ],
  },
  {
    title: 'Reserved parking',
    body: 'An empty spot by the door costs more per hour than your first job paid.',
    options: [
      option('Reserve it anyway', { cash: -24, remaining: 7 }),
      option('Walk from the back lot', { remaining: -4, sanity: 15 }),
    ],
  },
  {
    title: 'Full service',
    body: 'A gas station promises full service. Nobody has asked how you are in weeks.',
    options: [
      option('Stay for the conversation', { remaining: -4, fuel: 22, sanity: 8 }),
      option('Just the regular', { cash: -15, fuel: 16 }),
    ],
  },
]

export function createRun(seed = Date.now()) {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  // Mix adjacent seeds before selecting the opening dilemma.
  random()
  random()
  const deck = [...dilemmas]
  const events = checkpoints.map(() => deck.splice(Math.floor(random() * deck.length), 1)[0])
  const hazards = []
  for (let at = 98; at < target - 35; at += 88 + random() * 36) {
    const id = hazards.length
    const kind = ['coffee', 'pothole', 'cash', 'pothole', 'coffee', 'cash'][id % 6]
    hazards.push({ id, at, x: -at, kind, z: random() < 0.5 ? width : 0 })
  }

  // Stagger traffic so either lane leaves an escape route. Each of the two
  // forward lanes is ordered from front to rear for braking propagation.
  function lane(z, count, speed, first, spacing) {
    return Array.from({ length: count }, (_, i) => ({
      x: -(first + spacing * i + (random() - 0.5) * spacing * 0.23),
      wave: random() * Math.PI * 2,
      z,
      speed,
      travel: 0,
      wrap: 0,
      passed: false,
      hit: false,
    })).reverse()
  }
  const pace = 14.3 + random() * 1.6
  const lanes = [
    lane(width, 14, pace, -177, 154),
    lane(9, 9, -24, -231, 60),
    lane(12.66, 7, -21, -215, 540 / 7),
    lane(0, 14, pace, -88, 154),
  ]
  const drive = {
    preset: 'chase',
    paused: false,
    elapsed: 0,
    distance: 0,
    speed: 40 * mph,
    mph: 40,
    lanes,
    spots: lanes.flat(),
    pace,
    offset: 0,
    yaw: 0,
    pass: null,
    signal: 0,
    blink: 0,
    throttle: 0.15,
    brake: 0,
    foot: 0,
    load: 0,
    pitch: 0,
    braking: false,
    run: { events, checkpoint: 0, pending: 0, bonus: 0, serial: 0, noticeUntil: 0, recover: 0 },
    game: {
      target,
      remaining: 90,
      sanity: 100,
      health: 100,
      fuel: 100,
      cash: 100,
      score: 0,
      hits: 0,
      passes: 0,
      status: 'playing',
      reason: '',
      event: null,
      notice: null,
      hazards,
    },
  }
  sense(drive)
  return drive
}

function notify(d, text, kind) {
  d.game.notice = { id: ++d.run.serial, text, kind }
  d.run.noticeUntil = d.elapsed + 2
}

function sense(d) {
  d.leader = null
  d.ahead = d.behind = Infinity
  for (const car of d.spots) {
    if (Math.abs(car.z - d.offset) > 2.3) continue
    if (car.x >= 0) d.behind = Math.min(d.behind, car.x)
    else if (-car.x < d.ahead) {
      d.ahead = -car.x
      d.leader = car
    }
  }
}

export function changeLane(d, dir) {
  if (d.paused || d.game.status !== 'playing' || d.pass || Math.abs(dir) !== 1) return false
  const dest = d.offset + dir * width
  if (dest < 0 || dest > width) return false
  for (const car of d.spots) {
    if (car.z !== dest) continue
    // At ~0.47 s the two bodies first overlap laterally. Reject a merge
    // across another car's bumper instead of scoring a hit in empty air.
    const closing = Math.max(0, d.speed - car.speed)
    if (car.x + closing * 0.47 + 0.6 > -clearance && car.x < 7) {
      notify(d, 'Car alongside. Wait for a gap.', 'info')
      return false
    }
  }
  d.pass = { started: d.elapsed, returning: dir < 0, warning: 0.06, duration: 0.92, dest }
  d.signal = d.blink = dir
  return true
}

function steer(d) {
  if (!d.pass) return
  const { started, warning, duration, returning, dest } = d.pass
  const age = d.elapsed - started
  const t = clamp((age - warning) / duration, 0, 1)
  const progress = t ** 3 * (10 + t * (-15 + 6 * t))
  const lateral = (d.signal * width * 30 * t ** 2 * (1 - t) ** 2) / duration
  d.offset = width * (returning ? 1 - progress : progress)
  d.yaw = Math.atan2(lateral, Math.max(32, d.speed))
  d.blink = age % 0.62 < 0.33 ? d.signal : 0
  if (t >= 1) {
    d.offset = dest
    d.signal = d.blink = d.yaw = 0
    d.pass = null
  }
}

function pedals(d, input) {
  const braking = input.brake || d.elapsed < d.run.recover
  const goal = braking ? 0 : (input.gas ? 72 : 40) * mph
  const delta = goal - d.speed
  const acceleration = clamp(delta * 2.2, braking ? -10.5 : -2.8, input.gas ? 5.4 : 3.5)
  d.load += (acceleration - d.load) * 0.16
  const pressure = braking ? 1 : clamp(-d.load / 10.5, 0, 1)
  d.foot = clamp(d.foot + (pressure > 0.01 ? 1 : -1) * step * 8, 0, 1)
  d.brake = d.foot === 1 ? pressure : 0
  d.throttle = d.foot === 0 ? clamp(0.15 + d.load / 6, 0, 1) : 0
  d.braking = braking || d.load < -0.2
  const next = clamp(d.speed + d.load * step, 0, 72 * mph)
  const dx = (next + d.speed) * 0.5 * step
  d.speed = next
  return dx
}

function traffic(d, dx) {
  const g = d.game
  for (const lane of d.lanes) {
    if (lane[0].speed < 0) continue
    const occupied = Math.abs(lane[0].z - d.offset) <= 2.3 || lane[0].z === d.pass?.dest
    let front
    for (const car of lane) {
      let speed = d.pace + 0.9 * Math.sin(car.wave + d.elapsed * 0.24)
      // Queues stay behind Pearl even under sustained braking. Reserve the
      // destination lane from the moment a manual change is accepted.
      if (front) speed = Math.min(speed, front.speed + (car.x - front.x - 11) * 0.8)
      if (occupied && car.x > 0) speed = Math.min(speed, d.speed + (car.x - 11) * 0.8)
      car.speed = Math.max(0, speed)
      front = car
      if (!occupied || car.x >= 0) continue
      const room = -car.x - clearance + car.speed * step
      if (dx <= room) continue
      dx = Math.max(0, room)
      if (!car.hit) {
        car.hit = true
        g.hits++
        g.health -= 24
        g.sanity -= 12
        g.cash -= 12
        d.run.bonus -= 125
        d.run.recover = d.elapsed + 0.42
        d.load = -9
        d.speed = car.speed * 0.72
        d.braking = true
        notify(d, 'Fender bender! −24 health · −$12', 'bad')
      } else {
        d.speed = Math.min(car.speed, d.speed)
        d.load = Math.min(0, d.load)
      }
    }
  }
  d.distance += dx
  for (const car of d.spots) {
    const before = car.x
    car.travel += car.speed * step
    car.x += dx - car.speed * step
    if (car.speed < 0) {
      if (car.x > 270) {
        car.x -= 540
        car.wrap++
      }
    } else if (!car.passed && car.x >= clearance && before < clearance) {
      car.passed = true
      if (!car.hit) {
        g.passes++
        d.run.bonus += 100
        if (!g.notice) notify(d, 'Clean pass +100', 'good')
      }
    }
  }
  sense(d)
  return dx
}

function pickups(d) {
  const g = d.game
  for (let i = g.hazards.length - 1; i >= 0; i--) {
    const h = g.hazards[i]
    h.x = d.distance - h.at
    if (h.x < -1.8) continue
    if (Math.abs(h.z - d.offset) > 1.65) {
      if (h.x > 10) g.hazards.splice(i, 1)
      continue
    }
    g.hazards.splice(i, 1)
    if (h.x > 1) continue
    if (h.kind === 'pothole') {
      const damage = d.mph < 40 ? 4 : 12
      g.health -= damage
      d.pitch += 0.027
      d.run.bonus -= 40
      notify(d, 'Jersey pothole! −' + damage + ' health', 'bad')
    } else if (h.kind === 'coffee') {
      g.sanity += 16
      d.run.bonus += 50
      notify(d, 'Coffee +16 sanity', 'good')
    } else {
      g.cash += 16
      d.run.bonus += 50
      notify(d, 'Found $16', 'good')
    }
  }
}

// Apply the same caps and terminal conditions to driving and event effects.
function evaluate(d) {
  const g = d.game
  for (const key of ['sanity', 'health', 'fuel']) g[key] = clamp(g[key], 0, 100)
  g.cash = Math.max(0, g.cash)
  g.remaining = Math.max(0, g.remaining)
  g.score = Math.max(0, Math.floor(d.distance + 1e-7) + d.run.bonus)
  if (!g.health) g.reason = 'Pearl needs a tow. The meeting can wait.'
  else if (!g.sanity) g.reason = 'You took a mental health day.'
  else if (!g.fuel) g.reason = 'Empty tank. Plenty of time to think.'
  else if (g.remaining < 1e-8) {
    g.remaining = 0
    g.reason = 'Standup started without you.'
  } else if (d.distance >= g.target) {
    g.status = 'won'
    g.reason = 'You made it. The meeting was canceled.'
    g.score += Math.round(g.remaining * 20 + g.sanity * 3 + 2 * (g.cash + g.health + g.fuel))
    return
  } else return
  g.status = 'lost'
}

export function choose(d, idx) {
  const g = d.game
  if (d.paused || g.status !== 'choice' || !Number.isInteger(idx)) return false
  const answer = g.event.options[idx]
  if (!answer || g.cash + (answer.changes.cash || 0) < 0) return false
  for (const [key, delta] of Object.entries(answer.changes)) g[key] += delta
  g.status = 'playing'
  g.event = null
  notify(d, answer.effect, 'info')
  evaluate(d)
  return true
}

export function tickRun(d, dt, input = {}) {
  const { game: g, run } = d
  if (d.paused || g.status !== 'playing' || !(dt > 0) || !Number.isFinite(dt)) return
  run.pending += dt
  while (run.pending + 1e-10 >= step) {
    run.pending -= step
    d.elapsed += step
    if (d.elapsed >= run.noticeUntil) g.notice = null
    steer(d)
    const dx = traffic(d, Math.min(pedals(d, input), g.target - d.distance))
    d.mph = d.speed / mph
    d.pitch += (-0.0036 * d.load - d.pitch) * 0.12
    g.remaining -= step
    g.sanity -= step * 0.9
    g.fuel -= dx * 0.038 + step * (0.04 + 0.15 * (d.mph / 72) ** 3)
    pickups(d)
    evaluate(d)
    if (g.status === 'playing' && d.distance >= g.target * checkpoints[run.checkpoint]) {
      g.status = 'choice'
      g.event = run.events[run.checkpoint++]
      g.notice = null
    }
    if (g.status !== 'playing') {
      run.pending = 0
      return
    }
  }
}
