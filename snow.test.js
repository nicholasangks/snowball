import test from 'node:test'
import assert from 'node:assert/strict'
import { flake, gravity, globeGravity, step, shake } from './snow.js'

test('screen rotation and inversion preserve the physical direction of gravity', () => {
  for (const [angles, expected] of [
    [[90,0,0],[0,1,0]], [[-90,0,0],[0,-1,0]], [[0,90,0],[1,0,0]],
    [[0,90,90],[0,1,0]], [[0,-90,270],[0,1,0]], [[0,0,0],[0,0,-1]]
  ]) {
    gravity(...angles).forEach((v,i) => assert.ok(Math.abs(v-expected[i]) < 1e-6))
  }
})

test('flakes stay inside the glass through repeated shakes and settle after turning', () => {
  const particles = Array.from({length:100},flake)
  for (const down of [[0,1,0],[1,0,0],[0,-1,0],[0,0,-1]]) {
    shake(particles,1.45,down)
    for (let frame=0; frame<750; frame++) {
      for (const p of particles) {
        step(p,.04,frame*.04,down)
        assert.ok(Math.hypot(p.x,p.y,p.z) <= p.radius+1e-6)
        assert.ok(p.y <= p.floor)
      }
    }
    const projection = particles.reduce((sum,p) => sum+p.x*down[0]+p.y*down[1]+p.z*down[2],0)
    assert.ok(projection/particles.length > 260)
  }
})

test('settled snow follows a tilt in either direction without shaking', () => {
  for (const side of [-1,1]) {
    const p = Object.assign(flake(), {x:0,y:270,z:0,floor:270,speed:60})
    const down = gravity(45,side*60,0)
    for (let i=0;i<120;i++) step(p,1/60,i/60,down)
    assert.ok(side*p.x > 8)
    assert.ok(p.y <= p.floor)
  }
})

test('a shallow tilt keeps its direction with the phone nearly flat', () => {
  for (const side of [-1,1]) {
    const [x,y,z] = globeGravity(gravity(side*12,side*12,0))
    assert.ok(side*x > .4)
    assert.ok(side*y > .4)
    assert.ok(Math.abs(z) < .8)
  }
})

test('suspended flakes migrate with a tilt and settle across different depths', () => {
  const particles = [70,170].map(suspension => ({
    ...flake(), x:0, y:270, z:0, speed:65, phase:0, suspension
  }))
  for (const side of [1,-1]) {
    for (let frame=0; frame<1200; frame++) {
      for (const p of particles) step(p,1/60,frame/60,[side,0,0])
    }
    assert.ok(side*particles[0].x > 40)
    assert.ok(side*(particles[1].x-particles[0].x) > 70)
  }
})
