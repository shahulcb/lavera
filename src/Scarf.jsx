import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scroll } from './scroll'

// ---- crop top layout ----------------------------------------------------
// Worked bottom-up: hem, a slight waist, bust, then armholes and a scooped neckline
// leave two thin shoulder straps. Rows are worked in a zig-zag.
const COLS = 20
const ROWS = 26
const DX = 0.34
const DY = 0.26
const WIDTH = COLS * DX
const HEIGHT = ROWS * DY

const CREAM = '#fff6e6'
const TRIM = '#ffb3c8'
const SAGE = '#6fe0bd'
const rowColor = (row) => (row === 0 ? TRIM : row === 9 || row === 10 ? SAGE : CREAM)

function lerpKeys(keys, x) {
  if (x <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) {
    const [x0, y0] = keys[i]
    const [x1, y1] = keys[i + 1]
    if (x <= x1) {
      const t = (x - x0) / (x1 - x0)
      return y0 + (y1 - y0) * (t * t * (3 - 2 * t))
    }
  }
  return keys[keys.length - 1][1]
}
// distance of the outer edge from the centre, in stitches (hem → waist → bust → armhole → strap)
const OUTER = [[0, 9.9], [6, 8.5], [13, 9.9], [16, 9.6], [19, 7.6], [22, 7.0], [25, 6.9]]
const NECK_START = 12
const NECK_R = 3.2
function innerEdge(row) {
  if (row <= NECK_START) return 0
  const u = Math.min(1, (row - NECK_START) / (ROWS - 1 - NECK_START))
  return NECK_R * Math.sqrt(1 - (1 - u) * (1 - u)) // scooped (round) neckline
}
function activeCols(row) {
  const outer = lerpKeys(OUTER, row)
  const inner = innerEdge(row)
  const cols = []
  for (let c = 0; c < COLS; c++) {
    const x = Math.abs(c - (COLS - 1) / 2)
    if (x <= outer && x >= inner) cols.push(c)
  }
  return cols
}

// every stitch in the order it is worked: left→right on even rows, right→left on odd rows
const STITCHES = []
for (let row = 0; row < ROWS; row++) {
  const cols = activeCols(row)
  const set = new Set(cols)
  const list = row % 2 ? [...cols].reverse() : cols
  for (const col of list) {
    // trim only the hem (row 0, via rowColor) and the inner edge of the neckline
    const towardCentre = col < (COLS - 1) / 2 ? col + 1 : col - 1
    const neckEdge = row > NECK_START && !set.has(towardCentre)
    STITCHES.push({ row, col, color: neckEdge ? TRIM : rowColor(row) })
  }
}
const M = STITCHES.length
const ROW_LEN = Array(ROWS).fill(0)
const ROW_START = Array(ROWS).fill(0)
STITCHES.forEach((s, i) => {
  if (ROW_LEN[s.row] === 0) ROW_START[s.row] = i
  ROW_LEN[s.row]++
})
const MAXL = 24 // most loops ever shown on a needle
const LOOP_GAP = 0.15
const LOOP_START = 0.26

