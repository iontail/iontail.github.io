import {friend,crew,icon,iconPaths} from './pixels.js'

const inks = {
  k:'#081431', w:'#fffde7', s:'#bfd4fa', b:'#3380ff', d:'#2447ba',
  y:'#ffd447', a:'#ff922c', r:'#fc573d', p:'#ff8fb3', m:'#63f2c8', t:'#049e91'
}

// All of the miniatures use the same square-pixel grid as the four players.
const art = {
  lock:[
    '     kkkkkk     ',
    '    kwwwwwsk    ',
    '   kwsssssbdk   ',
    '   kwskkkkbdk   ',
    '   kssk  kbdk   ',
    '   kssk  kbdk   ',
    ' kkkkkkkkkkkkkk ',
    ' kywwwwwwwwyyak ',
    ' kwyyyyyyyyyyak ',
    ' kyyyyykkyyyyak ',
    ' kyyyykkkkyyyak ',
    ' kyyyyykkyyyyak ',
    ' kyyyyykkyyyyak ',
    ' kyyyyyyyyyyyak ',
    ' kaaaaaaaaaaaak ',
    '  kkkkkkkkkkkk  '
  ],
  cup:[
    '  kkkkkkkkkkkk  ',
    '  kywwwwwwwwyk  ',
    'kkkyyyyyyyyyakkk',
    'kykywyyyyyyyakak',
    'kykywyyaayyyakak',
    'kakayyaaayyakkak',
    ' kaykyyyyyyakak ',
    '  kkkayyyyakkk  ',
    '     kaaaak     ',
    '      kyak      ',
    '     kkyakk     ',
    '    kywwwyak    ',
    '   kkkkkkkkkk   ',
    '   kdbbbbbbdk   ',
    '  kkddyyyyddkk  ',
    '  kkkkkkkkkkkk  '
  ],
  sound:[
    '      kk        ',
    '     kyyk   kk  ',
    '    kywyk   kbk ',
    '   kywwyk k  kbk',
    'kkkywwwykkbk kbk',
    'kmkywwwyk kbkkbk',
    'kmkywwwyk kbkkbk',
    'ktkywyyyk kbkkbk',
    'ktkywyyyk kbkkbk',
    'ktkyyyyak kbkkbk',
    'kkkyyyyak kbkkbk',
    '   kayyak k  kbk',
    '    kaayk   kbk ',
    '     kaak   kk  ',
    '      kk        ',
    '                '
  ],
  screen:[
    'kkkkkkkkkkkkkkkk',
    'kbbbbbbbbbbbbbdk',
    'kbwwwwbbbbwwwwdk',
    'kbwbbbbbbbbbbwdk',
    'kbwbbbbbbbbbbwdk',
    'kbwbbbbbbbbbbwdk',
    'kbbbbbbbbbbbbbdk',
    'kbbbbbbbbbbbbbdk',
    'kbwbbbbbbbbbbwdk',
    'kbwbbbbbbbbbbwdk',
    'kbwwwwbbbbwwwwdk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
    '      kssk      ',
    '    kssssssk    ',
    '    kkkkkkkk    '
  ],
  gear:[
    '      kkkk      ',
    '  kk  kwwk  kk  ',
    ' ksskkkwwkkkssk ',
    ' kswsssssssswsk ',
    '  kswsssssswsk  ',
    '  kssskkkksssk  ',
    'kkwsskddddksswkk',
    'kwwsskdbbdksswwk',
    'ksssskdbbdkssssk',
    'kkssskddddkssskk',
    '  kssskkkksssk  ',
    '  kssssssssssk  ',
    ' ksssbssssbsssk ',
    ' kbbkkksskkkbbk ',
    '  kk  kbbk  kk  ',
    '      kkkk      '
  ],
  home:[
    '       kk       ',
    '      krrk      ',
    '     krwwrk kk  ',
    '    krwrrrrkak  ',
    '   krwrrrrrark  ',
    '  krwrrrrrrrark ',
    ' krwrrrrrrrrrark',
    'krrraaaaaaaarrkk',
    'kkkwwwwwwwwwkkk ',
    '  kwwwwwwwwwk   ',
    '  kwwkkkkwwwk   ',
    '  kwwkbbkwwwk   ',
    '  kwwkbykwwwk   ',
    '  ksskddksssk   ',
    '  kkkkkkkkkkk   ',
    '                '
  ],
  camera:[
    '   kkk   kkk    ',
    '  kwwwk kwwwk   ',
    ' kwsbwskwsbwsk  ',
    ' kwbdbwkwbdbwk  ',
    '  kwswk kwswk   ',
    '   kkk   kkk    ',
    ' kkkkkkkkkkk  kk',
    ' kbwwwwwwwbk ksk',
    ' kbbyybbbbbkkswk',
    ' kbbbbbbbbbdkswk',
    ' kdbbbbbbbdkkswk',
    ' kdddddddddk ksk',
    ' kkkkkkkkkkk  kk',
    '     kssk       ',
    '    kssssk      ',
    '   kkkkkkkk     '
  ]
}
function tile(rows) {
  const paths={}
  for (const [y,row] of rows.entries()) {
    for(const [x,cell] of [...row].entries()) {
      if (!inks[cell]) continue
      paths[cell]=(paths[cell]||'')+`M${x} ${y}h1v1h-1Z`
    }
  }
  return Object.entries(paths).map(([c,d])=>`<path fill="${inks[c]}" d="${d}"/>`).join('')
}
const artCache={}
export function badgeIcon(name) {
  if(name==='mute')return `<span class="muted">${badgeIcon('sound')}${icon('close')}</span>`
  if(!art[name])return icon(name)
  return artCache[name]??=`<svg class="icon badge-${name}" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">${tile(art[name])}</svg>`
}

