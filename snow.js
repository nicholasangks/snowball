// World units match pixels in the 899 × 1750 painting, relative to the glass center.
const random = () => Math.random() * 2 - 1
export function gravity(beta, gamma, angle) {
  const rad = Math.PI / 180
  const b = beta * rad, g = gamma * rad, a = angle * rad
  const x = Math.cos(b) * Math.sin(g), y = Math.sin(b)
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), -Math.cos(b) * Math.cos(g)]
}

export function flake() {
  let x, y, z
  do {
    x = random() * 370
    y = random() * 370
    z = random() * 370
  } while (x*x + y*y + z*z > 370**2 || y > 285)
  const size = .8 + Math.random() ** 2 * 3.7
  return { x,y,z, vx:0,vy:0,vz:0, size, phase:random()*Math.PI,
    radius: 371 - Math.random()*16, floor: 294 - Math.random()*25,
    drag: 1.7 + Math.random()*1.5, speed: 12 + size*8 + Math.random()**1.6*100,
    flow:0, flowPhase:0 }
}

export function shake(flakes, strength, [gx,gy,gz] = [0,1,0]) {
  const phase = random()*Math.PI
  const energy = Math.min(1.5,.35 + strength)
  for (const p of flakes) {
    const residual = p.flow
    // Keep the circulation phase while the water is still moving.
    if (residual < .06) p.flowPhase = phase
    p.flow = Math.min(1.65, Math.hypot(residual,energy))
    // A pressure pulse lifts settled flakes and kicks them sideways.
    const lift = (120 + 410*Math.max(0,(p.x*gx+p.y*gy+p.z*gz)/p.radius))*energy
    const pulse = 1/(1 + 1.7*residual)
    p.vx = p.vx*.75 + (-gx*lift + random()*220*energy)*pulse
    p.vy = p.vy*.75 + (-gy*lift + random()*220*energy)*pulse
    p.vz = p.vz*.75 + (-gz*lift + random()*220*energy)*pulse
  }
}

export function step(p, dt, time, [gx,gy,gz]) {
  const drag = 1 - Math.exp(-p.drag*dt)
  p.flow *= Math.exp(-.92*dt)
  const current = p.flow*370
  const phase = p.flowPhase + time*.9
  // Three overlapping circulation rolls carry nearby flakes together.
  // Each flow component varies across its transverse axes.
  const waterX = current*(.65*Math.sin(p.y*.011+phase) + .35*Math.cos(p.z*.013-phase))
  const waterY = current*(.64*Math.sin(p.z*.012+phase) - .36*Math.cos(p.x*.010+phase))
  const waterZ = current*(.62*Math.sin(p.x*.013-phase) - .38*Math.cos(p.y*.012+phase))
  // The main roll rises near the center and returns along the glass.
  const depth = p.x*gx + p.y*gy + p.z*gz
  const acrossSq = p.x*p.x + p.y*p.y + p.z*p.z - depth*depth
  const updraft = current*.72*(1 - 2*acrossSq/(p.radius*p.radius))
  const fall = p.speed - updraft
  p.vx += (gx*fall + waterX - p.vx)*drag
  p.vy += (gy*fall + waterY - p.vy)*drag
  p.vz += (gz*fall + waterZ - p.vz)*drag
  p.x += p.vx*dt
  p.y += p.vy*dt
  p.z += p.vz*dt
  if (p.y > p.floor) {
    p.y = p.floor
    p.vy = -Math.abs(p.vy)*.16
    p.vx *= Math.exp(-1.4*dt)
    p.vz *= Math.exp(-1.4*dt)
  }
  const d2 = p.x*p.x + p.y*p.y + p.z*p.z
  if (d2 > p.radius*p.radius) {
    const d = Math.sqrt(d2)
    const nx = p.x/d, ny = p.y/d, nz = p.z/d
    const impulse = 1.10*Math.max(0, nx*p.vx + ny*p.vy + nz*p.vz)
    p.x = nx*p.radius
    p.y = ny*p.radius
    p.z = nz*p.radius
    p.vx -= nx*impulse
    p.vy -= ny*impulse
    p.vz -= nz*impulse
  }
}
