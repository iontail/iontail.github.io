import * as T from './lib/three.js'
import {marquee,glass} from './display.js'
import {cabinet} from './cabinet.js'
import {makeField} from './matrix.js'

const mix=T.MathUtils.lerp
const clamp=t=>Math.max(0,Math.min(t,1))
const progress=(ms,start,duration)=>clamp((ms-start)/duration)
const ease=t=>t*t*t*(t*(6*t-15)+10)
const smooth=t=>t*t*(3-2*t)
const motion=matchMedia('(prefers-reduced-motion: reduce)')

export function buildMachine(sceneEl) {
  const canvas=sceneEl.querySelector('canvas')
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
  if (!context) return null
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(23,1,.04,105)
  const display=marquee()
  const {body,keys,main}=cabinet(scene,display)
  const field=makeField(display,camera,renderer)
  const reflected=display.uniforms
  const displayEl=sceneEl.querySelector('.machine-display')
  const shadow=sceneEl.querySelector('.shadow')
  let width,height,scale,cx,cy,focal,compact,glassCorners
  let frame=0, previous=0,ledTime=0,introStart,active=true,lost=false
  let aimX=0,aimY=0,x=0,y=0,down='',hover='',travel=null,elapsed=0
  let intro=motion.matches?3000:0
  const vec=new T.Vector3()
  const capture=new AbortController()
  const events={signal:capture.signal}
  const point=(x,y,z)=>{
    vec.set(x,y,z).applyMatrix4(body.matrixWorld).project(camera)
    return [(vec.x+1)*width/2,(1-vec.y)*height/2]
  }
  function fitElement(el,px,py,pz,w,h) {
    const minHeight=compact?Math.max(h,43/scale):h
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>point(px+a*w/2,py+b*minHeight/2,pz))
    if(el===displayEl)glassCorners=corners
    const xs=corners.map(c=>c[0]),ys=corners.map(c=>c[1])
    const x0=Math.min(...xs),y0=Math.min(...ys)
    Object.assign(el.style,{left:x0+'px',top:y0+'px',width:Math.max(...xs)-x0+'px',height:Math.max(...ys)-y0+'px',
      clipPath:'polygon('+corners.map(([x,y])=>`${x-x0}px ${y-y0}px`).join(',')+')'})
  }
  function layout() {
    if (!active||!sceneEl.clientWidth) return
    width=sceneEl.clientWidth
    height=sceneEl.clientHeight
    compact=width/height<1.06
    scale=compact?Math.min(width/6.55,height/12.62):Math.min(width/14.3,height/9.68)
    cx=width*(compact?.515:.73)
    cy=height*(compact?.648:.496)
    focal=height/(2*Math.tan(camera.fov*Math.PI/360))
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,2360/Math.max(width,height)))
    renderer.setSize(width,height,false)
    previous=0
    schedule()
  }
  // Focus on the projected glass before easing to the physical center of the cabinet.
  function frameCamera(pull,align,push) {
    const amount=ease(pull)*(1-push)
    const spin=Math.sin(Math.PI*ease(pull))*(1-push)
    const zTurn=(compact?.034:.085)+x*.023
    body.rotation.set(
      (.188+y*.079-align*.072)*amount+.084*spin,
      ((compact?-.26:-.391)+x*.139+align*.158)*amount-.155*spin,
      (zTurn+align*.046)*amount+.077*spin,'ZXY')
    const endScale=scale*(1+align*.087)
    const fullRow=width/4.28
    const zoom=Math.max(fullRow,height/2.07)
    const exitScale=compact?width/4.05:Math.min(zoom,Math.max(width/6.25,height/4.65))
    const size=Math.exp(mix(Math.log(push?exitScale:zoom),Math.log(endScale),amount))
    // Keep the four pairs of eyes in frame even with the camera close to portrait glass.
    reflected.stretch.value=push?1:(zoom/fullRow)**(1-amount)
    reflected.reveal.value=amount
    reflected.tilt.value.set(x,y)
    camera.position.z=focal/size+(glass.z+.088)*(1-amount)
    camera.clearViewOffset()
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    body.updateMatrixWorld(true)
    const [fx,fy]=point(0,glass.y,glass.z+.088)
    const pan=amount*(1-push*.65)
    camera.setViewOffset(width,height,mix(fx-width/2,width/2-cx,pan),mix(fy-height/2,height/2-cy,amount),width,height)
    main.position.x=-5.5+x*1.35
    main.position.y=7-y
    const [ax,ay]=point(-2.1,-3.55,.5),[bx,by]=point(2.1,-3.55,.5)
    Object.assign(shadow.style,{left:(ax+bx)/2+'px',top:(ay+by)/2+'px',width:(bx-ax)*1.3+'px',height:scale*.75+'px',transform:`translate(-46%,-53%) rotate(${Math.atan2(by-ay,bx-ax)}rad)`,opacity:amount*.9})
    if (amount>.89&&!push) {
      fitElement(displayEl,0,glass.y,glass.z,glass.w,glass.h)
      keys.forEach(k=>fitElement(k.el,k.x,k.y,k.moving.position.z,k.w,k.h))
    }
  }
  function render(now) {
    frame=0
    if(!active||lost||!width||document.hidden)return
    const still=motion.matches
    const idle=!travel && intro>=3000 && !down && Math.abs(x-aimX)+Math.abs(y-aimY)<.001 && keys.every(k=>k.press<.005&&Math.abs(k.hover-Number(hover===k.name))<.01)
    if (!still&&idle&&now-previous<67)return schedule()
    const dt=Math.min(.08,(now-previous)/1000)
    previous=now
    introStart??=now
    if(intro<3000)intro=still?3000:Math.min(3000,now-introStart)
    const tilt=1-Math.exp(-dt*7)
    x=still?0:mix(x,aimX,tilt)
    y=still?0:mix(y,aimY,tilt)
    elapsed=travel?Math.max(0,now-travel.time):0
    const entering=travel?.open
    const align=entering?smooth(progress(elapsed,0,440)):0
    const push=entering?ease(progress(elapsed,125,968)):0
    const pull=progress(intro,1080,1730)
    const activate=travel?travel.name:down
    keys.forEach(k=>{
      const hot=hover===k.name
      const pressed=activate===k.name&&(down===k.name||elapsed<155)
      k.press=still?Number(pressed):mix(k.press,Number(pressed),1-Math.exp(-dt*34))
      k.hover=still?0:mix(k.hover,hot?1:0,1-Math.exp(-dt*14))
      k.moving.position.z=1.31+k.hover*.043-k.press*.176
      k.moving.position.y=k.y-k.press*.041
    })
    const time=entering?elapsed:0
    if(time<1100)frameCamera(pull,align,push)
    if(now-ledTime>(entering?28:60)||!ledTime||still) {
      display.pixels(still?2100:now,intro,hover,travel?.label,time)
      ledTime=now
    }
    sceneEl.style.setProperty('--brand',smooth(progress(intro,1820,845))*(1-smooth(progress(time,120,490))))
    sceneEl.classList.toggle('rest',intro>2470)
    if(time<1100)renderer.render(scene,camera)
    if(entering){
      if(time>530)field(time,point,width,height)
      if(time>=1880&&!travel.opened){
        travel.opened=true
        entering()
      }
      while(travel.notes.length&&time>=travel.notes[0][0])travel.sound(travel.notes.shift()[1])
    }
    if(!sceneEl.classList.contains('lit')) {
      sceneEl.classList.add('lit')
      sceneEl.classList.remove('boot')
    }
    if(travel&&(still||elapsed>=travel.duration))finish()
    if(!still||travel)schedule()
  }
  function schedule() {
    if (!frame&&active&&!lost&&!document.hidden)frame=requestAnimationFrame(render)
  }
  function finish() {
    const done=travel?.resolve
    travel=null
    done?.()
  }
  function skip() {
    intro=3000
    schedule()
  }
  function stop() {
    active=false
    cancelAnimationFrame(frame)
    frame=0
    finish()
  }
  function resume() {
    if(lost)return
    active=true
    aimX=aimY=x=y=0
    hover=down=''
    intro=3000
    ledTime=0
    layout()
    cancelAnimationFrame(frame)
    render(performance.now())
  }
  function enter(name,open,sound) {
    if(lost||document.hidden||motion.matches||!width)return
    skip()
    const notes=[[1040,'bell1'],[1260,'bell2'],[1480,'bell3'],[1700,'bell4']]
    const label=open?(name==='players'?'티켓 준비 중':'진행 준비 중'):''
    return new Promise(resolve=>{
      travel={name,open,sound,notes,label,time:performance.now(),duration:open?2550:195,resolve}
      schedule()
    })
  }
  for (const k of keys) {
    k.el=sceneEl.querySelector(`[data-act="${k.name}"]`)
    k.el.addEventListener('pointerenter',()=>{hover=k.name;schedule()},events)
    k.el.addEventListener('pointerleave',()=>{hover='';schedule()},events)
    k.el.addEventListener('pointerdown',()=>{down=k.name;schedule()},events)
    k.el.addEventListener('focus',()=>{hover=k.name;skip()},events)
    k.el.addEventListener('blur',()=>{hover='';schedule()},events)
  }
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,()=>{down='';schedule()},events)
  sceneEl.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||travel||motion.matches)return
    aimX=e.clientX/width*2-1
    aimY=e.clientY/height*2-1
    schedule()
  },events)
  sceneEl.addEventListener('pointerleave',()=>{aimX=aimY=0;schedule()},events)
  sceneEl.addEventListener('pointerdown',()=>{if(intro<2300)skip()},events)
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')skip()},events)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();else schedule()},events)
  motion.addEventListener('change',skip,events)
  const observer=new ResizeObserver(layout)
  observer.observe(sceneEl)
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true
    stop()
    capture.abort()
    observer.disconnect()
    sceneEl.classList.remove('lit','boot')
    sceneEl.classList.add('rest')
    sceneEl.querySelectorAll('.machine>*').forEach(el=>el.removeAttribute('style'))
    sceneEl.style.setProperty('--brand',1)
  },{once:true})
  layout()
  return {enter,stop,resume,cancel:finish,valid:()=>!lost,glassCorners:()=>glassCorners}
}
