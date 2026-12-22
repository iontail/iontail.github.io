import {icon,crew} from './pixels.js'
import {siteVolume,videoLevel,restoreVolume} from './sound.js'
import {badgeIcon,loading} from './arcade.js'
import {displayCorners,enter,leaveLobby,resumeLobby} from './lobby.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const button=(name,label,glyph)=>`<button type="button" class="video-${name}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`
const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')

function frame() {
  const dialog=document.createElement('dialog')
  dialog.className='cinema-player'
  dialog.setAttribute('aria-label','설명 영상')
  dialog.innerHTML=`<div class="player-box opening">
    <div class="video-stage" tabindex="-1" autofocus>
      <video playsinline preload="auto" aria-label="너 뭐 봤어? 설명 영상"></video>
      <div class="loading">${loading('영상 준비 중')}</div>
      <div class="missing" role="status" hidden>${crew('working')}<h1>설명 영상 준비 중</h1></div>
      <div class="replay" hidden><button type="button" class="btn gold"></button></div>
    </div>
    <div class="video-heading">
      <span>${badgeIcon('camera')}설명 영상</span><i aria-hidden="true"></i>
      ${button('close','영상 닫기','close')}
    </div>
    <div class="video-options" role="group" aria-label="영상 조작">
      ${button('play','재생','play')}
      ${button('restart','처음부터 다시 보기','replay')}
      <span class="video-time">00:00</span>
      <input class="video-seek" type="range" min="0" value="0" step="0.1" aria-label="영상 재생 위치" disabled>
      <span class="video-total">00:00</span>
      ${button('sound','영상 음소거','sound')}
      <input class="video-volume" type="range" min="0" max="100" value="100" aria-label="영상 음량">
      ${button('full','전체화면','fullscreen')}
    </div>
  </div>`
  return dialog
}

// Project the two centre lines of the tilted glass onto the video.
function glassPose(box) {
  const [a,b,c,d]=displayCorners()
  const {width,height,left,top}=box.getBoundingClientRect()
  const axis=(i,start,size)=>[
    (b[i]+c[i]-a[i]-d[i])/(2*width),
    (c[i]+d[i]-a[i]-b[i])/(2*height),
    (a[i]+b[i]+c[i]+d[i])/4-start-size/2
  ]
  const [xx,xy,x]=axis(0,left,width),[yx,yy,y]=axis(1,top,height)
  return `matrix(${xx},${yx},${xy},${yy},${x},${y})`
}

function changeButton(el,label,glyph) {
  if(el.title===label)return
  el.title=label
  el.setAttribute('aria-label',label)
  el.innerHTML=icon(glyph)
}

