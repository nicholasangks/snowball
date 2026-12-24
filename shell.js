import * as T from 'three'

const vertexShader = `
  varying vec3 local;
  varying vec3 facing;
  void main(){
    local = position;
    facing = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`

// Paint the far wall through a refracted sight line. The front surface is
// composited after the particles, keeping its reflections above the snow.
function bowl(painting, panorama) {
  const geometry = new T.SphereGeometry(394,128,80)
  const interior = new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.BackSide,
    uniforms:{ panorama:{value:panorama} },
    vertexShader,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform mat3 normalMatrix;
      varying vec3 facing;
      void main(){
        vec3 n = normalize(facing);
        float r = length(n.xy);
        // Bend the sight line through water, flattening the painted skyline
        // in the middle and compressing the image near the glass rim.
        vec3 surface = vec3(n.xy,-n.z);
        vec3 ray = refract(vec3(0.,0.,-1.),surface, .75);
        vec3 view = normalize(surface - .37*ray);
        // Counter-rotate the sight line so the distant skyline rises
        // behind the foreground snow when looking down into the bowl.
        float angle = -1.66*asin(normalMatrix[1].z);
        float c = cos(angle), s = sin(angle);
        view.yz = mat2(c,-s,s,c)*view.yz;
        vec3 p = transpose(normalMatrix)*view;
        float u = atan(p.x,p.z)/6.2831853;
        vec2 uv = vec2(.519+u,.43+.61*p.y);
        uv.y = clamp(uv.y,.005,.995);
        vec3 color = textureLod(panorama,uv,.45).rgb;
        vec3 glow = textureLod(panorama,uv,4.).rgb;
        float warm = max(0.,glow.r-glow.b);
        color += vec3(1.,.49,.08)*warm*.38;
        color = mix(color,vec3(.026,.046,.19),smoothstep(.83,1.,uv.y));
        color = mix(color,vec3(.79,.84,1.),smoothstep(.61,.74,-p.y));
        color *= 1.-.48*smoothstep(.64,.98,r);
        color += vec3(.04,.08,.19)*smoothstep(.6,.95,r);
        gl_FragColor = vec4(color,1.);
      }`
  }))
  const glass = new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{painting:{value:painting}},
    transparent:true, depthWrite:false, premultipliedAlpha:true,
    vertexShader,
    fragmentShader:`
      uniform sampler2D painting;
      varying vec3 facing;
      float bell(float d,float width){
        float t=d/width;
        return exp(-t*t);
      }
      void main(){
        vec3 n = normalize(facing);
        float r = length(n.xy);
        vec2 pixel = vec2(430.,819.)+n.xy*vec2(404.,-404.);
        vec3 rim = texture2D(painting,vec2(pixel.x/873.,1.-pixel.y/1801.)).rgb;
        float brush = smoothstep(.74,.94,r)*smoothstep(.22,.63,n.y);
        float fresnel = .025+.84*pow(1.-n.z,3.);
        vec3 silver = vec3(.74,.86,1.);
        vec3 gold = vec3(1.,.84,.55);
        vec3 color = mix(silver,rim,brush)*max(fresnel,brush*.81);
        float opacity = max(fresnel,brush*.81);

        // Broad skylight plus narrow, curved highlights along the glass lip.
        float a = atan(n.y,n.x);
        float window = bell(a-2.32,.35);
        float side = bell(a-.57,.52);
        float bounce = bell(a+.86,.43);
        color += silver*(.19*window*bell(r-.73,.13)+.13*side*bell(r-.81,.12));
        color += gold*window*(.74*bell(r-.834,.044)+.47*bell(r-.763,.012));
        color += silver*side*(.52*bell(r-.885,.023)+.36*bell(r-.92,.009));
        color += gold*bounce*(.32*bell(r-.924,.035)+.16*bell(r-.86,.075));
        color += silver*(.41*bell(r-.988,.009)+.18*bell(r-.953,.008));
        color += vec3(.23,.29,.47)*bell(r-.936,.039)*(.56+.4*sin(5.*a));
        gl_FragColor = vec4(color,opacity);
      }`
  }))
  glass.renderOrder = 2
  const group = new T.Group()
  group.add(interior,glass)
  return group
}

function turned(profile,material) {
  const points = profile.map(([radius,y])=>new T.Vector2(radius,y))
  return new T.Mesh(new T.LatheGeometry(points,128),material)
}

// A shallow mound closes the bottom of the globe and hides the brass mount.
function snowbank(panorama) {
  const material = new T.ShaderMaterial({
    uniforms:{panorama:{value:panorama}},
    vertexShader,
    fragmentShader:`
      varying vec3 local;
      uniform sampler2D panorama;
      void main(){
        vec2 uv = vec2(.5+local.x*.0009,.083+local.z*.00027);
        vec3 color = texture2D(panorama,uv).rgb;
        float r = length(local.xz)/267.;
        color = mix(color,vec3(.99,.96,1.),.41);
        color *= 1.-.19*smoothstep(.76,1.,r);
        color += vec3(.13,.072,.015)*exp(-length(local.xz-vec2(119.,-91.))*.009);
        gl_FragColor = vec4(color,1.);
      }`
  })
  return turned([[268,-294],[264,-289],[245,-286],[208,-282],[142,-279],[60,-278],[0,-278]],material)
}

function pedestal(wrap) {
  // The painting supplies the light and color, including the ochre lip.
  // Fade only the snowy hem into the surrounding ground.
  const profile = [
    [320,-535,0,0], [318,-521,.053,.83], [316,-509,.115,1],
    [299,-447,.385,1], [279,-338,.859,1], [292,-335,.87,1],
    [296,-328,.90,1], [294,-310,.97,1], [283,-301,.994,1],
    [264,-293,1,1], [0,-293,1,1]
  ]
  const mesh = turned(profile,new T.MeshBasicMaterial({
    map:wrap, vertexColors:true, transparent:true
  }))
  const uv = mesh.geometry.attributes.uv
  const colors = new T.BufferAttribute(new Float32Array(uv.count*4),4)
  for (let i=0;i<uv.count;i++) {
    const [, ,v,alpha] = profile[i%profile.length]
    uv.setXY(i,uv.getX(i)*3+.507,v)
    colors.setXYZW(i,1,1,1,alpha)
  }
  mesh.geometry.setAttribute('color',colors)
  return mesh
}

export function buildShell(world) {
  const loader = new T.TextureLoader()
  const painting = loader.load('/winter.jpg')
  const panorama = loader.load('/panorama.jpg')
  panorama.wrapS = T.RepeatWrapping
  const wrap = loader.load('/gouache.jpg')
  wrap.colorSpace = T.SRGBColorSpace
  wrap.wrapS = T.RepeatWrapping
  world.add(bowl(painting,panorama),snowbank(panorama),pedestal(wrap))
}
