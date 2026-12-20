// Keep this renderer independent of Three so a failed 3D import can recover too.
const pearl = new Image()
pearl.src = './overhead.png'
const views = new WeakMap()

function rect(c, color, x, y, w, h, r = 0) {
  c.fillStyle = color
  if (!r) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

function polygon(c, color, ...points) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
}

function disc(c, color, x, y, r) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}

function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  disc(c, g, x, y, r)
}

// Cache the detailed art at startup, including the gradients and glass.
function sprite(size, paint) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = size
  const c = tile.getContext('2d')
  c.translate(size / 2, size / 2)
  paint(c)
  return tile
}

function vehicle(c, color, wagon) {
  rect(c, '#00091988', -44, -91, 98, 204, 21)
  rect(c, '#0b1724', -48, -100, 96, 204, 20)
  rect(c, color, -47, -99, 94, 197, 19)
  const shine = c.createLinearGradient(-46, 0, 46, 0)
  for (const [at, tint] of [
    [0, '#ffffff88'],
    [0.16, '#ffffff0f'],
    [0.78, '#0518390d'],
    [1, '#07173199'],
  ])
    shine.addColorStop(at, tint)
  rect(c, shine, -47, -99, 94, 197, 19)
  rect(c, '#0c2030', -43, -53, 86, wagon ? 137 : 120, 15)
  polygon(c, '#355067', -38, -48, 38, -48, 30, -15, -30, -15)
  polygon(c, '#89c4df44', -38, -48, 17, -48, -18, -15, -30, -15)
  rect(c, color, -34, -12, 68, wagon ? 77 : 51, 8)
  rect(c, shine, -34, -12, 68, wagon ? 77 : 51, 8)
  for (const side of [-1, 1]) {
    const x = side * 31
    rect(c, color, 51 * side - 6, -34, 12, 10, 3)
    rect(c, '#fff3c7', x - 9, -95, 18, 6, 3)
    rect(c, '#fb344e', x - 10, 88, 20, 9, 3)
    glow(c, x, 95, 23, '#fa303f99')
    rect(c, '#ffa69a', x - 6, 92, 12, 3)
  }
}

function marker(c, coffee) {
  const ink = coffee ? '#50efff' : '#6aff99'
  glow(c, 0, 0, 94, ink + 'c7')
  disc(c, ink, 0, 0, 58)
  disc(c, '#062735', 0, 0, 52)
  if (coffee) {
    rect(c, ink, 6, -9, 31, 28, 11)
    rect(c, '#062735', 11, -2, 19, 14, 6)
    rect(c, ink, -29, -12, 49, 39, [2, 2, 14, 14])
    rect(c, ink, -30, 31, 56, 4, 2)
    for (const x of [-16, -4, 8]) {
      c.beginPath()
      c.moveTo(x, -18)
      c.bezierCurveTo(x + 7, -26, x - 8, -27, x, -36)
      c.strokeStyle = '#ddffff'
      c.lineWidth = 5
      c.stroke()
    }
  } else {
    c.textAlign = 'center'
    c.font = 'bold 86px Arial, sans-serif'
    c.fillStyle = ink
    c.fillText('$', 0, 29)
  }
}

function pit(c) {
  glow(c, 0, 0, 95, '#ff833699')
  polygon(c, '#ffac5a', -68, 7, -48, -29, -14, -38, 9, -28, 45, -34, 68, 7, 33, 31, -26, 35)
  polygon(c, '#060b17', -62, 8, -44, -25, -15, -34, 9, -24, 43, -29, 61, 6, 31, 27, -24, 30)
  polygon(
    c,
    '#623828',
    -61,
    8,
    -44,
    -24,
    -15,
    -34,
    9,
    -24,
    42,
    -28,
    60,
    6,
    31,
    -12,
    -9,
    -7,
    -19,
    -14,
  )
  for (const x of [-57, 57]) {
    const y = x < 0 ? -8 : 34
    rect(c, '#291f22', x - 23, y - 7, 46, 11, 4)
    polygon(c, '#ff651b', x - 21, y, x - 4, y - 50, x + 4, y - 50, x + 21, y)
    polygon(c, '#fffce1', x - 14, y - 19, x - 10, y - 32, x + 10, y - 32, x + 14, y - 19)
    rect(c, '#ff9b47', x - 22, y - 6, 44, 6, 3)
  }
}

function canopy(c, index) {
  const colors = [
    ['#0b292e', '#16453c', '#225b48', '#427659'],
    ['#0c2934', '#18403f', '#21524d', '#347363'],
    ['#172c31', '#364d3f', '#49684a', '#75875d'],
  ][index]
  disc(c, '#05162666', 5, 6, 51)
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4
    const r = 38 - 1.5 * i
    const x = r * Math.cos(a) - 6
    const y = r * Math.sin(a) - 6
    disc(c, colors[Math.floor(i / 5.5)], x, y, 14 + 6 * Math.sin(i * 7))
  }
}