export function openPlayer(trigger) {
  const dialog=frame()
  const find=selector=>dialog.querySelector(selector)
  const box=find('.player-box'),video=find('video')
  const play=find('.video-play'),restart=find('.video-restart')
  const seek=find('.video-seek'),elapsed=find('.video-time'),total=find('.video-total')
  const mute=find('.video-sound'),volume=find('.video-volume'),full=find('.video-full')
  const load=find('.loading'),replay=find('.replay'),middle=find('.replay button')
  const events=new AbortController()
  const opts={signal:events.signal}
  let idle,zoom,closing=false,failed=false,exitTime=-Infinity
  let clip=100,silent=false,started=false,buffering
  const setClip=videoLevel(video)

  function reveal() {
    clearTimeout(idle)
    box.classList.remove('idle')
    if (!video.paused&&!closing) idle=setTimeout(()=>box.classList.add('idle'),2000)
  }
  function syncTime() {
    if (!Number.isFinite(video.duration)||!video.duration) return
    seek.disabled=false
    seek.max=video.duration
    seek.value=video.currentTime
    elapsed.textContent=timecode(video.currentTime)
    total.textContent=timecode(video.duration)
    const fraction=100*video.currentTime/video.duration
    box.style.setProperty('--played',fraction+'%')
    seek.setAttribute('aria-valuetext',elapsed.textContent+' / '+total.textContent)
  }
  function syncSound() {
    const disabled=!siteVolume()
    video.muted=disabled||silent
    setClip?.(clip)
    volume.disabled=disabled
    const level=video.muted?0:clip
    volume.value=level
    volume.style.setProperty('--level',level+'%')
    volume.setAttribute('aria-valuetext',level+'%')
    mute.title=disabled?'사이트 소리 켜기':level?'영상 음소거':'영상 소리 켜기'
    mute.setAttribute('aria-label',mute.title)
    mute.innerHTML=icon(level?'sound':'mute')
  }
  function syncPlayback() {
    if (closing||failed)return
    const paused=video.paused
    if(!paused)started=true
    clearTimeout(buffering)
    load.hidden=true
    replay.hidden=!paused||(started&&!video.ended)
    if(!replay.hidden)middle.innerHTML=video.ended?icon('replay')+'다시 보기':icon('play')+'재생'
    changeButton(play,paused?'재생':'일시정지',paused?'play':'pause')
    reveal()
  }
  function missing() {
    if (closing)return
    failed=true
    clearTimeout(buffering)
    clearTimeout(idle)
    box.classList.remove('idle')
    video.hidden=load.hidden=replay.hidden=find('.video-options').hidden=true
    find('.missing').hidden=false
    find('.video-close').focus({preventScroll:true})
  }
  function start() {
    if (failed||closing)return
    if(video.ended) video.currentTime=0
    video.play().catch(error=>{
      if (error.name==='NotAllowedError')syncPlayback()
      else if (error.name!=='AbortError')missing()
    })
  }
  function toggle() {
    if(video.paused) start()
    else video.pause()
  }
  function syncFull() {
    const expanded=document.fullscreenElement===box
    if (!expanded)exitTime=performance.now()
    changeButton(full,expanded?'전체화면 종료':'전체화면',expanded?'fit':'fullscreen')
    reveal()
  }
  function expand() {
    if (document.fullscreenElement===box) return document.exitFullscreen()
    if (box.requestFullscreen&&document.fullscreenEnabled) {
      return box.requestFullscreen().catch(()=>video.webkitEnterFullscreen?.())
    }
    video.webkitEnterFullscreen?.()
  }

  async function dismiss() {
    if(closing)return
    closing=true
    clearTimeout(buffering)
    clearTimeout(idle)
    video.pause()
    events.abort()
    if(document.fullscreenElement===box)await document.exitFullscreen().catch(()=>{})
    resumeLobby(trigger.closest('#game'))
    dialog.classList.remove('lit')
    box.classList.add('closing')
    if (!reduced.matches&&!document.hidden) {
      const current=getComputedStyle(box).transform
      zoom?.cancel()
      const collapse=box.animate([
        {transform:current,opacity:1},
        {opacity:1,offset:.83},
        {transform:glassPose(box),opacity:0}
      ],{duration:410,easing:'cubic-bezier(.48,.04,.24,1)',fill:'forwards'})
      await collapse.finished
    }
    dialog.close()
  }

  for (const name of ['durationchange','timeupdate','seeked']) video.addEventListener(name,syncTime,opts)
  for (const name of ['playing','pause','ended']) video.addEventListener(name,syncPlayback,opts)
  video.addEventListener('seeked',()=>{if(video.paused)syncPlayback()},opts)
  video.addEventListener('waiting',()=>{
    clearTimeout(buffering)
    buffering=setTimeout(()=>{if(!video.paused&&video.readyState<3)load.hidden=false},180)
  },opts)
  video.addEventListener('error',missing,opts)
  window.addEventListener('sitevolumechange',syncSound,opts)
  for (const el of [play,video,middle]) el.onclick=toggle
  box.addEventListener('click',event=>{
    if(!closing&&event.detail&&event.target.closest('button'))find('.video-stage').focus({preventScroll:true})
  },opts)
  restart.onclick=()=>{video.currentTime=0;start()}
  seek.oninput=()=>{video.currentTime=seek.valueAsNumber;syncTime()}
  mute.onclick=()=>{
    if(!siteVolume()){
      silent=false
      restoreVolume()
    }else{
      silent=!silent
      syncSound()
    }
  }
  volume.oninput=()=>{
    if(volume.valueAsNumber)clip=volume.valueAsNumber
    silent=!volume.valueAsNumber
    syncSound()
  }
  full.hidden=!(box.requestFullscreen&&document.fullscreenEnabled||video.webkitEnterFullscreen)
  full.onclick=expand
  document.addEventListener('fullscreenchange',syncFull,opts)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()},opts)
  find('.video-close').onclick=dismiss
  dialog.onclick=event=>{
    if(event.target!==dialog)return
    const rail=find('.video-options').getBoundingClientRect()
    if(event.clientY>=rail.top&&event.clientY<=rail.bottom&&event.clientX>=rail.left&&event.clientX<=rail.right)return
    dismiss()
  }
  dialog.oncancel=event=>{
    event.preventDefault()
    if(document.fullscreenElement===box)document.exitFullscreen()
    else if(performance.now()-exitTime>250)dismiss()
  }
  for(const name of ['pointermove','pointerdown','focusin','input'])dialog.addEventListener(name,reveal,opts)
  dialog.onkeydown=event=>{
    if(closing||failed||event.altKey||event.ctrlKey||event.metaKey)return
    reveal()
    const key=event.key.toLowerCase()
    if (key==='escape'&&document.fullscreenElement===box){
      event.preventDefault()
      document.exitFullscreen()
      return
    }
    if(key===' '&&event.target.closest('button')&&event.target.matches(':focus-visible'))return
    if (key===' '||key==='k')toggle()
    else if (key==='m')mute.click()
    else if (key==='f')full.click()
    else if ((key==='arrowright'||key==='arrowleft')&&event.target!==volume&&!seek.disabled)
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(key==='arrowright'?5:-5)))
    else return
    event.preventDefault()
  }
  volume.hidden=!setClip
  syncSound()
  enter('practice')
  document.body.append(dialog)
  dialog.showModal()
  const from=glassPose(box)
  dialog.classList.add('lit')
  video.src='./media/practice.mp4?v=8'
  start()
  zoom=box.animate([
    {transform:from,opacity:0},
    {opacity:1,offset:.16},
    {transform:'none',opacity:1}
  ],{duration:reduced.matches?0:570,easing:'cubic-bezier(.34,.01,.14,1)'})
  zoom.onfinish=()=>{
    if (closing)return
    leaveLobby()
    box.classList.remove('opening')
    reveal()
  }
  return new Promise(resolve=>{
    dialog.onclose=()=>{
      clearTimeout(idle)
      events.abort()
      video.pause()
      video.removeAttribute('src')
      video.load()
      dialog.remove()
      trigger.focus({preventScroll:true})
      resolve()
    }
  })
}