const ticketStyles=[
  ['별','star','#ffd045','#ffef9a','#d47c10'],
  ['하트','heart','#ff857d','#ffd6b6','#da3c56'],
  ['클로버','clover','#60e7be','#ccffe1','#099e91'],
  ['번개','bolt','#78bfff','#d9faff','#3466da'],
  ['달','moon','#ffa5d2','#ffe1f1','#da528d'],
  ['해','sun','#ffa64c','#ffe396','#e64e27']
]
const emblems={
  heart:'M2 3H4V2H7V4H9V2H12V3H14V5H15V9H13V11H11V13H9V15H7V13H5V11H3V9H1V5H2Z',
  clover:'M4 1H6V2H7V5H8V2H9V1H12V2H14V4H15V6H14V7H11V8H14V9H15V11H14V13H11V12H10V10H9V13H10V15H8V14H7V10H6V12H5V13H2V12H1V9H2V8H5V7H2V6H1V3H2V2H4Z',
  bolt:'M9 0H14V2H12V4H10V6H15V8H13V10H11V12H9V14H7V16H4V14H5V12H6V9H1V7H3V5H5V3H7V2H9Z',
  moon:'M5 1H10V3H7V5H6V9H8V10H13V8H15V11H14V13H12V14H10V15H5V14H3V12H2V10H1V5H2V3H4V2H5ZM12 1H13V3H15V4H13V6H12V4H10V3H12Z',
  sun:'M7 0H9V3H7ZM7 13H9V16H7ZM0 7H3V9H0ZM13 7H16V9H13ZM2 2H4V4H2ZM12 2H14V4H12ZM2 12H4V14H2ZM12 12H14V14H12ZM6 4H10V5H11V6H12V10H11V11H10V12H6V11H5V10H4V6H5V5H6Z'
}
export const ticketCount=ticketStyles.length
export function ticketInfo(i) {
  const [label,shape,base,light,shadow]=ticketStyles[i%ticketStyles.length]
  const path=emblems[shape]??iconPaths[shape]
  const sign=`<svg class="icon i-${shape}" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`
  return {name:label+' 티켓',sign,shape,path,base,light,shadow,style:`--film:${base};--light:${light};--shade:${shadow}`}
}
export function ticketBadge(i,question,total) {
  const {name,style,sign}=ticketInfo(i)
  return `<span class="film-badge" style="${style}"><i>${sign}</i><b>${name}</b>${total?`<span>${question} / ${total}</span>`:''}</span>`
}

