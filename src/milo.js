import * as T from 'three'
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'

// A small, articulated stage puppet. Shared geometry keeps animation allocation-free.
export function buildStage(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4,4,4,-4,.1,40)
  camera.position.set(0,3.25,15)
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    const half = Math.max(4.45, 2.7*h/w)
    camera.top = half
    camera.bottom = -half
    camera.right = half*w/h
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
  }
  window.addEventListener('resize', resize)
  resize()

  function put(parent, obj, x, y, z) {
    parent.add(obj)
    obj.position.set(x,y,z)
    return obj
  }
  const group = (parent,x,y,z) => put(parent,new T.Group(),x,y,z)
  function mesh(parent,geo,mat,x,y,z) {
    return put(parent,new T.Mesh(geo,mat),x,y,z)
  }
  const sphere = new T.SphereGeometry(1,40,28)
  function oval(parent, mat, x,y,z, w,h,d, angle=0) {
    const ball = mesh(parent,sphere,mat,x,y,z)
    ball.scale.set(w,h,d)
    ball.rotation.z = angle
    return ball
  }
  function curve(parent,mat,r,points) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    return mesh(parent,new T.TubeGeometry(path,24,r,8),mat,0,0,0)
  }
  const paint = (color, roughness=.64, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness})
  const fur = paint(0x202035), ink = paint(0x090817), cream = paint(0xffe3bb)
  const silk = paint(0x343455,.37), red = paint(0xe32e33,.36), pink = paint(0xde6e63)
  const brass = paint(0xffb345,.26,.35), gold = paint(0xffc145,.36)
  const shine = new T.MeshBasicMaterial({ color:0xfff9df })
  scene.add(new T.HemisphereLight(0xffedee,0xff866f,1.05))
  put(scene,new T.DirectionalLight(0xffe9c5,2.1),-4,7,5)
  put(scene,new T.DirectionalLight(0xff7f35,5),4,5,-3)
  put(scene,new T.DirectionalLight(0xbfa8ff,1.25),-5,2,-2)
  oval(scene, new T.MeshBasicMaterial({color:0x190911,transparent:true,opacity:.75}),0,-.02,0,2.25,.19,1)

  const body = group(scene,0,0,0)
  const tail = curve(body,fur,.16,[[.3,1,-.4],[1.4,.4,-.5],[2.05,.85,-.4],[2.1,1.65,-.3],[1.84,1.84,-.3]])
  oval(tail,fur,1.84,1.84,-.3,.161,.161,.161)
  oval(body,fur,0,1.81,0,1.06,1.42,.84)
  oval(body,cream,0,2.32,.57,.62,.85,.29)
  const head = group(body,0,4.48,0)
  oval(head,fur,0,0,0,1.89,1.52,1.32)
  const eyes = []
  const arm = group(body,1,2.54,0)
  oval(arm,silk,.25,-.59,.14,.34,.78,.39,.32)
  oval(arm,cream,.46,-1.08,.28,.32,.18,.36,.32)
  oval(arm,fur,.51,-1.33,.34,.37,.38,.4)
  for (const s of [-1,1]) {
    oval(body,fur,s*.54,.68,0,.43,.75,.5)
    oval(body,ink,s*.64,.22,.18,.56,.28,.72)
    oval(body,silk,s*.53,2.28,.68,.26,.81,.17,-s*.52)
    oval(body,red,s*.36,2.89,.99,.4,.32,.26,s*.32)
    const ear = group(head,s*1.27,1,0)
    ear.rotation.z = -s*.47
    mesh(ear,new T.ConeGeometry(.82,1.78,36),fur,0,.23,0)
    mesh(ear,new T.ConeGeometry(.46,1.03,32),pink,0,.35,.297)
    const eye = group(head,s*.77,.2,1.13)
    eye.rotation.z = s*.085
    oval(eye,gold,0,0,0,.49,.49,.175)
    oval(eye,ink,-.07,-.03,.135,.185,.33,.075)
    oval(eye,shine,-.145,.02,.21,.055,.055,.021)
    const lid = mesh(eye,new T.SphereGeometry(1,36,16,0,Math.PI*2,0,Math.PI/2),fur,0,0,0)
    lid.scale.set(.53,.535,.33)
    lid.position.y = .052
    eyes.push(eye)
    oval(head,fur,s*.76,.76,1,.43,.083,.1,s*.14)
    oval(head,cream,s*.31,-.43,1.23,.49,.34,.19)
    for (let i=0;i<3;i++) {
      oval(head,ink,s*(.46+.13*(i%2)),-.4-.085*i,1.412,.023,.022,.016)
      curve(head,cream,.016,[[s*1.14,-.38-i*.12,1.05],[s*1.72,-.33-i*.18,.86],[s*2.17,-.19-i*.32,.76]])
    }
  }
  const mouth = oval(head,ink,0,-.719,1.245,.25,.035,.086)
  oval(head,pink,0,-.25,1.44,.21,.134,.12)
  oval(body,red,0,2.89,1.13,.21,.23,.2)
  for (const y of [1.05,1.43,1.81]) oval(body,brass,0,y,.85,.074,.074,.055)
  // The left paw holds a vintage ribbed microphone on a brass stand.
  oval(body,silk,-1.02,2.09,.25,.4,.81,.4,-.53)
  oval(body,cream,-1.37,1.77,.56,.33,.29,.33)
  const mic = group(scene,-1.58,0,1.5)
  mesh(mic,new T.CylinderGeometry(.054,.075,2.97,16),brass,0,1.5,0)
  oval(mic,ink,0,.02,0,.54,.12,.47)
  oval(mic,brass,0,.065,0,.46,.1,.35)
  oval(mic,fur,0,1.9,.15,.37,.36,.31)
  const grille = group(mic,0,3.08,0)
  grille.rotation.z = -.2
  mesh(grille,new RoundedBoxGeometry(.75,1.03,.57,4,.25),brass,0,0,0)
  const slot = new RoundedBoxGeometry(.63,.065,.22,2,.032)
  for (let i=-3;i<=3;i++) mesh(grille,slot,ink,0,i*.113,.196-.001*i*i).scale.x = 1-i*i*.038
  mesh(grille,new RoundedBoxGeometry(.086,.84,.09,2,.04),brass,0,0,.295)

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let last = -100, focus = 0, aim = 0
  // stare: he has stopped the joke to look at you. look: first he checks what you were looking at.
  return (ms, voice, reaction, outcome, stare = 0, look = 0) => {
    if (ms-last < (reduced.matches ? 80 : 32)) return
    last = ms
    const t = reduced.matches ? 0 : ms/1000
    const gesture = reduced.matches ? 0 : reaction
    const blink = Math.max(.06,Math.min(1,Math.abs((t+2)%4.9-2.45)*12))
    focus += (stare - focus) * .22
    aim += (look - aim) * .25
    for (const eye of eyes) eye.scale.y = stare ? 1-.14*stare : blink
    mouth.scale.y = .04 + voice*.195
    mouth.position.y = -.72 - voice*.1
    head.rotation.set(outcome === 'smiled' ? .38 : .045*Math.sin(t*2.6)+voice*.08, (-.14+Math.sin(t)*.06)*(1-Math.min(1,focus))+aim*.7, .04*Math.cos(t*1.07)*(1-Math.min(1,focus))+gesture*.17)
    head.scale.setScalar(1+.07*focus)
    head.position.x = -.12-gesture*.24
    head.position.y = 4.48+.04*Math.sin(t*2.9)-gesture*.12
    arm.rotation.z = .08 + gesture*1.95 + voice*.14
    tail.rotation.z = .08*Math.sin(t*2)
    renderer.render(scene,camera)
  }
}