let art
function createArt() {
  return {
    trees: [0, 1, 2].map((i) => sprite(128, (c) => canopy(c, i))),
    cars: [
      '#de5148',
      '#5789b1',
      '#ffae43',
      '#81949f',
      '#4163ad',
      '#63acac',
      '#e56a42',
      '#b0c6cc',
    ].map((color, i) => sprite(232, (c) => vehicle(c, color, i % 2))),
    coffee: sprite(192, (c) => marker(c, true)),
    cash: sprite(192, (c) => marker(c, false)),
    pothole: sprite(192, pit),
    lantern: sprite(192, (c) => glow(c, 0, 0, 94, '#ffd79340')),
  }
}

// World distances stay in metres. Compress the far end of the road so the
// next 100 m are visible while keeping the immediate collision area legible.
function makeView(canvas, w, h, ratio) {
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const c = canvas.getContext('2d', { alpha: false })
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  const unit = Math.min(w / 21, h / 31)
  const py = h * 0.68
  const center = w * 0.46
  const scale = (y) => unit * (1 + (0.67 * (y - py)) / py)
  const x = (z, y) => center + (6.33 - z) * scale(y)
  const focus = py / unit
  const y = (meters) => py * (1 - meters / (focus + (1 - focus / 100) * Math.abs(meters)))
  const fade = c.createLinearGradient(0, 0, 0, h)
  for (const [at, tint] of [
    [0, '#081628da'],
    [0.26, '#1532480e'],
    [0.68, '#11294600'],
    [1, '#020c1ccc'],
  ])
    fade.addColorStop(at, tint)
  return { w, h, ratio, c, py, scale, x, y, fade }
}

function highway(v, distance, target) {
  const { w, h, c, scale, x, y } = v
  const strip = (z, width, color, a = 0, b = h) => {
    const left = z + width / 2,
      right = z - width / 2
    polygon(c, color, x(left, a), a, x(right, a), a, x(right, b), b, x(left, b), b)
  }
  const stamp = (asset, px, py, size) =>
    c.drawImage(asset, px - size / 2, py - size / 2, size, size)

  rect(c, '#102e34', 0, 0, w, h)
  strip(6.33, 29, '#233f3e')
  strip(6.33, 24.6, '#395449')
  // Each row has stable world coordinates, even across restarts.
  for (let i = Math.ceil((distance + 118) / 6); i >= (distance - 34) / 6; i--) {
    const row = y(i * 6 - distance)
    const m = scale(row)
    for (const side of [-1, 1]) {
      const edge = x(6.33 + side * 10.8, row)
      for (let j = 0; j < 9; j++) {
        const px = edge - side * (j * 5.8 + 3 + Math.sin(i * 3.7 + side * j)) * m
        if (px < -7 * m || px > w + 7 * m) break
        const tree = art.trees[Math.abs(i * 13 + j * 7 + side) % 3]
        stamp(tree, px, row + m * Math.cos(i * 4.2 + j) * 2, m * (10 + 2.5 * Math.sin(i + j * 33)))
      }
    }
  }
  strip(6.33, 20.4, '#142434')
  strip(6.33, 18.9, '#263649')
  strip(1.83, 7.32, '#38495c')
  strip(10.83, 7.32, '#2d3d4c')
  for (const z of [0, 3.66, 9, 12.66]) {
    for (const side of [-1, 1]) strip(z + side * 0.8, 0.57, '#07111f14')
  }
  for (const z of [-1.83, 14.49]) strip(z, 0.13, '#cad5db')
  for (const z of [5.49, 7.17]) strip(z, 0.12, '#f4bf54')
  for (const z of [6.33, -3.4, 16.06]) {
    strip(z, 0.54, '#122232')
    strip(z, 0.32, '#586877')
    strip(z + 0.09, 0.11, '#a4b0af')
  }
  for (let i = Math.floor((distance - 27) / 10); i * 10 < distance + 110; i++) {
    const s = i * 10 - distance
    const row = y(s)
    const m = scale(row)
    for (const z of [1.83, 10.83]) strip(z, 0.14, '#e6edf0', y(s + 3.4), row)
    for (const z of [-3.4, 6.33, 16.06]) {
      const px = x(z, row)
      const bright = i % 3 === 0
      if (bright) stamp(art.lantern, px, row, m * 9)
      rect(c, '#1c2c38', px - 0.24 * m, row, 0.48 * m, 0.52 * m)
      rect(c, bright ? '#ffe19d' : '#cb8443', px - 0.18 * m, row, 0.36 * m, 0.27 * m)
    }
    if (i > 0 && i % 10 === 0 && i * 10 < target - 15) {
      const px = Math.min(w - 27, x(-4.32, row))
      const size = Math.max(11, Math.min((w - px - 2) / 2.25, m * 0.71))
      rect(c, '#c8ede5', px - 2.25 * size, row - size, 4.5 * size, 2 * size, 3)
      rect(c, '#126456', px - 2.25 * size + 1, row - size + 1, 4.5 * size - 2, 2 * size - 2, 3)
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px sans-serif'
      c.fillText(i * 10 + ' m', px, row + size * 0.35)
    }
  }
  if (target - distance < 120) {
    const row = y(target - distance)
    const m = scale(row)
    const left = x(5.49, row),
      step = (m * 7.32) / 16
    for (let j = 0; j < 32; j++)
      rect(
        c,
        (j + (j >> 4)) % 2 ? '#f2f5ea' : '#112033',
        left + step * (j % 16),
        row + ((j >> 4) - 1) * step,
        step + 0.5,
        step + 0.5,
      )
  }
}