export function ticketRack(groups,used=[],selected=null,available=()=>true) {
  return `<div class="tickets ${groups.length>3?'six':''}">${groups.map((group,i)=>{
    const taken=used.includes(i)
    const waiting=!taken&&!available(i)
    const {name,style,sign}=ticketInfo(i)
    return `<button class="ticket ${taken?'taken':waiting?'waiting':''} ${i===selected?'chosen':''}" data-act="pick" data-val="${i}" style="--i:${i};${style}" aria-pressed="${i===selected}" ${taken||waiting?'disabled':''}>
      <span class="stub">
        <span class="print">${sign}<strong>${name}</strong></span>
        <span class="type-line"><i></i>${group.length}문제<i></i></span>
      </span>
      <span class="tear"><i></i><b>${taken?'사용 완료':waiting?'대기 중':'사용 가능'}</b></span>
      <span class="punch">${icon('check')}</span>
    </button>`
  }).join('')}</div>`
}

export function marqueeTitle(text) {
  return `<h1 class="marquee-title">${icon('spark')}<span>${text}</span>${icon('spark')}</h1>`
}

export function masthead() {
  return `<div class="marquee-art" aria-hidden="true">
    <div class="bulbs"></div>
    <div class="posters">${[0,1,2,3].map(i=>`<i>${friend(i)}</i>`).join('')}</div>
    <div class="bulbs"></div>
  </div>`
}

export function loading(label) {
  return `<div class="dot-load" role="status">${crew('loading-friends')}<b>${label}</b><i></i></div>`
}


const reduced=matchMedia('(prefers-reduced-motion: reduce)')

// Send a diagonal wave of square pixels over the old scene, then lift it off the new one.
export async function transfer(label,change,{quick=false,reverse=false}={}) {
  if (reduced.matches||document.hidden) return change()
  const panel=document.createElement('div')
  panel.className='transfer'
  panel.innerHTML=`<canvas aria-hidden="true"></canvas>${label?loading(label):''}`
  const canvas=panel.querySelector('canvas')
  const unit=Math.max(17,Math.round(Math.min(innerWidth,innerHeight)/27))
  const w=canvas.width=Math.ceil(innerWidth/unit)
  const h=canvas.height=Math.ceil(innerHeight/unit)
  const ctx=canvas.getContext('2d')
  const duration=quick?160:270
  const msg=panel.querySelector('.dot-load')
  const pause=label?(quick?195:405):0
  const palette=['#ffce36','#57e6bf','#2564f5','#164094','#091632']
  const edge=Array.from({length:w*h},(_,i)=>{
    const x=i%w,y=Math.floor(i/w)
    return (.68*x/w+.32*y/h)*.71+Math.random()*.1
  })
  document.body.append(panel)
  function wipe(out) {
    return new Promise(resolve=>{
      const start=performance.now()
      function frame(now) {
        const t=(document.hidden||reduced.matches)?1:Math.min(1,(now-start)/duration)
        ctx.clearRect(0,0,w,h)
        for(let i=0;i<edge.length;i++){
          const d=out?edge[i]-t+.19:t-edge[i]
          if(d<=0)continue
          ctx.fillStyle=palette[Math.min(4,Math.floor(d*25))]
          ctx.fillRect(reverse?w-i%w-1:i%w,Math.floor(i/w),1,1)
        }
        if(t<1)requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
  }
  try {
    await wipe(false)
    msg?.classList.add('on')
    await Promise.all([change(),new Promise(done=>setTimeout(done,pause))])
    msg?.classList.remove('on')
    await wipe(true)
  } finally {panel.remove()}
}
