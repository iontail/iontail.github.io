import {badgeIcon} from './arcade.js'
import {stopTick,tickSound} from './ticking.js'

const enabledKey='cinema.v1.sound',levelKey='cinema.v1.volume'
const storedLevel=()=>Math.min(100,Math.max(1,Number(localStorage.getItem(levelKey))||100))
let level=storedLevel(),muted=localStorage.getItem(enabledKey)==='off'
let audio,master,anchor
export const siteVolume=()=>muted?0:level

export function unlockAudio() {
  if (!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    master=audio.createGain()
    master.gain.value=siteVolume()/100
    master.connect(audio.destination)
  }
  if (audio.state!=='running') audio.resume().catch(()=>{})
  return audio
}
const sounds={tap:[380,610],ticket:[440,720,880],success:[523,659,784,1046],shutter:[440,330,294],talk:[523,659,784],ready:[587,880],feed:[150,247],bell1:[523],bell2:[659],bell3:[784],bell4:[1046,1318]}
export function chime(name='tap') {
  if (muted||document.hidden||!unlockAudio()) return
  sounds[name].forEach((hz,i)=>{
    const wave=audio.createOscillator(),gain=audio.createGain()
    const t=audio.currentTime+i*(name==='tap'?.04:.085)
    wave.type='triangle'
    wave.frequency.value=hz
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(.075,t+.008)
    gain.gain.exponentialRampToValueAtTime(.0001,t+.14)
    wave.connect(gain).connect(master)
    wave.start(t)
    wave.stop(t+.15)
  })
}
export function tick(beat) {
  if(!muted&&audio?.state==='running')tickSound(audio,beat,master)
}

// Some mobile browsers only allow volume changes via Web Audio.
export function videoLevel(video) {
  video.volume=.5
  if(video.volume===.5)return value=>{video.volume=siteVolume()*value/10000}
  const context=unlockAudio()
  if(!context)return null
  const channel=context.createGain()
  context.createMediaElementSource(video).connect(channel).connect(master)
  return value=>{channel.gain.value=value/100}
}

const panel=document.createElement('section')
panel.id='site-volume'
panel.hidden=true
panel.setAttribute('aria-label','사이트 음량 조절')
panel.innerHTML=`<div><label for="site-level">사이트 음량</label><output for="site-level"></output></div>
  <div><button type="button" class="btn sound-key"></button>
  <input id="site-level" type="range" min="0" max="100" step="1"></div>`
document.body.append(panel)
const knob=panel.querySelector('input'),meter=panel.querySelector('output'),toggle=panel.querySelector('button')
const title=()=>`사이트 음량 ${siteVolume()}%${muted?', 음소거 중':''}`
const glyph=()=>badgeIcon(muted?'mute':'sound')

export function soundKey(style='btn sound-key') {
  return `<button type="button" class="${style}" data-act="sound" title="사이트 음량 조절"
    aria-label="${title()}" aria-controls="site-volume" aria-expanded="false">${glyph()}</button>`
}
export function syncSound() {
  const button=document.querySelector('[data-act=sound]')
  if(button) {
    button.innerHTML=glyph()
    button.setAttribute('aria-label',title())
  }
  knob.value=siteVolume()
  meter.textContent=siteVolume()+'%'
  knob.setAttribute('aria-valuetext',meter.textContent)
  knob.style.setProperty('--level',meter.textContent)
  toggle.innerHTML=glyph()
  toggle.title=muted?'소리 켜기':'음소거'
  toggle.setAttribute('aria-label',toggle.title)
}
function applyVolume() {
  if(muted)stopTick()
  if(master)master.gain.setTargetAtTime(siteVolume()/100,audio.currentTime,.008)
  syncSound()
  window.dispatchEvent(new Event('sitevolumechange'))
}
function setVolume(value) {
  if(value)level=value
  muted=value===0
  localStorage.setItem(levelKey,level)
  localStorage.setItem(enabledKey,muted?'off':'on')
  if(!muted)unlockAudio()
  applyVolume()
}
export function restoreVolume(){setVolume(level)}

function positionPanel() {
  if (!anchor)return
  const r=anchor.getBoundingClientRect()
  const centre=r.left+r.width/2
  const x=Math.max(12,Math.min(innerWidth-panel.offsetWidth-12,centre-panel.offsetWidth/2))
  panel.style.left=x+'px'
  panel.style.top=r.bottom+12+'px'
  panel.style.setProperty('--pointer',centre-x+'px')
}
export function closeVolume() {
  if(!anchor)return
  anchor.setAttribute('aria-expanded','false')
  anchor=null
  panel.hidden=true
}
export function showVolume(button) {
  if(anchor)return closeVolume()
  anchor=button
  panel.hidden=false
  button.setAttribute('aria-expanded','true')
  syncSound()
  positionPanel()
  if(button.matches(':focus-visible'))knob.focus({preventScroll:true})
}

knob.oninput=()=>setVolume(knob.valueAsNumber)
knob.onchange=()=>chime()
toggle.onclick=()=>{
  setVolume(muted?level:0)
  chime()
}
window.addEventListener('resize',positionPanel)
for(const name of ['pointerdown','focusin']){
  document.addEventListener(name,event=>{
    if(anchor&&!anchor.contains(event.target)&&!panel.contains(event.target))closeVolume()
  })
}
document.addEventListener('keydown',event=>{
  if(anchor&&event.key==='Escape'){
    event.preventDefault()
    anchor.focus({preventScroll:true})
    closeVolume()
  }
})
window.addEventListener('storage',event=>{
  if(event.key!==levelKey&&event.key!==enabledKey)return
  muted=localStorage.getItem(enabledKey)==='off'
  level=storedLevel()
  applyVolume()
})