function finish(v, distance) {
  if (distance >= 120) return
  const { x, y, c, scale } = v
  const line = y(distance)
  const row = line - 1.8 * scale(line)
  const m = scale(row)
  const left = x(5.49, row)
  for (const z of [5.76, -2.1]) {
    const px = x(z, row)
    const foot = x(z, line)
    polygon(
      c,
      '#93a7b0',
      px - m * 0.1,
      row - m,
      px + m * 0.1,
      row - m,
      foot + m * 0.1,
      line,
      foot - m * 0.1,
      line,
    )
    rect(c, '#ffd457', foot - m * 0.18, line - m * 0.22, m * 0.36, m * 0.44)
  }
  rect(c, '#101a2d', left - m / 2, row - 2.8 * m, 8.32 * m, 1.85 * m, 0.22 * m)
  rect(c, '#ffd457', left - m / 2, row - 2.8 * m, 8.32 * m, 0.15 * m)
  c.fillStyle = '#fff5cc'
  c.font = 'bold ' + 1.24 * m + 'px sans-serif'
  c.textAlign = 'center'
  c.fillText('FINISH', left + 3.66 * m, row - 1.39 * m)
}

export function drawFallback(canvas, d) {
  if (!art) art = createArt()
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2200000 / (w * h)))
  let view = views.get(canvas)
  if (!view || view.w !== w || view.h !== h || view.ratio !== ratio) {
    view = makeView(canvas, w, h, ratio)
    views.set(canvas, view)
  }
  const { c, x, y, py, scale, fade } = view
  highway(view, d.distance, d.game.target)

  for (const obj of d.game.hazards) {
    if (obj.x < -115 || obj.x > 23) continue
    const row = y(-obj.x)
    const size = Math.max(32, scale(row) * 3.25)
    c.drawImage(art[obj.kind], x(obj.z, row) - size / 2, row - size / 2, size, size)
  }
  for (let i = 0; i < d.spots.length; i++) {
    const spot = d.spots[i]
    if (spot.x < -115 || spot.x > 23) continue
    const row = y(-spot.x),
      size = 5.12 * scale(row)
    c.save()
    c.translate(x(spot.z, row), row)
    c.transform(1, 0, ((6.33 - spot.z) * scale(py) * 0.67) / py, 1, 0, 0)
    if (spot.z > 6.33) c.rotate(Math.PI)
    c.drawImage(art.cars[i % art.cars.length], -size / 2, -size / 2, size, size)
    c.restore()
  }
  finish(view, d.game.target - d.distance)
  rect(c, fade, 0, 0, w, h)
  c.save()
  c.translate(x(d.offset, py), py)
  c.transform(1, 0, ((6.33 - d.offset) * scale(py) * 0.67) / py, 1, 0, 0)
  c.rotate(-d.yaw)
  c.scale(scale(py), scale(py))
  rect(c, '#05111cd9', -0.94, -2.19, 2.14, 4.67, 0.53)
  if (pearl.naturalWidth) c.drawImage(pearl, -1.1, -2.29, 2.2, 4.58)
  else c.drawImage(art.cars[7], -2.63, -2.63, 5.26, 5.26)
  for (const side of [-1, 1]) {
    const px = 0.74 * side
    const signal = d.blink === -side
    rect(c, signal ? '#ffba32' : '#ff3a4f', px - 0.15, 2.04, 0.3, 0.12, 0.05)
    glow(c, px, 2.11, d.braking ? 1.05 : 0.48, signal ? '#ffba32ee' : '#ff3043bc')
    glow(c, px, -2.11, 0.69, '#d2ffff95')
  }
  c.restore()
}
