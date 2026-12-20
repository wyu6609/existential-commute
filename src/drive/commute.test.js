import test from 'node:test'
import assert from 'node:assert/strict'
import { createRun, tickRun, changeLane, choose } from './commute.js'

const gas = { gas: true }
const brake = { brake: true }

test('seeded traffic, dilemmas and pickups reproduce across frame rates', () => {
  const a = createRun(100)
  const b = createRun(100)
  const c = createRun(101)
  assert.deepEqual(a, b)
  assert.notDeepEqual(a.game.hazards, c.game.hazards)
  for (const d of [a, b]) {
    assert.equal(d.offset, 0)
    assert.equal(d.mph, 40)
    assert.ok(!changeLane(d, -1))
    assert.ok(changeLane(d, 1))
    assert.ok(!changeLane(d, 1))
    assert.equal(d.blink, 1)
  }
  for (let i = 0; i < 3 * 24; i++) tickRun(a, 1 / 24, gas)
  for (let i = 0; i < 3 * 120; i++) tickRun(b, 1 / 120, gas)
  assert.equal(a.distance, b.distance)
  assert.equal(a.offset, 3.66)
  assert.equal(a.signal, 0)
  assert.deepEqual(a.game, b.game)
  assert.deepEqual(a.spots, b.spots)
  a.paused = true
  const snapshot = structuredClone(a)
  tickRun(a, 5, brake)
  assert.ok(!changeLane(a, -1))
  assert.deepEqual(a, snapshot)
})

test('stopping, coasting, oncoming traffic and the deadline share one clock', () => {
  const d = createRun(5)
  const opposing = d.lanes[1][3]
  const initialX = opposing.x
  tickRun(d, 1)
  assert.equal(d.mph, 40)
  assert.ok(opposing.x > initialX && opposing.travel < 0)
  tickRun(d, 0.5, brake)
  assert.ok(d.braking && d.brake > 0 && d.throttle === 0 && d.pitch > 0)
  tickRun(d, 88.5, brake)
  assert.equal(d.game.status, 'lost')
  assert.equal(d.game.remaining, 0)
  assert.equal(d.game.passes, 0)
  assert.equal(d.game.hits, 0)
  assert.ok(d.mph < 0.001)
  assert.ok(d.behind >= 10)
  assert.equal(d.offset, 0)
})

test('a rear-end impact costs once and permits manual recovery', () => {
  const d = createRun(19)
  tickRun(d, 9, gas)
  assert.equal(d.game.hits, 1)
  assert.equal(d.game.health, 76)
  assert.equal(d.offset, 0)
  assert.ok(d.ahead >= 5.24)
  assert.ok(changeLane(d, 1))
  tickRun(d, 3, gas)
  assert.equal(d.offset, 3.66)
  assert.equal(d.game.passes, 0)
  assert.ok(d.mph > 55)
})

test('a car alongside blocks a merge without issuing an impact penalty', () => {
  const d = createRun(51)
  d.lanes[0][12].x = -2
  assert.ok(!changeLane(d, 1))
  assert.equal(d.game.notice.kind, 'info')
  assert.equal(d.game.hits, 0)
  assert.equal(d.offset, 0)
})

test('coffee, cash and potholes apply once in the occupied lane', () => {
  const d = createRun(12)
  const g = d.game
  g.sanity = 60
  g.hazards = ['coffee', 'cash', 'pothole', 'pothole'].map((kind, id) => ({
    kind,
    id,
    at: 3 + id * 8,
    z: id === 3 ? 3.66 : 0,
  }))
  tickRun(d, 2.5)
  assert.equal(g.health, 88)
  assert.equal(g.cash, 116)
  assert.ok(g.sanity > 73 && g.sanity < 74)
  assert.equal(g.hazards.length, 0)
  assert.equal(g.score, Math.floor(d.distance) + 60)
})

test('each resource can end the commute and the result cannot advance', () => {
  for (const key of ['sanity', 'health', 'fuel', 'remaining']) {
    const d = createRun(333)
    d.game[key] = 0
    tickRun(d, 0.1)
    assert.equal(d.game.status, 'lost')
    assert.ok(d.game.reason)
    const frozen = structuredClone(d)
    tickRun(d, 5, gas)
    assert.ok(!choose(d, 0))
    assert.ok(!changeLane(d, 1))
    assert.deepEqual(d, frozen)
  }
})

test('a bot making early, deliberate passes can win across seeded routes', () => {
  const pool = new Set()
  for (let seed = 0; seed < 24; seed++) {
    const d = createRun(seed)
    const g = d.game
    const titles = new Set()
    while (g.status === 'playing' || g.status === 'choice') {
      assert.ok(d.elapsed < 115)
      if (g.status === 'choice') {
        titles.add(g.event.title)
        pool.add(g.event.title)
        assert.ok(g.event.options.every((o) => o.label && o.effect))
        const frozen = structuredClone(d)
        tickRun(d, 60, gas)
        assert.ok(!changeLane(d, 1))
        assert.ok(!choose(d, 7))
        assert.deepEqual(d, frozen)
        const safe = g.event.options.findIndex((o) => !(o.changes.fuel < 0))
        assert.ok(choose(d, safe))
        assert.ok(!choose(d, safe))
        continue
      }
      if (d.ahead < 35) changeLane(d, d.offset === 0 ? 1 : -1)
      tickRun(d, 0.1, { gas: d.mph < 61 })
      assert.ok(d.mph <= 72 && d.mph >= 0)
      assert.ok(d.offset >= 0 && d.offset <= 3.66)
      assert.ok(d.ahead >= 5.24 && d.behind >= 5.24)
    }
    assert.equal(g.status, 'won', 'seed ' + seed + ' ' + g.reason)
    assert.equal(d.distance, g.target)
    assert.ok(g.score > 3000)
    assert.equal(g.hits, 0)
    assert.ok(g.passes >= 8)
    assert.equal(titles.size, 3)
    assert.ok(d.elapsed > 75 && d.elapsed < 80)
  }
  assert.equal(pool.size, 10)
})

test('insufficient funds block a purchase without resuming the timer', () => {
  const d = createRun(1)
  const g = d.game
  g.cash = 1
  g.status = 'choice'
  g.event = { options: [{ changes: { cash: -12 } }, { changes: { remaining: 5 } }] }
  assert.equal(choose(d, 0), false)
  assert.equal(g.status, 'choice')
  assert.equal(choose(d, 1), true)
  assert.equal(g.remaining, 95)
  assert.equal(g.cash, 1)
})