// loops threaded on a needle. 'work': stitches already made this row (newest nearest the tip).
// 'hold': stitches of the previous row still waiting (next one at the tip). `n` is fractional so
// loops slide along the needle and the one being worked grows in / slips off the tip.
const loopDummy = new THREE.Object3D()
const loopDown = new THREE.Vector3()
const loopQ = new THREE.Quaternion()
const loopColor = new THREE.Color()
function updateLoops(mesh, mode, n, pp, hex, needleQuat) {
  loopColor.set(hex)
  // each stitch is a tall loop that hangs towards the fabric, so find 'down' in the needle's own frame
  loopDown.set(0, -1, 0).applyQuaternion(loopQ.copy(needleQuat).invert())
  let dx = loopDown.x
  let dz = loopDown.z
  const dl = Math.hypot(dx, dz) || 1
  dx /= dl
  dz /= dl
  const phi = Math.atan2(-dz, dx)
  for (let j = 0; j < MAXL; j++) {
    let s, y
    if (mode === 'work') {
      const c = n + pp
      s = clamp01(c - j)
      y = LOOP_START + LOOP_GAP * (c - 1 - j)
    } else {
      s = clamp01(n - pp - j)
      y = LOOP_START + LOOP_GAP * (j - pp)
    }
    const k = Math.sin(j * 12.9898) * 43758.5453
    const r = k - Math.floor(k) - 0.5
    const g = Math.max(s * s * (3 - 2 * s), 0.0001)
    loopDummy.position.set(0, y, 0)
    loopDummy.rotation.set(r * 0.12, phi, r * 0.12, 'YXZ') // local +X points 'down' towards the fabric
    loopDummy.scale.setScalar(g)
    loopDummy.updateMatrix()
    mesh.setMatrixAt(j, loopDummy.matrix)
    mesh.setColorAt(j, loopColor)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor.needsUpdate = true
}

// ---- cartoon look: 3-step toon shading + black ink outlines (inverted hull) ----
const INK = '#35202f'
const toonGradient = (() => {
  const d = new Uint8Array([200, 235, 255])
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
})()
function Toon(props) {
  return <meshToonMaterial gradientMap={toonGradient} {...props} />
}
function Outline({ width = 0.02, geometry, instanceFrom, children, ...rest }) {
  const ref = useRef()
  const onBeforeCompile = useMemo(
    () => (sh) => {
      sh.uniforms.uW = { value: width }
      sh.vertexShader = 'uniform float uW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uW;')
    },
    [width],
  )
  useLayoutEffect(() => {
    if (instanceFrom?.current && ref.current) ref.current.instanceMatrix = instanceFrom.current.instanceMatrix
  })
  const mat = <meshBasicMaterial color={INK} side={THREE.BackSide} onBeforeCompile={onBeforeCompile} customProgramCacheKey={() => 'ol' + width} />
  if (instanceFrom) return <instancedMesh ref={ref} args={[undefined, undefined, MAXL]} frustumCulled={false}><primitive object={geometry} attach="geometry" />{mat}</instancedMesh>
  return <mesh geometry={geometry} {...rest}>{children}{mat}</mesh>
}

// the fabric wraps gently round the body, and the hem is slightly scalloped
const wrapZ = (x) => 0.65 * Math.cos(Math.max(-1, Math.min(1, x / (WIDTH / 2))) * (Math.PI / 2))
function stitchPos(row, col, out) {
  const x = (col - (COLS - 1) / 2) * DX
  const scallop = row < 2 ? -0.09 * Math.abs(Math.sin(col * (Math.PI / 3))) * (row === 0 ? 1 : 0.4) : 0
  return out.set(x, row * DY + scallop, 0.05 * Math.sin(row * 0.7 + col * 0.3) + wrapZ(x))
}
function posByOrder(o, out) {
  const s = STITCHES[Math.min(M - 1, o)]
  return stitchPos(s.row, s.col, out)
}

