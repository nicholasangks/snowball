import { art } from './customize.js'
import { flake, gravity, globeGravity, shake, step } from './snow.js'

const canvas = document.querySelector('.inside + canvas')
const ctx = canvas.getContext('2d')
const hint = document.querySelector('#hint')
const snowCount = 2800
const glitterCount = 400
const flakes = Array.from({length: snowCount + glitterCount}, (_,index) => {
  const p = flake()
  p.glitter = index >= snowCount
  if (p.glitter || index % 4 !== 0) p.suspension = 40 + Math.random()*245
  return p
})
const width = 899, height = 1750
const sky = Array.from({length: 160}, () => ({
  x: Math.random()*width, y: Math.random()*1280, size: .6 + Math.random()**2*2.6
}))
let down = [0,1,0], target = down
let last = 0, time = 0

function resize() {
  const scale = Math.min(1.5, canvas.clientWidth * devicePixelRatio / width)
  canvas.width = Math.round(width*scale)
  canvas.height = Math.round(height*scale)
  ctx.setTransform(scale,0,0,scale,0,0)
}
new ResizeObserver(resize).observe(canvas)
resize()

// Uneven silhouettes echo the flecks and small stars in the illustration.
const shapes = [
  new Path2D('M-.9 -.25 L-.28 -1 L.55 -.8 L.88 .18 L.26 1 L-.6 .64 Z'),
  new Path2D('M-.3 -1 L.62 -.66 L.7 .13 L.05 1 L-.63 .42 L-.74 -.44 Z'),
  new Path2D('M0 -1 L.29 -.43 L.84 -.49 L.62 .03 L.94 .49 L.3 .46 L0 1 L-.32 .52 L-.93 .46 L-.56 0 L-.88 -.52 L-.24 -.4 Z')
]
function paint(x,y,r,opacity,phase) {
  ctx.globalAlpha = opacity
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(phase*.4)
  ctx.scale(r,r)
  ctx.fill(shapes[r>5.2 ? 2 : r>2.4 ? 0 : 1])
  ctx.restore()
}

function frame(now) {
  requestAnimationFrame(frame)
  if (now-last < 1000/65) return
  const dt = Math.min(.04,(now-last)/1000)
  last = now
  time += dt
  down = down.map((v,i) => v + (target[i]-v)*(1-Math.exp(-12*dt)))
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle = document.body.dataset.theme === 'night' ? '#91d7ff' : '#fffdf5'
  for (const p of sky) {
    p.y = (p.y + dt*(10+p.size*9))%1280
    const x = p.x + 14*Math.sin(time+p.x)
    if ((x-art.cx)**2 + (p.y-art.cy)**2 > (art.scale*397)**2)
      paint(x,p.y,p.size,.55+.24*Math.sin(time+p.x),time+p.x)
  }
  ctx.save()
  const night = document.body.dataset.theme === 'night'
  const glitterColors = night ? ['#e6ae43','#ffda78','#fff4bb'] : ['#b87522','#db9a36','#ffe1a0']
  ctx.fillStyle = night ? '#f3f7ff' : '#fffdf5'
  ctx.translate(art.cx,art.cy)
  ctx.scale(art.scale,art.scale)
  for (const p of flakes) {
    step(p,dt,time,down)
    const depth = (p.z+390)/780
    if (p.glitter) {
      const glint = .5 + .5*Math.sin(time*4 + p.phase*19)
      ctx.fillStyle = glitterColors[glint > .93 ? 2 : glint > .48 ? 1 : 0]
      paint(p.x,p.y,p.size*(.72+.95*depth),.43+.54*glint,time*3+p.phase)
    } else {
      paint(p.x,p.y,p.size*(.97+1.05*depth),.52+.46*depth,time*2+p.phase)
    }
  }
  ctx.restore()
}
requestAnimationFrame(frame)

let lastOrientation = -Infinity
function orient({beta,gamma,timeStamp}) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return
  lastOrientation = timeStamp
  if (hint.textContent !== instructions) hint.textContent = instructions
  target = globeGravity(gravity(beta,gamma,screen.orientation?.angle ?? window.orientation ?? 0))
}

let lastShake = -Infinity
function motion(event) {
  const linear = event.acceleration
  const total = event.accelerationIncludingGravity
  const intensity = linear?.x != null
    ? Math.hypot(linear.x, linear.y, linear.z)
    : Math.abs(Math.hypot(total?.x, total?.y, total?.z) - 9.81)
  if (intensity > 3 && event.timeStamp - lastShake > 250) {
    shake(flakes, Math.min(1.6, intensity / 10), down)
    lastShake = event.timeStamp
  }
  const a = event.accelerationIncludingGravity
  if (a?.x == null) return
  if (hint.textContent !== instructions) hint.textContent = instructions
  if (event.timeStamp - lastOrientation > 350 && !(intensity > 3)) {
    const sign = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 1 : -1
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180
    const length = Math.hypot(a.x,a.y,a.z)
    if (length > 1) target = globeGravity([
      sign*(a.x*Math.cos(angle)+a.y*Math.sin(angle))/length,
      sign*(a.x*Math.sin(angle)-a.y*Math.cos(angle))/length,
      sign*a.z/length
    ])
  }
}

const sensors = [[window.DeviceOrientationEvent,'deviceorientation',orient],
                 [window.DeviceMotionEvent,'devicemotion',motion]]
let waiting = window.isSecureContext ? sensors.filter(([api]) => api?.requestPermission) : []
for (const [api,name,handler] of sensors) {
  if (window.isSecureContext && api && !api.requestPermission) window.addEventListener(name,handler)
}
const button = document.querySelector('#shake')
const label = button.querySelector('span')
const motionLine = document.querySelector('#motion-line')
const instructions = 'Tilt to move the snow · Shake to stir'
const fallback = window.isSecureContext ? 'Tap Shake globe to stir the snow' : 'Tap Shake globe · Phone motion needs HTTPS'
if (waiting.length) {
  label.textContent = 'Enable motion'
  motionLine.textContent = 'Tap here to allow motion access'
} else if (!window.isSecureContext) {
  motionLine.textContent = 'Tap here to stir the snow'
}
motionLine.hidden = !motionLine.textContent
hint.textContent = fallback
hint.hidden = !motionLine.hidden

async function activateMotion() {
  if (!waiting.length) {
    shake(flakes,1,down)
    return
  }
  // Request both iOS sensors during the same user gesture.
  button.disabled = motionLine.disabled = true
  const requests = waiting.map(async ([api,name,handler]) => {
    if (await api.requestPermission() !== 'granted') return false
    window.addEventListener(name,handler)
    return true
  })
  const results = await Promise.allSettled(requests)
  waiting = []
  button.disabled = motionLine.disabled = false
  motionLine.hidden = true
  hint.hidden = false
  label.textContent = 'Shake globe'
  hint.textContent = results.some(r => r.value) || Number.isFinite(lastOrientation) ? instructions : fallback
}

button.onclick = motionLine.onclick = activateMotion
