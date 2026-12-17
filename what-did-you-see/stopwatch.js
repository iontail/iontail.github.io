import {observation,discussion} from './engine.js'
import {icon} from './pixels.js'

const leds=Array.from({length:60},(_,i)=>
  `<rect class="tick" x="117" y="4" width="6" height="6" transform="rotate(${i*6+3} 120 120)"/>`
).join('')

export function dial() {
  return `<div class="dial" role="timer">
    <svg class="ring" viewBox="0 0 240 240" aria-hidden="true" fill="none">
      <circle cx="120" cy="120" r="93" stroke="#20365d" stroke-width="24"/>
      <g class="disc" transform="rotate(-90 120 120)">
        <circle cx="120" cy="120" r="93" pathLength="1" stroke-width="24"/>
        <circle cx="120" cy="120" r="103.5" pathLength="1" stroke-width="3" stroke="#ffffff5c"/>
        <circle cx="120" cy="120" r="82.5" pathLength="1" stroke-width="3" stroke="#050b3638"/>
      </g>
      <g class="leds">${leds}</g>
    </svg>
    <div class="dial-center">
      <b>${icon('spark')}<span></span>${icon('spark')}</b>
      <strong></strong>
    </div>
  </div>`
}

export function mountDial(el) {
  const ticks=el.querySelectorAll('.tick')
  const label=el.querySelector('b span')
  const digits=el.querySelector('strong')
  let watching
  return time=>{
    el.style.setProperty('--fraction',time.portion)
    if (digits.textContent===time.text && time.watching===watching)return
    watching=time.watching
    digits.textContent=time.text
    label.textContent=time.watching?'사진 관찰':'토의 시간'
    el.classList.toggle('urgent',time.seconds<=10)
    if(!time.left||time.seconds>10)el.getAnimations().filter(a=>a.id==='pulse').forEach(a=>a.cancel())
    el.classList.toggle('talk',!time.watching)
    const duration=time.watching?observation:discussion
    const lit=Math.ceil(ticks.length*time.left/duration)
    ticks.forEach((tick,i)=>tick.classList.toggle('on',i<lit))
  }
}

export function jolt(el,beat) {
  const strong=beat<=3000
  const shift=strong?1.25:.82
  el.animate([0,-1,1,-.6,.5,0].map(amount=>({
    transform:`translateX(${shift*amount}%) rotate(${.5*amount}deg)`
  })),{id:'pulse',duration:strong?155:195,easing:'steps(9,end)'})
}
