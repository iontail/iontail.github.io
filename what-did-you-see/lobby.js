import {icon,crew} from './pixels.js'
import {soundKey} from './sound.js'
import {badgeIcon,loading} from './arcade.js'
let scene,device

function ribbon() {
  return `<svg class="ribbon" aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="none">
    <defs><path id="reel" d="M-70 706C240 886 468 884 780 755S1210 372 1555 340"/></defs>
    <g fill="none">
      <use href="#reel" stroke="#243a72" stroke-width="106"/>
      <use href="#reel" stroke="#fff6df" stroke-width="72" stroke-dasharray="92 9"/>
      <use href="#reel" y="-44" stroke="#fff6df" stroke-width="8" stroke-dasharray="12 10"/>
      <use href="#reel" y="44" stroke="#fff6df" stroke-width="8" stroke-dasharray="12 10"/>
    </g>
  </svg>`
}
export function lobby(root) {
  root.innerHTML=`<section class="lobby hero boot" data-enter>
    ${ribbon()}
    <div class="decor" aria-hidden="true">${icon('spark')}${icon('spark')}${icon('spark')}${icon('spark')}</div>
    <div class="wrap">
    <div class="brand"><h1><span class="readable">너 뭐 봤어? | 4인 협동 영화 추리 게임</span><img src="./logotype.svg" width="724" height="504" alt=""></h1>
      <p>한 명에 한 장씩. 다 같이 영화 제목을 맞혀 봐!</p></div>
    <div class="shadow" aria-hidden="true"></div>
    <canvas aria-hidden="true"></canvas>
    <div class="machine" role="group" aria-label="발권기 메뉴">
      <div class="machine-display">${crew()}</div>
      <button data-act="players" aria-label="플레이어 입장">플레이어 입장 ${icon('next')}</button>
      <button data-act="practice" aria-label="설명 영상" aria-haspopup="dialog">${icon('play')} 설명 영상</button>
      <button data-act="admin" aria-label="관리자 모드">관리자 모드</button>
    </div>
    <div class="utilities">
      ${soundKey('')}
      <button data-act="fullscreen" aria-label="전체화면">${badgeIcon('screen')}</button>
    </div>
    </div>
  </section>`
  scene=root.firstElementChild
  const fallback=()=>{
    scene.classList.remove('boot')
    scene.classList.add('rest')
    scene.style.setProperty('--brand',1)
  }
  Promise.all([import('./machine.js'),document.fonts.load('900 32px Screen'),document.fonts.load('700 32px Arcade').catch(()=>null)]).then(([module])=>{
    if(!scene.isConnected)return fallback()
    device=module.buildMachine(scene)
    if(!device)fallback()
  }).catch(error=>{console.warn('3D',error);fallback()})
}
export function leaveLobby() {device?.stop()}
export function resumeLobby(root) {
  if (!scene) return false
  if (scene.parentElement!==root) root.append(scene)
  device?.resume()
  return true
}
export function enter(key) {return device?.enter(key)}
export function displayCorners() {
  if (device?.valid() && device.glassCorners()) return device.glassCorners()
  const {left,right,top,bottom}=scene.querySelector('.machine-display').getBoundingClientRect()
  return [[left,top],[right,top],[right,bottom],[left,bottom]]
}

// Keep the live glass above the destination until its last LEDs open.
export async function enterMenu(name,root,change,sound) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(reduced.matches||document.hidden){
    leaveLobby()
    return change()
  }
  const sheet=document.createElement('div')
  sheet.className='entry-trip transfer'
  const label=name==='players'?'티켓 준비 중':'진행 준비 중'
  const live=device?.valid()
  sheet.innerHTML=`${live?`<span class="readable" role="status">${label}</span>`:loading(label)}
    <button type="button" class="skip-entry">건너뛰기 ${icon('next')}</button>`
  document.body.append(sheet)
  root.inert=true
  let opened=false,cancel
  function open() {
    if(opened)return
    opened=true
    if(live){
      scene.classList.add('through')
      scene.inert=true
      sheet.prepend(scene)
    }
    change()
    if(live)root.querySelector('.tickets')?.classList.add('arriving')
  }
  const events=new AbortController()
  const opts={signal:events.signal}
  const skip=()=>cancel?.()
  sheet.querySelector('button').addEventListener('click',skip,opts)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key===' '){
      e.preventDefault()
      skip()
    }
  },opts)
  reduced.addEventListener('change',skip,opts)
  document.addEventListener('visibilitychange',skip,opts)
  try {
    if(live){
      cancel=device.cancel
      await device.enter(name,open,sound)
    }else{
      const glass=scene.querySelector('.machine-display').getBoundingClientRect()
      const origin=`${glass.left+glass.width/2}px ${glass.top+glass.height/2}px`
      sheet.style.setProperty('--origin',origin)
      sheet.classList.add('flat-entry')
      sheet.querySelector('.dot-load').classList.add('on')
      await new Promise(done=>{
        const timer=setTimeout(done,1400)
        cancel=()=>{clearTimeout(timer);done()}
      })
    }
  } finally {
    events.abort()
    leaveLobby()
    scene.classList.remove('through')
    scene.inert=false
    sheet.remove()
    root.inert=false
    openIfNeeded()
  }
  function openIfNeeded(){
    if(!opened)change()
    const field=root.querySelector('#password')
    const focus=field&&matchMedia('(pointer:fine)').matches?field:root
    focus.focus({preventScroll:true})
  }
}