// ---- textures -----------------------------------------------------------
function makeTwistTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 64, 128)
  // plied-yarn twist: fine diagonal grooves (period 10, shift 20 → tiles seamlessly)
  g.strokeStyle = 'rgba(60,40,25,0.10)'
  g.lineWidth = 3
  for (let i = -4; i < 16; i++) {
    g.beginPath()
    g.moveTo(0, i * 10)
    g.lineTo(64, i * 10 + 20)
    g.stroke()
  }
  // fuzz / fibre speckle
  for (let i = 0; i < 700; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(70,45,30,0.08)'
    g.fillRect(Math.random() * 64, Math.random() * 128, 1.5, 1.5)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// One long strand wound round a sphere in criss-crossing bands, like a real ball of yarn.
function makeWindingGeometry() {
  const n = 7000
  const turns = 210
  const pts = []
  const v = new THREE.Vector3()
  const eul = new THREE.Euler()
  for (let i = 0; i <= n; i++) {
    const f = i / n
    const th = f * turns * Math.PI * 2
    v.set(Math.cos(th), Math.sin(th), 0)
    // slowly tilt the winding plane about two axes → overlapping bands over the whole sphere
    eul.set(f * Math.PI * 17 + Math.sin(f * 23) * 0.35, f * Math.PI * 11.3 + Math.sin(f * 31) * 0.3, f * Math.PI * 5)
    v.applyEuler(eul)
    const r = 1 + 0.07 * f + 0.014 * Math.sin(th * 2.7 + f * 40)
    pts.push(v.clone().multiplyScalar(r))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return new THREE.TubeGeometry(curve, n, 0.04, 5, false)
}

// Knitting needle as a lathe profile (radius, height). The tip is at y = 0 and the needle runs along +Y.
const NEEDLE_LEN = 5.4
const needleGeo = () =>
  new THREE.LatheGeometry(
    [
      [0, 0], [0.012, 0.01], [0.035, 0.12], [0.055, 0.35], [0.068, 0.8], [0.07, NEEDLE_LEN - 0.1],
      [0.075, NEEDLE_LEN], [0.15, NEEDLE_LEN + 0.04], [0.16, NEEDLE_LEN + 0.2], [0.12, NEEDLE_LEN + 0.28], [0, NEEDLE_LEN + 0.3],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    40,
  )

// loose fibres: hairs of 2 segments each; params are fixed so they don't flicker
function makeHairParams(count) {
  let seed = 11
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: count }, () => ({ u: r(), phi: r() * Math.PI * 2, len: 0.05 + r() * 0.11, sg: r() < 0.5 ? -1 : 1 }))
}
function makeBallFibres(count) {
  let seed = 5
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const arr = new Float32Array(count * 4 * 3)
  const n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), tip = new THREE.Vector3()
  for (let h = 0; h < count; h++) {
    n.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize()
    t.set(r() - 0.5, r() - 0.5, r() - 0.5)
    t.addScaledVector(n, -t.dot(n)).normalize()
    b.copy(n).multiplyScalar(1 + r() * 0.07)
    const len = 0.05 + r() * 0.12
    m.copy(b).addScaledVector(n, len * 0.25).addScaledVector(t, len * 0.5)
    tip.copy(m).addScaledVector(n, len * 0.15).addScaledVector(t, len * 0.5)
    arr.set([b.x, b.y, b.z, m.x, m.y, m.z, m.x, m.y, m.z, tip.x, tip.y, tip.z], h * 12)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  return g
}
const HAIRS = 140

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// ---- component ----------------------------------------------------------
export default function Scarf() {
  const outer = useRef()
  const stitches = useRef()
  const backing = useRef()
  const hook = useRef()
  const hookBody = useRef() // working needle (right hand)
  const holdNeedle = useRef() // holding needle (left hand)
  const holdPos = useRef(null)
  const hookVel = useRef(null)
  const mixA = useRef(0)
  const loopsA = useRef()
  const loopsB = useRef()
  const ball = useRef()
  const thread = useRef()
  const threadMat = useRef()
  const ballMat = useRef()
  const coreMat = useRef()
  const fibre = useRef()
  const fibreMat = useRef()
  const ballFibreMat = useRef()

  const sp = useRef(0)
  const hookPos = useRef(null)
  const lean = useRef(1)
  const rope = useRef(null)
  const ballY = useRef(0)
  const camTarget = useRef(new THREE.Vector3())
  const tmp = useMemo(
    () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Object3D(), col: new THREE.Color() }),
    [],
  )

  const twist = useMemo(() => makeTwistTexture(), [])
  const windGeo = useMemo(() => makeWindingGeometry(), [])
  const nGeo = useMemo(() => needleGeo(), [])
  const hairs = useMemo(() => makeHairParams(HAIRS), [])
  const fibreGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const attr = new THREE.BufferAttribute(new Float32Array(HAIRS * 4 * 3), 3)
    attr.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('position', attr)
    return g
  }, [])
  const ballFibreGeo = useMemo(() => makeBallFibres(1800), [])
  const threadTex = useMemo(() => {
    const t = twist.clone()
    t.repeat.set(70, 1)
    t.needsUpdate = true
    return t
  }, [twist])
  const ballTex = useMemo(() => {
    const t = twist.clone()
    t.repeat.set(3500, 1)
    t.needsUpdate = true
    return t
  }, [twist])

  // fixed per-stitch irregularity so it looks hand-worked
  const jit = useMemo(() => {
    let seed = 7
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5
    return Array.from({ length: M }, () => ({ x: r() * 0.03, y: r() * 0.03, z: r() * 0.05, rot: r() * 0.2, sc: 1 + r() * 0.16, rot2: r() * 0.2 }))
  }, [])

  // instance colours (set once)
  useLayoutEffect(() => {
    const m = stitches.current
    const c = new THREE.Color()
    for (let s = 0; s < M; s++)
      for (let leg = 0; leg < 2; leg++) {
        c.set(STITCHES[s].color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.07)
        m.setColorAt(s * 2 + leg, c)
      }
    m.instanceColor.needsUpdate = true

    const bk = backing.current
    for (let s = 0; s < M; s++) {
      c.set(STITCHES[s].color).offsetHSL(0, 0.02, -0.3)
      bk.setColorAt(s, c)
    }
    bk.instanceColor.needsUpdate = true

  }, [])

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05)
    const L = (x) => (scroll.debug ? 1000 : x)
    sp.current = THREE.MathUtils.damp(sp.current, scroll.p, L(2.2), dt)
    const p = sp.current
    const t = clamp01((p - 0.05) / 0.8) // build progress
    const e = smooth(0.86, 1, p) // finale
    const count = t * M // fractional number of finished stitches
    const { a, b, c, d } = tmp

    // -- stitches
    const m = stitches.current
    for (let s = 0; s < M; s++) {
      const k = clamp01((count - s - 0.5) / 0.5) // pops in as the needle pulls through
      const g = k * k * (3 - 2 * k)
      const row = STITCHES[s].row
      stitchPos(row, STITCHES[s].col, a)
      const j = jit[s]
      const zl = (row % 2) * 0.04 + j.z
      for (let leg = 0; leg < 2; leg++) {
        d.position.set(a.x + j.x + (leg ? 0.09 : -0.09) * g, a.y + j.y, a.z + zl + (1 - g) * 0.45)
        d.rotation.set(j.rot2, 0, (leg ? -0.52 : 0.52) + j.rot)
        d.scale.setScalar(Math.max(g * j.sc, 0.0001))
        d.updateMatrix()
        m.setMatrixAt(s * 2 + leg, d.matrix)
      }
      d.position.set(a.x, a.y + 0.02, a.z - 0.06 + (1 - g) * 0.45)
      d.rotation.set(0, 0, 0)
      d.scale.setScalar(Math.max(g * g * g, 0.0001))
      d.updateMatrix()
      backing.current.setMatrixAt(s, d.matrix)
    }
    m.instanceMatrix.needsUpdate = true
    backing.current.instanceMatrix.needsUpdate = true

    const time = state.clock.elapsedTime

    // -- two knitting needles (English style). Per stitch:
    //    1 travel to the next loop (in an arc)  2 slip the tip into the loop, passing behind the holding needle
    //    3 circle the tip to catch the yarn     4 draw the loop back through and lift the old stitch off
    const ci = Math.min(M - 1, Math.floor(count))
    const ph = t >= 1 ? 1 : count - ci
    lean.current = THREE.MathUtils.damp(lean.current, STITCHES[ci].row % 2 === 0 ? 1 : -1, L(1.6), dt)
    const ln = lean.current
    const apart = 1 - Math.abs(ln) // 1 while the needles swap sides at the end of a row

    const travel = smooth(0, 0.3, ph)
    const inn = smooth(0.3, 0.5, ph)
    const out = smooth(0.74, 0.95, ph)
    const ins = inn * (1 - out) // how deep the tip is in the loop
    const wrap = smooth(0.5, 0.72, ph)

    // working-needle direction: dips as it goes in, lifts as it draws the loop through
    const Y = new THREE.Vector3(0, 1, 0)
    const dW = new THREE.Vector3(0.65 * ln, 0.62 - 0.12 * ins + 0.1 * out * (1 - out) * 4, 0.32 - 0.06 * ins).normalize()
    const dH = new THREE.Vector3(-0.65 * ln, 0.62, 0.3).normalize()
    const u1 = new THREE.Vector3().crossVectors(dW, new THREE.Vector3(0, 0, 1)).normalize()
    const u2 = new THREE.Vector3().crossVectors(dW, u1)

    posByOrder(Math.max(0, ci - 1), a)
    posByOrder(ci, b)
    const tgt = c.copy(a).lerp(b, ci === 0 ? 1 : travel)
    tgt.y += 0.14 * Math.sin(Math.PI * travel) * (ci === 0 ? 0 : 1) // arc over the stitches on the way
    tgt.z += 0.5 - 0.42 * inn + 0.42 * out - apart * 0.1
    tgt.addScaledVector(dW, -0.32 * inn + 0.32 * out) // in along its own axis, then back out
    const circ = 0.05 * Math.sin(Math.PI * wrap)
    tgt.addScaledVector(u1, Math.cos(wrap * Math.PI * 2) * circ).addScaledVector(u2, Math.sin(wrap * Math.PI * 2) * circ)
    if (t <= 0) {
      posByOrder(0, tgt)
      tgt.y += 0.6 + Math.sin(time * 1.6) * 0.06
      tgt.z += 0.5
    }
    tgt.x += Math.sin(time * 0.9) * 0.01
    tgt.y += Math.sin(time * 1.3 + 1) * 0.01

    // a slightly under-damped spring gives the tip a little life without wobbling
    if (!hookPos.current) {
      hookPos.current = tgt.clone()
      hookVel.current = new THREE.Vector3()
    }
    const hp = hookPos.current
    const hv = hookVel.current
    if (scroll.debug) {
      hp.copy(tgt)
      hv.set(0, 0, 0)
    } else {
      const sub = Math.min(dt, 1 / 30) / 2
      for (let s2 = 0; s2 < 2; s2++) {
        hv.x += (110 * (tgt.x - hp.x) - 18 * hv.x) * sub
        hv.y += (110 * (tgt.y - hp.y) - 18 * hv.y) * sub
        hv.z += (140 * (tgt.z - hp.z) - 21 * hv.z) * sub
        hp.addScaledVector(hv, sub)
      }
    }

    // the two needles keep their sides; they just swap jobs at the end of every row
    const par = STITCHES[ci].row % 2
    mixA.current = THREE.MathUtils.damp(mixA.current, par, L(1.8), dt)
    const mB = mixA.current // 0: needle A works, 1: needle B works
    const mA = 1 - mB
    const dip = -0.12 * ins + 0.4 * out * (1 - out)
    const dirA = new THREE.Vector3(0.65, 0.62 + mA * dip, 0.31 - mA * 0.06 * ins).normalize()
    const dirB = new THREE.Vector3(-0.65, 0.62 + mB * dip, 0.31 - mB * 0.06 * ins).normalize()

    // holding needle target: its tip rests in the loop being worked; as the new loop is drawn through,
    // it eases back a little and the old stitch slips off
    const slip = Math.sin(Math.PI * clamp01((ph - 0.74) / 0.26))
    const dHs = par === 0 ? dirB : dirA
    const hx = b.x + dHs.x * 0.18 * slip
    const hy = b.y + 0.08 + dHs.y * 0.18 * slip
    const hz = b.z + 0.24 - 0.05 * ins + 0.03 * slip + apart * 0.2 + dHs.z * 0.18 * slip
    if (!holdPos.current) holdPos.current = new THREE.Vector3(hx, hy, hz)
    const hd = holdPos.current
    hd.x = THREE.MathUtils.damp(hd.x, hx, L(7), dt)
    hd.y = THREE.MathUtils.damp(hd.y, hy, L(7), dt)
    hd.z = THREE.MathUtils.damp(hd.z, hz, L(9), dt)

    // needle A works on even rows and holds on odd rows; needle B the other way round
    hook.current.position.copy(hp).lerp(hd, mB)
    hook.current.position.x += e * 9
    hook.current.position.y += e * 3
    hook.current.scale.setScalar(Math.max(0.001, 1 - e))
    hookBody.current.quaternion.setFromUnitVectors(Y, dirA)
    holdNeedle.current.position.copy(hd).lerp(hp, mB)
    holdNeedle.current.position.x -= e * 9
    holdNeedle.current.quaternion.setFromUnitVectors(Y, dirB)
    holdNeedle.current.scale.setScalar(Math.max(0.001, 1 - e))
    const tip = c.copy(hp)

    // loops on the needles
    const row = STITCHES[ci].row
    const w = ci - ROW_START[row]
    const prevLen = ROW_LEN[Math.max(0, row - 1)]
    const pp = t >= 1 ? 1 : smooth(0.6, 0.98, ph)
    const workHex = rowColor(row)
    const holdHex = rowColor(Math.max(0, row - 1))
    const aWorks = par === 0
    updateLoops(loopsA.current, aWorks ? 'work' : 'hold', aWorks ? w : Math.max(0, prevLen - w), pp, aWorks ? workHex : holdHex, hookBody.current.quaternion)
    updateLoops(loopsB.current, aWorks ? 'hold' : 'work', aWorks ? Math.max(0, prevLen - w) : w, pp, aWorks ? holdHex : workHex, holdNeedle.current.quaternion)

    // where the yarn meets the working needle: it circles the tip while wrapping
    const ang = wrap * Math.PI * 2
    const amp = 0.1 * Math.sin(Math.PI * wrap)
    const pin = new THREE.Vector3().copy(tip).addScaledVector(dW, 0.14).addScaledVector(u1, Math.cos(ang) * amp).addScaledVector(u2, Math.sin(ang) * amp)

    // -- yarn ball
    const bx = WIDTH / 2 + 2.1
    ballY.current = THREE.MathUtils.damp(ballY.current, tip.y - 2.0, L(2), dt)
    const bp = ball.current.position.set(bx + e * 8, ballY.current, 0.6)
    ball.current.rotation.set(p * 40, p * 12, 0.3)
    ball.current.scale.setScalar(Math.max(0.001, 1 - e))

    // -- thread: a small verlet rope pinned to the ball and the needle, so it sags and swings
    const NP = 22
    const start = a.copy(bp).add(tmp.b.set(-0.85, 0.55, 0.3))
    if (e < 0.12) {
      let R = rope.current
      if (!R) R = rope.current = { p: new Float32Array(NP * 3), q: new Float32Array(NP * 3), len: 0, init: false }
      const slack = start.distanceTo(tip) * 1.12 + 0.5
      if (!R.init) {
        for (let i = 0; i < NP; i++) {
          const f = i / (NP - 1)
          R.p[i * 3] = R.q[i * 3] = start.x + (tip.x - start.x) * f
          R.p[i * 3 + 1] = R.q[i * 3 + 1] = start.y + (tip.y - start.y) * f - Math.sin(f * Math.PI) * 0.8
          R.p[i * 3 + 2] = R.q[i * 3 + 2] = start.z + (tip.z - start.z) * f
        }
        R.len = slack
        R.init = true
      }
      R.len = THREE.MathUtils.damp(R.len, slack, L(2), dt)
      const seg = R.len / (NP - 1)
      const h = Math.min(dt, 1 / 30)
      const P = R.p
      const Q = R.q
      for (let i = 1; i < NP - 1; i++)
        for (let k = 0; k < 3; k++) {
          const x = P[i * 3 + k]
          P[i * 3 + k] = x + (x - Q[i * 3 + k]) * 0.97 + (k === 1 ? -16 * h * h : 0)
          Q[i * 3 + k] = x
        }
      P[0] = start.x; P[1] = start.y; P[2] = start.z
      P[(NP - 1) * 3] = pin.x; P[(NP - 1) * 3 + 1] = pin.y; P[(NP - 1) * 3 + 2] = pin.z
      for (let it = 0; it < 12; it++) {
        for (let i = 0; i < NP - 1; i++) {
          const ax = P[i * 3], ay = P[i * 3 + 1], az = P[i * 3 + 2]
          const dx = P[i * 3 + 3] - ax, dy = P[i * 3 + 4] - ay, dz = P[i * 3 + 5] - az
          const dd = Math.hypot(dx, dy, dz) || 1e-6
          const corr = (dd - seg) / dd
          const wa = i === 0 ? 0 : 0.5
          const wb = i + 1 === NP - 1 ? 0 : 0.5
          const sum = wa + wb
          const fa = (wa / sum) * corr, fb = (wb / sum) * corr
          P[i * 3] += dx * fa; P[i * 3 + 1] += dy * fa; P[i * 3 + 2] += dz * fa
          P[i * 3 + 3] -= dx * fb; P[i * 3 + 4] -= dy * fb; P[i * 3 + 5] -= dz * fb
        }
        // keep the yarn resting on top of the fabric instead of passing through it
        for (let i = 1; i < NP - 1; i++)
          if (Math.abs(P[i * 3]) < WIDTH / 2 + 0.2 && P[i * 3 + 1] > -0.3 && P[i * 3 + 1] < HEIGHT + 0.3 && P[i * 3 + 2] < 0.26 + wrapZ(P[i * 3])) P[i * 3 + 2] = 0.26 + wrapZ(P[i * 3])
      }
      const pts = []
      for (let i = 0; i < NP; i++) pts.push(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))
      thread.current.geometry.dispose()
      thread.current.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, 0.046, 8, false)
      thread.current.visible = true

      // loose fibres sticking out of the thread
      const fp = fibreGeo.attributes.position.array
      for (let h = 0; h < HAIRS; h++) {
        const hr = hairs[h]
        const sPos = hr.u * (NP - 1)
        const i0 = Math.min(NP - 2, Math.floor(sPos))
        const f0 = sPos - i0
        const bx = P[i0 * 3] + (P[i0 * 3 + 3] - P[i0 * 3]) * f0
        const by = P[i0 * 3 + 1] + (P[i0 * 3 + 4] - P[i0 * 3 + 1]) * f0
        const bz = P[i0 * 3 + 2] + (P[i0 * 3 + 5] - P[i0 * 3 + 2]) * f0
        let tx = P[i0 * 3 + 3] - P[i0 * 3], ty = P[i0 * 3 + 4] - P[i0 * 3 + 1], tz = P[i0 * 3 + 5] - P[i0 * 3 + 2]
        const tl = Math.hypot(tx, ty, tz) || 1
        tx /= tl; ty /= tl; tz /= tl
        // n1 = T × (0,0,1) = (ty, -tx, 0); n2 = T × n1
        let n1x = ty, n1y = -tx
        const nl = Math.hypot(n1x, n1y) || 1
        n1x /= nl; n1y /= nl
        const n2x = ty * 0 - tz * n1y, n2y = tz * n1x - tx * 0, n2z = tx * n1y - ty * n1x
        const cp = Math.cos(hr.phi), sn = Math.sin(hr.phi)
        const dx = cp * n1x + sn * n2x, dy = cp * n1y + sn * n2y, dz = sn * n2z
        const L2 = hr.len, sg = hr.sg
        const mx = bx + dx * L2 * 0.5 + tx * sg * L2 * 0.25
        const my = by + dy * L2 * 0.5 + ty * sg * L2 * 0.25
        const mz = bz + dz * L2 * 0.5 + tz * sg * L2 * 0.25
        const ex = bx + dx * L2 * 0.85 + tx * sg * L2 * 0.55
        const ey = by + dy * L2 * 0.85 + ty * sg * L2 * 0.55 - L2 * 0.15
        const ez = bz + dz * L2 * 0.85 + tz * sg * L2 * 0.55
        fp.set([bx, by, bz, mx, my, mz, mx, my, mz, ex, ey, ez], h * 12)
      }
      fibreGeo.attributes.position.needsUpdate = true
      fibre.current.visible = true
    } else {
      thread.current.visible = false
      fibre.current.visible = false
      if (rope.current) rope.current.init = false
    }

    tmp.col.set(rowColor(STITCHES[ci].row))
    threadMat.current.color.lerp(tmp.col, 0.12)
    ballMat.current.color.lerp(tmp.col, 0.12)
    coreMat.current.color.copy(ballMat.current.color).multiplyScalar(0.85)
    fibreMat.current.color.copy(threadMat.current.color).offsetHSL(0, 0, 0.06)
    ballFibreMat.current.color.copy(ballMat.current.color).offsetHSL(0, 0, 0.06)

    // -- group pose: tilted while building, lies flat in the finale
    const o = outer.current
    o.rotation.set(0, THREE.MathUtils.lerp(-0.35 + Math.sin(p * 5) * 0.05, Math.sin(time * 0.5) * 0.22, e), 0)
    o.updateMatrixWorld()

    // -- camera
    const cam = state.camera
    const aspect = state.size.width / state.size.height
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const wide = aspect >= 1.2 // on wide screens the top sits on the right, text on the left
    const distBuild = wide ? Math.max(9, 9.4 / (tanH * aspect)) : Math.max(8, 3.6 / (tanH * aspect))
    const distEnd = Math.max(10, (HEIGHT + 2.6) / 2 / tanH, wide ? 0 : (WIDTH + 1) / 2 / (tanH * aspect))
    const dist = THREE.MathUtils.lerp(distBuild, distEnd, e)

    const buildTarget = a.copy(tip).setZ(0).add(tmp.b.set(0, 0.3, 0))
    buildTarget.x *= 0.35 // only follow the needle's left-right swing a little
    const endTarget = tmp.b.set(0, HEIGHT / 2 - 0.2, 0)
    const local = tmp.c.copy(buildTarget).lerp(endTarget, e)
    const world = o.localToWorld(local)
    camTarget.current.x = THREE.MathUtils.damp(camTarget.current.x, world.x, L(2.2), dt)
    camTarget.current.y = THREE.MathUtils.damp(camTarget.current.y, world.y, L(2.2), dt)
    camTarget.current.z = THREE.MathUtils.damp(camTarget.current.z, world.z, L(2.2), dt)
    const shift = wide ? 0.13 * (2 * dist * tanH * aspect) : 0
    cam.position.x = camTarget.current.x - shift
    cam.position.y = camTarget.current.y + 0.4
    cam.position.z = THREE.MathUtils.damp(cam.position.z, camTarget.current.z + dist, L(2.2), dt)
    cam.lookAt(d.position.set(camTarget.current.x - shift, camTarget.current.y, camTarget.current.z))
  })

  return (
    <group ref={outer}>
      <instancedMesh ref={stitches} args={[undefined, undefined, M * 2]} frustumCulled={false}>
        <capsuleGeometry args={[0.105, 0.42, 6, 14]} />
        <Toon map={twist} />
      </instancedMesh>

      {/* dark backing fills the gaps between stitches (fake ambient occlusion) */}
      <instancedMesh ref={backing} args={[undefined, undefined, M]} frustumCulled={false}>
        <boxGeometry args={[DX * 0.8, DY * 0.8, 0.05]} />
        <Toon />
      </instancedMesh>

      {/* thread from the ball to the needle (geometry rebuilt every frame) */}
      <mesh ref={thread} frustumCulled={false}>
        <tubeGeometry args={[new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), 2, 0.04, 4]} />
        <Toon ref={threadMat} map={threadTex} color={CREAM} emissive="#ffe9cf" emissiveIntensity={0.45} />
      </mesh>

      <lineSegments ref={fibre} geometry={fibreGeo} frustumCulled={false}>
        <lineBasicMaterial ref={fibreMat} color={CREAM} transparent opacity={0.65} />
      </lineSegments>

      {/* ball of yarn: dark core + one long wound strand */}
      <group ref={ball}>
        <Outline width={0.012} geometry={windGeo} />
        <mesh>
          <sphereGeometry args={[0.98, 32, 24]} />
          <Toon ref={coreMat} color={CREAM} emissive="#ffe9cf" emissiveIntensity={0.3} />
        </mesh>
        <mesh geometry={windGeo}>
          <Toon ref={ballMat} map={ballTex} color={CREAM} emissive="#ffe9cf" emissiveIntensity={0.45} />
        </mesh>
        <lineSegments geometry={ballFibreGeo}>
          <lineBasicMaterial ref={ballFibreMat} color={CREAM} transparent opacity={0.55} />
        </lineSegments>
      </group>

      {/* working needle: tip sits at this group's origin */}
      <group ref={hook}>
        <group ref={hookBody}>
          <Needle geo={nGeo} />
          <Loops meshRef={loopsA} />
        </group>
      </group>

      {/* holding needle */}
      <group ref={holdNeedle}>
        <Needle geo={nGeo} />
        <Loops meshRef={loopsB} />
      </group>
    </group>
  )
}

