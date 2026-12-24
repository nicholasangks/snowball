import * as T from 'three'
import { buildShell } from './shell.js'

export function createGlobe(flakes) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true})
  if (!context) return null
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-436.5,436.5,430,-670,1,2000)
  camera.position.z = 1000
  const world = new T.Group()
  scene.add(world)
  buildShell(world)
  // Leave a small scatter of settled flakes above the curved snow surface.
  for (const p of flakes) p.floor = 265 + Math.random()*12
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(flakes.length*3),3)
  const sizes = new T.BufferAttribute(new Float32Array(flakes.length),1)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('size',sizes)
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      attribute float size;
      varying float light, blur;
      void main(){
        vec4 pos = modelViewMatrix * vec4(position,1.);
        float depth = (pos.z+1000.)/394.;
        light = .81 + depth*.27;
        blur = smoothstep(.45,.98,depth);
        gl_Position = projectionMatrix * pos;
        gl_PointSize = size * light * (1.+blur*.95);
      }`,
    fragmentShader:`
      varying float light, blur;
      void main(){
        float r = length(gl_PointCoord-.5);
        gl_FragColor = vec4(1.,.99,.96,light*(1.-blur*.59)*(1.-smoothstep(.29-.28*blur,.5,r)));
      }`
  })
  const particles = new T.Points(geometry,material)
  particles.frustumCulled = false
  world.add(particles)
  canvas.className = 'globe'
  canvas.setAttribute('aria-hidden','true')
  const container = document.querySelector('.scene')
  container.append(canvas)
  container.querySelector('img').src = '/square.jpg'
  new ResizeObserver(() => {
    const width = Math.min(1200,Math.round(canvas.clientWidth*devicePixelRatio*1.25))
    renderer.setSize(width,width*1100/873,false)
    flakes.forEach((p,i)=>sizes.setX(i,p.size*2.6*width/873))
    sizes.needsUpdate = true
  }).observe(canvas)

  world.rotation.x = .085
  const inverse = world.quaternion.clone().invert()
  return {
    render() {
      flakes.forEach((p,i)=>positions.setXYZ(i,p.x,-p.y,p.z))
      positions.needsUpdate = true
      renderer.render(scene,camera)
    },
    localGravity([x,y,z]) {
      const v = new T.Vector3(x,-y,z).applyQuaternion(inverse)
      return [v.x,-v.y,v.z]
    }
  }
}
