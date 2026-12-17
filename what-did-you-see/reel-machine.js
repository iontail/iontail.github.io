import * as T from './lib/three.js'
import {texture,studio,addPart,box,disc,panel,layer,batch} from './cabinet.js'
import {paint,sprite} from './pixels.js'

const tau=Math.PI*2
const ramp=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
const smooth=t=>t*t*(3-2*t)
const mix=T.MathUtils.lerp
const radius=1.43
const faceY=.14,front=1.37
const slotY=-1.59

function stripe() {
  return texture(256,2048,(c,w,h)=>{
    c.fillStyle='#fff2d0'
    c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++) {
      c.save()
      c.translate(0,i*w)
      c.fillStyle='#eadab3'
      c.fillRect(0,0,w,4)
      c.fillRect(0,w-3,w,3)
      if(i<4) {
        const array=sprite(i)
        for(const [y,row] of array.entries()) for(const [x,cell] of row.entries()){
          if(cell===' ')continue
          c.fillStyle=paint(i,cell)
          c.fillRect(x*13+24,y*13+37,13,13)
        }
      } else {
        const signs=[
          'M7 0H9V3H11V5H16V8H13V11H14V15H10V13H6V15H2V11H3V8H0V5H5V3H7Z',
          'M1 3H3V1H7V3H9V1H13V3H15V9H13V11H11V13H9V15H7V13H5V11H3V9H1Z',
          'M9 0H14V2H12V4H10V6H15V8H13V10H11V12H9V14H7V16H4V14H5V12H7V10H1V8H3V6H5V4H7V2H9Z',
          'M3 0H13V2H15V8H13V10H10V12H6V8H9V6H11V4H5V6H1V2H3ZM6 13H10V16H6Z'
        ]
        c.translate(32,32)
        c.scale(12,12)
        const path=new Path2D(signs[i-4])
        c.lineWidth=1.1
        c.strokeStyle='#162441'
        c.stroke(path)
        c.fillStyle=['#ffc919','#ff5f59','#14ceac','#3075ec'][i-4]
        c.fill(path)
      }
      c.restore()
    }
  })
}

// Bend a continuous printed strip around a horizontal shaft.
function drum() {
  const shape=new T.PlaneGeometry(1.107,tau*radius,1,128)
  const v=shape.attributes.position
  for(let i=0;i<v.count;i++) {
    const phi=v.getY(i)/radius
    v.setXYZ(i,v.getX(i),radius*Math.sin(phi),radius*Math.cos(phi))
  }
  shape.computeVertexNormals()
  return shape
}
function faceplate(c,w,h) {
  c.fillStyle='#fff6cf'
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='700 114px Arcade,Screen,sans-serif'
  c.fillText('너 뭐 봤어',w*.443,h*.489)
  c.fillStyle='#ffcc19'
  c.fillText('?',w*.82,h*.489)
  c.fillStyle='#ffbf24'
  for(const x of [62,w-62]) {
    for(let i=-3;i<=3;i++){
      const n=3-Math.abs(i)
      c.fillRect(x+i*10-5,h/2-5-n*10,10,10+20*n)
    }
  }
}