// One stitch on a needle, as a single strand: it comes up in front of the needle, goes over the top,
// and drops behind it. The two legs cross just under the needle (an X), then hang down into the fabric.
// Frame: the needle runs along +Y, 'down' (towards the fabric) is +X, 'front' is +Z.
function makeStitchGeometry() {
  const pts = [
    [0.33, 0.12, 0.03], [0.23, 0.08, 0.07], [0.12, 0.04, 0.1], [0.04, 0.0, 0.1], [-0.07, -0.02, 0.05], // front leg, up
    [-0.12, 0.0, 0.0], // over the top of the needle
    [-0.07, 0.02, -0.05], [0.04, 0.0, -0.1], [0.12, -0.04, -0.1], [0.23, -0.08, -0.07], [0.33, -0.12, -0.03], // back leg, down
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 72, 0.04, 8, false)
}

function Loops({ meshRef }) {
  const geo = useMemo(() => makeStitchGeometry(), [])
  return (
    <>
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAXL]} frustumCulled={false}>
      <primitive object={geo} attach="geometry" />
      <Toon />
    </instancedMesh>
    <Outline width={0.022} geometry={geo} instanceFrom={meshRef} />
    </>
  )
}

const capGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.16, 24)
function Needle({ geo }) {
  return (
    <group>
      <Outline width={0.03} geometry={geo} />
      <mesh geometry={geo}>
        <Toon color="#f2cf8a" />
      </mesh>
      <Outline width={0.03} geometry={capGeo} position={[0, NEEDLE_LEN - 0.35, 0]} />
      <mesh position={[0, NEEDLE_LEN - 0.35, 0]}>
        <cylinderGeometry args={[0.092, 0.092, 0.16, 24]} />
        <Toon color="#f4829a" />
      </mesh>
    </group>
  )
}
