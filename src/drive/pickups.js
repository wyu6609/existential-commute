import * as T from 'three'

// Build each model just once. In model coordinates +Z faces the driver,
// +X points across the roadway and Y is height above the pavement.
const turn = Math.PI / 2
function solid(parent, geometry, color, x, y, z) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ color, fog: false, toneMapped: false }),
  )
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function decal(parent, w, h, draw, x, y, z, floor = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w > 4 ? 1024 : 256
  canvas.height = Math.round((canvas.width * h) / w)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / 256, canvas.height / 256)
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = solid(parent, new T.PlaneGeometry(w, h), 0xffffff, x, y, z)
  mesh.material.setValues({ map, transparent: true, depthWrite: false })
  if (floor) {
    mesh.rotation.x = -turn
    // Maintain separation from asphalt at grazing angles, even in the cabin.
    mesh.material.setValues({
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  }
  return mesh
}

function glow(c, color, center) {
  const gradient = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, center)
  gradient.addColorStop(0.62, color + 'b0')
  gradient.addColorStop(1, color + '00')
  c.fillStyle = gradient
  c.fillRect(0, 0, 256, 256)
}

function coffee(parent) {
  // Tapered takeout cup, kraft jacket, ridged lid and coffee-bean stamp.
  const cup = new T.Group()
  cup.rotation.z = -0.13
  parent.add(cup)
  const band = (top, bottom, h, y, color) =>
    solid(cup, new T.CylinderGeometry(top, bottom, h, 24), color, 0, y, 0)
  band(0.59, 0.415, 1.39, -0.1, 0xfff7dc)
  band(0.578, 0.494, 0.65, -0.1, 0xec8c36)
  band(0.628, 0.64, 0.115, 0.607, 0x261630)
  band(0.535, 0.575, 0.14, 0.73, 0x573345)
  band(0.55, 0.55, 0.045, 0.817, 0x936455)
  decal(
    cup,
    0.55,
    0.55,
    (c) => {
      c.translate(128, 128)
      c.rotate(0.55)
      c.fillStyle = '#48211f'
      c.beginPath()
      c.ellipse(0, 0, 82, 117, 0, 0, 2 * Math.PI)
      c.fill()
      c.strokeStyle = '#ffc474'
      c.lineWidth = 15
      c.beginPath()
      c.moveTo(-5, -117)
      c.bezierCurveTo(61, -22, -64, 19, 8, 117)
      c.stroke()
    },
    0,
    -0.1,
    0.57,
  ).rotation.x = 0.125
}

function cash(parent) {
  const coin = new T.CylinderGeometry(1.03, 1.03, 0.26, 48)
  solid(parent, coin, 0xffbd25, 0, 0, 0).rotation.x = turn
  decal(
    parent,
    2.06,
    2.06,
    (c) => {
      const green = c.createLinearGradient(0, 0, 60, 248)
      green.addColorStop(0, '#99ff4c')
      green.addColorStop(0.45, '#1bee7e')
      green.addColorStop(1, '#00b462')
      c.fillStyle = green
      c.strokeStyle = '#fff780'
      c.lineWidth = 11
      c.beginPath()
      c.arc(128, 128, 122, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.textAlign = 'center'
      c.font = 'bold 200px sans-serif'
      c.fillStyle = '#074d37'
      c.fillText('$', 128, 201)
      c.fillStyle = '#fffbd0'
      c.fillText('$', 128, 193)
    },
    0,
    0,
    0.135,
  )
}

function reward(kind) {
  const root = new T.Group()
  const token = new T.Group()
  token.name = 'cue'
  root.add(token)
  const java = kind === 'coffee'
  const neon = java ? '#04eaff' : '#47ff78'
  decal(
    token,
    4.2,
    4.2,
    (c) => {
      glow(c, neon, neon)
      c.fillStyle = java ? '#05547f' : '#056944'
      c.beginPath()
      c.arc(128, 128, 79, 0, 2 * Math.PI)
      c.fill()
    },
    0,
    0,
    -0.18,
  )
  solid(token, new T.TorusGeometry(1.295, 0.105, 8, 48), neon, 0, 0, 0)
  solid(token, new T.TorusGeometry(1.295, 0.036, 6, 48), 0xf8ffff, 0, 0, 0.092)
  if (java) coffee(token)
  else cash(token)
  decal(
    root,
    3.3,
    3.3,
    (c) => {
      glow(c, neon, '#0b2634bc')
      c.strokeStyle = neon
      c.lineWidth = 9
      c.beginPath()
      c.arc(128, 128, 82, 0, 2 * Math.PI)
      c.stroke()
    },
    0,
    0.012,
    0,
    true,
  )
  return root
}

function pothole() {
  const root = new T.Group()
  decal(
    root,
    3.32,
    4.35,
    (c) => {
      // Layer irregular, concentric fractures over the surrounding pavement.
      const edge = Array.from({ length: 45 }, (_, i) => 0.92 + Math.sin(i * 28.3) * 0.135)
      for (const [r, y, color] of [
        [103, 127, '#19171a'],
        [99, 127, '#929092'],
        [90, 127, '#322f31'],
        [83, 135, '#08080e'],
      ]) {
        c.fillStyle = color
        c.beginPath()
        edge.forEach((k, i) => {
          const a = (i * Math.PI * 2) / edge.length
          c.lineTo(128 + Math.cos(a) * k * r, y + Math.sin(a) * k * r * 0.66)
        })
        c.fill()
      }
      for (const y of [26, 212]) {
        c.strokeStyle = '#ff8423'
        c.lineWidth = 14
        for (let x = 15; x < 240; x += 46) {
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + 19, y + 17)
          c.lineTo(x + 38, y)
          c.stroke()
        }
      }
    },
    0,
    0.018,
    0,
    true,
  )
  const cone = new T.Group()
  solid(cone, new T.BoxGeometry(0.69, 0.095, 0.69), 0x191722, 0, 0.0475, 0)
  solid(cone, new T.CylinderGeometry(0.05, 0.32, 1.02, 12), 0xff5504, 0, 0.6, 0)
  solid(cone, new T.CylinderGeometry(0.137, 0.194, 0.21, 12), 0xfffadc, 0, 0.695, 0)
  cone.position.set(-1.16, 0, 0.51)
  root.add(cone)
  const right = cone.clone()
  right.position.x = 1.16
  root.add(right)
  const warning = decal(
    root,
    3.18,
    2.85,
    (c) => {
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(128, 29)
      c.lineTo(229, 222)
      c.lineTo(27, 222)
      c.closePath()
      c.fillStyle = '#ffb11b'
      c.fill()
      for (const [width, color] of [
        [42, '#361b21'],
        [31, '#ff5500'],
        [9, '#ffeb90'],
      ]) {
        c.lineWidth = width
        c.strokeStyle = color
        c.stroke()
      }
      c.fillStyle = '#271619'
      c.beginPath()
      c.roundRect(113, 92, 30, 71, 10)
      c.fill()
      c.beginPath()
      c.arc(128, 184, 15, 0, 2 * Math.PI)
      c.fill()
    },
    0,
    2.12,
    0,
  )
  warning.name = 'cue'
  return root
}

