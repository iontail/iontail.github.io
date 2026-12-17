import {colors,paint,sprite} from './pixels.js'
import {intermission} from './engine.js'

export const pauseCard=`<section class="interlude" role="status" aria-live="polite">
  <span>관찰 시간 종료. 이제 3분 동안 토의해!</span>
  <canvas aria-hidden="true"></canvas></section>`

// The mobile game, projector and 60p movie share this four-second animation.
export function drawInterlude(ctx,width,height,elapsed,still=false) {
  const t=still ? 2.7 : Math.max(0,elapsed*.001)
  const portrait=width/height<1.06
  const w=portrait?760:1540, h=portrait?925:842
  const scale=Math.min(width/w,height/h)
  const gold=colors[2],mint=colors[1],cream='#fff6df',ink='#030d25'
  const ease=(a,b)=>{
    const x=Math.min(1,Math.max(0,(t-a)/(b-a)))
    return x*x*(3-2*x)
  }
  const rect=(x,y,w,h,fill)=>{
    ctx.fillStyle=fill
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  const plate=(x,y,w,h,r,color)=>{
    rect(x+r,y,w-2*r,h,color)
    rect(x+r/2,y+r/2,w-r,h-r,color)
    rect(x,y+r,w,h-2*r,color)
  }
  const star=(x,y,k,color)=>{
    rect(x-k/2,y-k/2,k,k,color)
    rect(x-.14*k,y-k,.28*k,2*k,color)
    rect(x-k,y-.14*k,2*k,.28*k,color)
  }
  function label(text,y,size,fill,edge,dy) {
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='700 '+size+'px Arcade,ScreenFull,sans-serif'
    ctx.fillStyle=edge
    ctx.fillText(text,0,y+dy)
    ctx.fillStyle=fill
    ctx.fillText(text,0,y)
  }
  ctx.save()
  ctx.translate(width/2,height/2)
  ctx.scale(scale,scale)
  const exit=1-ease(3.50,4)
  ctx.globalAlpha*=exit
  const header=ease(.015,.51)
  ctx.save()
  ctx.translate(0,(portrait?-310:-269)+33*(1-header))
  ctx.globalAlpha*=header
  const size=portrait?78:109
  label('관찰 시간 종료',0,size,gold,'#854324',size*.085)
  const dx=ctx.measureText('관찰 시간 종료').width/2+size*.59
  for(const s of [-1,1]){
    star(s*dx,-7,size*.20,cream)
    if(!portrait){
      for(let j=0;j<4;j++)rect(s*(dx+63+27*j)-8,-11,16,13,'#4c78ba')
    }
  }
  ctx.restore()
  const y=portrait?31:14
  const length=portrait?664:1096
  ctx.save()
  ctx.globalAlpha*=ease(.07,.55)
  for(const side of [-1,1]) {
    const x=side*length*.5
    rect(x-4,y+83,8,30,'#4274c4')
    rect(-length*.5,y+94,length,9,'#3b62a9')
    rect(-length*.5,y+105,length,5,'#162c5a')
  }
  ctx.restore()
  for(let i=0;i<4;i++) {
    const s=portrait?8:12
    const x=(i-1.5)*(portrait?169:266)
    const pop=ease(.20+.087*i,.70+.087*i)
    const pulse=still?0:Math.sin((t-.2*i)*3.4)*5
    const up=ease(.77+i*.13,1.13+i*.13)
    const bounce=still?0:13*Math.sin(Math.PI*up)
    const eye=!still&&(t+i*.84)%3.1<.105
    const rows=sprite(i,eye,0,t>1.3&&i%2===0)
    ctx.save()
    ctx.globalAlpha*=pop
    ctx.translate(x,y+87-7*s+58*(1-pop)-bounce+pulse)
    for(const [j,row] of rows.entries())for(const [k,cell] of row.entries()){
      if(cell===' ')continue
      rect((k-8)*s-3,(j-7)*s-3,s+6,s+8,ink)
    }
    for(const [j,row] of rows.entries())for(const [k,cell] of row.entries()){
      if(cell!==' ')rect((k-8)*s,(j-7)*s,s+.8,s+.8,paint(i,cell))
    }
    ctx.translate(0,-s*7-62+20*(1-up))
    ctx.globalAlpha*=up
    if(portrait)ctx.scale(.87,.87)
    const tint=colors[i]
    plate(-68,-38,136,79,14,ink)
    plate(-63,-33,126,66,10,tint)
    rect(-20,28,32,15,tint)
    rect(-20,41,16,11,tint)
    for(let j=0;j<3;j++){
      const lift=still?0:6*Math.max(0,Math.sin(6*t-.84*j-1.8*i))
      rect((j-1)*29-8,-6-lift,16,15,ink)
    }
    ctx.restore()
  }
  const show=ease(1.02,1.49)
  ctx.save()
  ctx.translate(0,(portrait?291:254)+38*(1-show))
  ctx.globalAlpha*=show
  const fs=portrait?59:83
  label('이제 3분 동안 토의해!',0,fs,mint,'#104854',6)
  ctx.restore()
  ctx.restore()
}

export function drawPause(el,left,still) {
  const ratio=Math.min(devicePixelRatio||1,2,2200/Math.max(1,el.clientWidth))
  const w=Math.round(el.clientWidth*ratio), h=Math.round(el.clientHeight*ratio)
  if(!w||!h)return
  if(el.width!==w||el.height!==h) {
    el.width=w
    el.height=h
  } else if(still&&el.dataset.still&&document.fonts.status==='loaded')return
  const ctx=el.getContext('2d')
  ctx.clearRect(0,0,w,h)
  drawInterlude(ctx,w,h,intermission-left,still)
  el.dataset.still=still&&document.fonts.status==='loaded'?'yes':''
}
