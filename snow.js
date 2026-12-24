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
    drag: 2.9 - size*.29, speed: 25 + size*14 + random()*10 }
}

export function shake(flakes, strength, [gx,gy,gz]) {
  const spin = Math.sign(random()) * strength
  for (const p of flakes) {
    const lift = strength * (740 + 420*random())
    p.vx = p.vx*.25 - gx*lift + random()*540*strength - p.y*spin
    p.vy = p.vy*.25 - gy*lift + random()*540*strength + p.x*spin
    p.vz = p.vz*.25 - gz*lift + random()*470*strength
  }
}

export function step(p, dt, time, [gx,gy,gz]) {
  const wave = time*1.6 + p.phase + p.y*.008
  const drag = 1 - Math.exp(-p.drag*dt)
  p.vx += (gx*p.speed + 18*Math.sin(wave) - p.vx)*drag
  p.vy += (gy*p.speed + 12*Math.cos(wave) - p.vy)*drag
  p.vz += (gz*p.speed + 12*Math.sin(wave*1.3) - p.vz)*drag
  p.x += p.vx*dt
  p.y += p.vy*dt
  p.z += p.vz*dt
  if (p.y > p.floor) {
    p.y = p.floor
    p.vy = -Math.abs(p.vy)*.16
    p.vx *= Math.exp(-4*dt)
    p.vz *= Math.exp(-4*dt)
  }
  const d2 = p.x*p.x + p.y*p.y + p.z*p.z
  if (d2 > p.radius*p.radius) {
    const d = Math.sqrt(d2)
    const nx = p.x/d, ny = p.y/d, nz = p.z/d
    const impulse = 1.22*Math.max(0, nx*p.vx + ny*p.vy + nz*p.vz)
    p.x = nx*p.radius
    p.y = ny*p.radius
    p.z = nz*p.radius
    p.vx -= nx*impulse
    p.vy -= ny*impulse
    p.vz -= nz*impulse
  }
}
