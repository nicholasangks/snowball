import test from 'node:test'
import assert from 'node:assert/strict'
import { flake, gravity, step, shake } from './snow.js'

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
    for (let frame=0; frame<1500; frame++) {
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

test('particles with higher terminal speeds settle first', () => {
  const particles = [25,95].map(speed => ({
    ...flake(), x:0, y:-150, z:0, speed, drag:2, floor:280
  }))
  for (let frame=0; frame<360; frame++) {
    for (const p of particles) step(p,1/60,frame/60,[0,1,0])
  }
  assert.ok(particles[0].y < 25)
  assert.equal(particles[1].y,280)
})

test('a shake lifts settled flakes and spreads them before the current fades', () => {
  const particles = Array.from({length:600}, () => ({
    ...flake(), x:10, y:270, z:0, vx:0, vy:0, vz:0
  }))
  shake(particles,1,[0,1,0])
  let peakLiftedCount = 0
  for (let frame=0; frame<75; frame++) {
    for (const p of particles) step(p,1/60,frame/60,[0,1,0])
    peakLiftedCount = Math.max(peakLiftedCount, particles.filter(p => p.y < 145).length)
  }
  assert.ok(peakLiftedCount > 150)
  const spread = key => Math.max(...particles.map(p => p[key])) - Math.min(...particles.map(p => p[key]))
  assert.ok(spread('x') > 170)
  assert.ok(spread('z') > 170)
  for (let frame=75; frame<2400; frame++) {
    for (const p of particles) step(p,1/60,frame/60,[0,1,0])
  }
  assert.ok(particles.every(p => p.y > p.floor-1))
})

test('repeated shakes build on the existing current without resetting it', () => {
  const particle = flake()
  shake([particle],.8)
  for (let frame=0; frame<15; frame++) step(particle,1/60,frame/60,[0,1,0])
  const {flow,flowPhase} = particle
  shake([particle],.4)
  assert.equal(particle.flowPhase,flowPhase)
  assert.ok(particle.flow > flow)
  for (let i=0; i<12; i++) shake([particle],1.6)
  assert.ok(particle.flow <= 1.65)
})

test('shaking a cluster at the glass sends flakes back into the interior', () => {
  for (const side of [-1,1]) {
    const particles = Array.from({length:400}, () => {
      const p = flake()
      return {...p, x:side*(p.radius-1), y:0, z:0}
    })
    shake(particles,.85,[side,0,0])
    for (let frame=0; frame<60; frame++) {
      if (frame === 20) shake(particles,.6,[side,0,0])
      for (const p of particles) step(p,1/60,frame/60,[side,0,0])
    }
    const dispersed = particles.filter(p => Math.hypot(p.x,p.y,p.z) < p.radius*.94)
    assert.ok(dispersed.length > particles.length*.65)
  }
})

test('a moderate shake spreads flakes across the visible glass from several resting positions', () => {
  for (const down of [[0,1,0],[1,0,0],[0,0,-1]]) {
    const particles = Array.from({length:800}, () => {
      const p = flake()
      return {...p, x:down[0]*(p.radius-1), y:down[1]*p.floor, z:down[2]*(p.radius-1)}
    })
    shake(particles,.55,down)
    for (let frame=0; frame<60; frame++) {
      for (const p of particles) step(p,1/60,frame/60,down)
    }
    const cells = new Map()
    for (const p of particles) {
      const cell = Math.floor((p.x+400)/100) + ',' + Math.floor((p.y+400)/100)
      cells.set(cell,(cells.get(cell) ?? 0)+1)
    }
    assert.ok(cells.size >= 23)
    assert.ok(Math.max(...cells.values()) < particles.length*.23)
  }
})