function finishLine() {
  const root = new T.Group()
  for (const x of [-4, 4]) {
    const mast = solid(root, new T.BoxGeometry(0.26, 6.32, 0.36), 0x263645, x, 3.16, 0)
    mast.material.fog = true
    solid(root, new T.BoxGeometry(0.11, 4.87, 0.1), 0x55ffcf, x, 2.5, 0.17)
  }
  solid(root, new T.BoxGeometry(8.65, 1.96, 0.3), 0x132435, 0, 5.95, 0)
  decal(
    root,
    8.55,
    1.85,
    (c) => {
      c.scale(0.25, 1)
      c.fillStyle = '#65ffd8'
      c.fillRect(0, 0, 1024, 256)
      c.fillStyle = '#123344'
      c.fillRect(5, 6, 1014, 244)
      c.fillStyle = '#f8fffb'
      c.textAlign = 'center'
      c.font = 'italic bold 172px sans-serif'
      c.fillText('FINISH', 512, 189, 614)
      for (const offset of [24, 850])
        for (let i = 0; i < 16; i++) {
          const row = Math.floor(i / 4)
          if ((i + row) % 2) c.fillRect(offset + (i % 4) * 38, 52 + row * 38, 38, 38)
        }
    },
    0,
    5.95,
    0.155,
  )
  decal(
    root,
    7.32,
    1.37,
    (c) => {
      c.fillStyle = '#181927'
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = '#fffef5'
      for (let i = 0; i < 48; i++) {
        const row = Math.floor(i / 16)
        if ((i + row) % 2) c.fillRect((i % 16) * 16, (row * 256) / 3, 16, 256 / 3)
      }
    },
    0,
    0.015,
    0,
    true,
  )
  return root
}

// Recycle a slot for each visible occurrence of a given kind. Group.clone
// shares buffers, materials and maps, all owned by the highway scene.
export function makePickups() {
  const group = new T.Group()
  group.rotation.y = turn
  const pools = {
    pothole: { build: pothole, models: [] },
    coffee: { build: () => reward('coffee'), models: [] },
    cash: { build: () => reward('cash'), models: [] },
  }
  let finish
  function update({ game, distance, offset, elapsed, intro, preview, reduced, preset }) {
    group.visible = !!game && !intro && !preview
    if (!group.visible) return
    group.position.z = -offset
    for (const pool of Object.values(pools)) {
      pool.used = 0
      for (const { model } of pool.models) model.visible = false
    }
    for (const { x, z, kind, id } of game.hazards) {
      if (x < -155 || x > 10) continue
      const pool = pools[kind]
      if (pool.used === pool.models.length) {
        const model = pool.models[0]?.model.clone() ?? pool.build()
        pool.models.push({ model, token: model.getObjectByName('cue') })
        group.add(model)
      }
      const { model, token } = pool.models[pool.used++]
      model.visible = true
      model.position.set(-z, 0, x)
      // In the cabin, ease the icon down toward the hood instead of letting
      // it fill the whole windshield just before collection.
      const near = preset === 'cabin' ? T.MathUtils.smoothstep(x, -13, -1) : 0
      token.scale.setScalar(1 - near * 0.76)
      if (kind === 'pothole') {
        token.position.y = 2.12 - near * 1.1
      } else {
        const phase = reduced ? 0 : elapsed * 3 + (id ?? 0)
        token.position.y = 1.84 + Math.sin(phase) * 0.12 - near * 0.92
        token.rotation.y = Math.sin(phase * 0.72) * 0.28
      }
    }
    const line = distance - game.target
    if (finish) finish.visible = false
    if (line > -155 && line < 17) {
      if (!finish) {
        finish = finishLine()
        group.add(finish)
      }
      finish.visible = true
      finish.position.set(-1.83, 0, line)
    }
  }
  return { group, update }
}