export function makeMachine() {
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!context)return null
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.04,105)
  scene.environment=studio()
  scene.environmentIntensity=.54
  const body=new T.Group(), frame=new T.Group()
  scene.add(body)
  body.add(frame)
  const material=(color,roughness=.33,metalness=.14)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const blue=material(0x184cd9,.29),rim=material(0x4f8cff,.25),dark=material(0x101d47),voidMat=material(0x030919)
  const gold=material(0xffb11c,.28,.28),chrome=material(0xedf6ff,.18,.86),ruby=material(0xff4026,.19,.15)
  const darkGold=material(0xa3550b,.21,.4),iron=material(0x47506a,.26,.62)
  const bulbA=new T.MeshBasicMaterial({color:0xffedb4}),bulbB=bulbA.clone()
  const light=new T.DirectionalLight(0xfffaf0,2.28)
  light.position.set(-4,7,6)
  const side=new T.DirectionalLight(0xbacfff,1.26)
  side.position.set(5,0,6)
  const back=new T.DirectionalLight(0xcbe6ff,2.6)
  back.position.set(1,3,-3)
  scene.add(light,side,back,new T.AmbientLight(0xeef5ff,.55))

  panel(frame,dark,0,0,.2,6.2,4.72,.44,1.42,.18)
  panel(frame,blue,0,0,.68,6.24,4.8,.42,.42,.17)
  panel(frame,rim,0,.02,.74,6.035,4.615,.32,.065,.046)
  panel(frame,blue,0,.02,.83,5.965,4.56,.28,.08,.066)
  for(const d of [-1,1]){
    box(frame,voidMat,d*2.2,-2.45,-.14,1.13,.28,1.32,.1)
    box(frame,iron,d*2.2,-2.45,-.14,1.16,.092,1.36,.032)
    for(let i=0;i<7;i++){
      const vent=box(frame,dark,d*3.11,.91-i*.195,-.27,.05,.086,1.15,.023)
      vent.rotation.x=.12
    }
  }
  // Raised sign, metal display trim and chasing lights.
  panel(frame,dark,0,1.868,.881,4.49,.844,.18,.106,.07)
  panel(frame,gold,0,1.868,.965,4.385,.749,.144,.075,.045)
  panel(frame,voidMat,0,1.868,1.019,4.217,.612,.099,.042,.027)
  layer(frame,texture(1024,166,faceplate),0,1.868,1.023,3.78,.6)
  for(const d of [-1,1]){
    for(let i=0;i<3;i++)box(frame,chrome,d*2.56,1.732+i*.127,.868,.42,.055,.053,.016)
  }
  panel(frame,dark,0,faceY,.9,5.797,2.483,.22,.11,.075)
  panel(frame,darkGold,0,faceY,.953,5.688,2.432,.19,.065,.075)
  panel(frame,gold,0,faceY,1.03,5.625,2.37,.166,.055,.067)
  panel(frame,iron,0,faceY,1.086,5.07,1.902,.15,.08,.042)
  panel(frame,voidMat,0,faceY,1.117,4.952,1.785,.11,.049,.021)
  for(const d of [-1,1]) {
    for(let i=0;i<17;i++){
      const x=(i-8)*.297,y=faceY+d*1.037
      disc(frame,darkGold,x,y,1.041,.086,.034,18)
      disc(frame,(i%2===0)===(d===1)?bulbA:bulbB,x,y,1.061,.055,.022,16)
    }
    for(let i=0;i<7;i++){
      const y=faceY+(i-3)*.313
      disc(frame,darkGold,2.664*d,y,1.041,.085,.032,16)
      disc(frame,i%2?bulbA:bulbB,2.664*d,y,1.06,.057,.015,16)
    }
  }
  const roller=drum()
  const strip=new T.MeshStandardMaterial({map:stripe(),metalness:.03,roughness:.36})
  const reels=Array.from({length:4},(_,i)=>addPart(body,roller,strip,(i-1.5)*1.18,faceY,front-radius))
  for(let i=-1;i<=1;i++){
    box(frame,dark,i*1.18,faceY,1.248,.085,1.672,.319,.037)
    box(frame,chrome,i*1.18,faceY,1.408,.047,1.58,.023,.011)
  }
  // Ticket reader and vents.
  panel(frame,dark,0,slotY,.95,3.528,.616,.17,.105,.055)
  panel(frame,chrome,0,slotY,1.018,3.406,.506,.133,.091,.043)
  panel(frame,voidMat,0,slotY,1.045,3.162,.269,.07,.048,.026)
  box(frame,iron,0,slotY+.073,1.056,2.989,.062,.022,.006)
  const sensor=new T.MeshBasicMaterial({color:0x58f8d4})
  box(frame,sensor,0,slotY+.05,1.075,2.84,.026,.015)
  layer(frame,texture(620,83,(c,w,h)=>{
    c.fillStyle='#fff6dd'
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='900 70px monospace'
    c.fillText('T I C K E T',w/2,h/2)
  }),0,-2.078,.851,1.43,.18)
  for(const d of [-1,1]){
    for(let j=0;j<5;j++)for(let i=0;i<3;i++)disc(frame,dark,d*(2.035+j*.16),-1.45-i*.157,.85,.049,.027,16)
    for(const y of [-2.053,2.118])disc(frame,chrome,d*2.74,y,.866,.064,.03,16)
  }
  // The lever sweeps toward the player, rotating about its pivot.
  const lever=new T.Group()
  lever.position.set(3.655,-.68,-.09)
  body.add(lever)
  for(const [x,w,r,mat] of [[3.14,.55,.61,dark],[3.37,.42,.526,chrome],[3.6,.55,.375,gold],[3.9,.167,.316,iron]]){
    const m=addPart(frame,new T.CylinderGeometry(r,r,w,32),mat,x,-.68,-.09)
    m.rotation.z=Math.PI/2
  }
  addPart(lever,new T.CylinderGeometry(.073,.115,2.23,24),chrome,0,1.1,0)
  addPart(lever,new T.CylinderGeometry(.157,.18,.42,24),iron,0,.395,0)
  addPart(lever,new T.SphereGeometry(.429,36,24),ruby,0,2.196,0)
  batch(frame)


  let width=0,height=0,scale,focal
  const point=new T.Vector3()
  function project(x,y,z) {
    point.set(x,y,z).applyMatrix4(body.matrixWorld).project(camera)
    return [(point.x+1)*width/2,(1-point.y)*height/2]
  }
  function draw(t) {
    if(width!==innerWidth||height!==innerHeight){
      width=innerWidth
      height=innerHeight
      scale=Math.min(width/8.44,height/7.37)
      focal=height/(2*Math.tan(camera.fov*Math.PI/360))
      camera.aspect=width/height
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,2080/Math.max(width,height)))
      renderer.setSize(width,height,false)
    }
    const settle=smooth(ramp(t,0,480))
    const headOn=smooth(ramp(t,940,1930))
    const zoom=ramp(t,1880,2550)
    const push=smooth(zoom*zoom)
    const magnification=Math.max(width/4.41,height/1.297)/scale
    const fill=scale*Math.pow(magnification,push)
    camera.position.z=front+focal/fill
    camera.updateMatrixWorld()
    const bounce=t<395?0:Math.sin((t-395)*.023)*Math.exp((395-t)*.010)
    body.position.set(-.36*(1-headOn),mix(-1.01,.30,settle)+bounce*.14-.44*headOn,0)
    body.scale.setScalar(mix(.68,1,settle))
    body.rotation.set(-.085*(1-headOn),(-.25-.145*(1-settle))*(1-headOn),(.073*(1-settle)+.019)*(1-headOn),'ZXY')
    const drop=smooth(ramp(t,650,920))-smooth(ramp(t,945,1300))
    lever.rotation.x=.08+drop*1.72
    // Keep rotating toward more negative angles, then brake and settle on A through D.
    reels.forEach((mesh,i)=>{
      const u=ramp(t,775+i*26,1430+i*112)
      const run=1-(1-u)*(1-u)
      const bump=u>.78?Math.sin(Math.PI*(u-.78)/.22)*.055:0
      const stop=Math.PI-(i+.5)*tau/8
      mesh.rotation.x=stop+(1-run)*tau*(1+(i+1)/8)-bump
    })
    light.position.x=-5+3*headOn
    const lit=t>1715||Math.floor(t/107)%2===1
    bulbA.color.set(lit?0xfff6ca:0xf78c24)
    bulbB.color.set(!lit||t>1715?0xfff6c9:0xf78c24)
    sensor.color.set(t<740?0x5bfcd7:0xffcb3d)
    renderer.render(scene,camera)
    const [x1,y1]=project(-1.432,slotY,1.066)
    const [x2,y2]=project(1.432,slotY,1.066)
    return {
      x:(x1+x2)/2,y:(y1+y2)/2,
      slotWidth:Math.hypot(x2-x1,y2-y1),angle:Math.atan2(y2-y1,x2-x1),
      width:4.89*fill,height:1.62*fill
    }
  }
  const valid=()=>!context.isContextLost()
  return {canvas,draw,valid}
}
