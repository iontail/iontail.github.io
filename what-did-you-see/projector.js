import {icon} from './pixels.js'
import {ticketCount,ticketInfo} from './arcade.js'
import {stops,zoomStart,zoomEnd,focusOffset,position,paperWidth,paperHeight,printStrip} from './reel-strip.js'

const openAt=zoomStart+300

const motion=matchMedia('(prefers-reduced-motion: reduce)')
const pct=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
const smooth=x=>x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
let projection

// Prewarm while the player chooses a ticket.
export function readyProjector() {
  if(motion.matches)return
  projection??=import('./reel-machine.js').then(({makeMachine})=>{
    const machine=makeMachine()
    machine?.draw(0)
    return machine
  }).catch(()=>null)
}

function flatMachine() {
  const canvas=document.createElement('div')
  canvas.className='flat-machine'
  const strip=document.createElement('canvas')
  strip.width=paperWidth
  strip.height=paperHeight
  printStrip(strip.getContext('2d'))
  canvas.innerHTML=`<strong>너 뭐 봤어?</strong>
    <div class="flat-reels">${stops.map(()=>'<div></div>').join('')}</div>
    <i></i><b></b>`
  canvas.style.setProperty('--strip',`url("${strip.toDataURL()}")`)
  canvas.style.setProperty('--rows',ticketCount)
  const reels=[...canvas.querySelector('.flat-reels').children]
  function draw(t,selected) {
    const unit=Math.min(innerWidth/8.44,innerHeight/7.37)
    const start=smooth(pct(t,0,480))
    const progress=pct(t,zoomStart,zoomEnd)
    const zoom=smooth(progress)
    const offset=focusOffset(progress,innerWidth,innerHeight)
    const s=unit*mix(.7,1,start)*Math.pow(Math.max(innerWidth/4.41,innerHeight/1.29)/unit,zoom)
    canvas.style.fontSize=s+'px'
    canvas.style.transform=`translate(calc(-50% - ${offset*s}px),-50%) rotate(${5*(1-start)}deg)`
    reels.forEach((el,i)=>{
      const pos=position(t,i,selected)
      el.style.backgroundPositionY=100*pos/(ticketCount-1)+'%'
      el.classList.toggle('locked',t>=stops[i])
    })
    return {x:innerWidth/2,y:innerHeight/2+1.49*s,slotWidth:2.85*s,angle:0,width:s*4.64,height:s*1.38}
  }
  return {canvas,draw}
}

function carry(el,stage) {
  const stub=el.querySelector('.stub')
  const rect=stub.getBoundingClientRect()
  const style=getComputedStyle(stub)
  const w=parseFloat(style.width),h=parseFloat(style.height)
  const m=new DOMMatrixReadOnly(getComputedStyle(el).transform)
  const angle=Math.atan2(m.b,m.a)
  const scale=Math.hypot(m.a,m.b)
  const topX=rect.left+rect.width/2-m.c*h/2
  const topY=rect.top+rect.height/2-m.d*h/2

  // Move one rigid stub behind a clipping edge fixed to the slot.
  const guide=document.createElement('div')
  guide.className='tickets ticket-feed'+(el.closest('.six')?' six':'')
  guide.setAttribute('aria-hidden','true')
  guide.style.width=w+'px'
  guide.style.height=h+'px'
  const card=document.createElement('div')
  card.className='ticket carried'
  card.style.cssText=el.style.cssText
  card.append(stub.cloneNode(true))
  guide.append(card)
  stage.append(guide)
  el.style.visibility='hidden'

  function move(t,pose) {
    if(!guide.isConnected)return
    if(t>=905){guide.remove();return}
    const a=smooth(pct(t,0,465)),arc=Math.sin(Math.PI*a)
    const x=mix(topX,pose.x,a)-arc*Math.min(64,innerWidth*.04)
    const y=mix(topY,pose.y,a)+arc*Math.min(52,innerHeight*.055)
    const turn=mix(angle,pose.angle,a)+arc*.112
    const size=mix(scale,pose.slotWidth*.94/w,a)
    const feed=smooth(pct(t,525,905))
    guide.style.transform=`translate3d(${x-w/2}px,${y}px,0) rotate(${turn}rad) scale(${size})`
    guide.style.setProperty('--contact',smooth(pct(t,425,535))*(1-smooth(pct(feed,.91,1))))
    card.style.transform=`translateY(${-feed*100}%)`
  }
  move(0,{x:topX,y:topY,angle,slotWidth:w})
  return move
}

function throughDisplay(screen,pose,t) {
  const p=smooth(pct(t,openAt,zoomEnd-50))
  const u=Math.min(1,Math.max(pose.width/innerWidth,pose.height/innerHeight))
  const scale=mix(u,1,.05)
  const edgeX=Math.max(0,(innerWidth-pose.width/scale)/2)
  const edgeY=Math.max(0,(innerHeight-pose.height/scale)/2)
  screen.style.transform=`scale(${scale})`
  screen.style.clipPath=`inset(${edgeY}px ${edgeX}px round ${(1-p)*.7}em)`
  screen.style.opacity=p
}

export async function feedFilm(el,screen,change,sound) {
  if(!el?.isConnected||motion.matches||document.hidden)return change()
  readyProjector()
  const machine=await projection
  const selected=Number(el.dataset.val)
  const stage=document.createElement('div')
  stage.style.setProperty('--match',ticketInfo(selected).base)
  stage.className='slot-scene'
  stage.innerHTML=`<div class="slot-backdrop"></div><button type="button" class="btn minor skip-spin">건너뛰기 ${icon('next')}</button>`
  const reader=machine?.valid()?machine:flatMachine()
  const device=reader.canvas
  stage.append(device)
  document.body.append(stage)
  const fly=carry(el,stage)
  const skip=stage.querySelector('button')
  const wasInert=screen.inert
  screen.inert=true
  const started=performance.now()
  const events=new AbortController()
  let raf,opened=false
  const notes=[[703,'feed'],...stops.map((ms,i)=>[ms,'bell'+(i+1)])]
  try {
    await new Promise((resolve,reject)=>{
      const cancel=event=>{
        if(event.type!=='keydown'||event.key==='Escape'||event.key===' ')resolve()
      }
      const opts={signal:events.signal}
      skip.addEventListener('click',cancel,opts)
      document.addEventListener('keydown',cancel,opts)
      document.addEventListener('visibilitychange',cancel,opts)
      motion.addEventListener('change',cancel,opts)
      function frame(now){
        const t=now-started
        if(t>=zoomEnd||document.hidden||motion.matches){resolve();return}
        try{
          const pose=reader.draw(t,selected)
          device.style.opacity=pct(t,0,260)
          fly(t,pose)
          while(notes.length&&t>=notes[0][0])sound(notes.shift()[1])
          if(t>=openAt){
            if(!opened) {
              opened=true
              change()
              screen.classList.add('in-projector')
            }
            throughDisplay(screen,pose,t)
          }
          raf=requestAnimationFrame(frame)
        }catch(e){reject(e)}
      }
      raf=requestAnimationFrame(frame)
    })
  } catch(error) {
    console.warn('projector',error)
  } finally {
    events.abort()
    cancelAnimationFrame(raf)
    stage.remove()
    screen.classList.remove('in-projector')
    for(const key of ['transform','clip-path','opacity'])screen.style.removeProperty(key)
    screen.inert=wasInert
    if(!opened)change()
    screen.focus({preventScroll:true})
  }
}
