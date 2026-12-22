import {ticketCount,ticketInfo} from './arcade.js'

export const stops=[1430,1542,1654,1766]
export const zoomStart=2200
export const zoomEnd=zoomStart+690
// Aim at the third emblem instead of the gap between reels on tall screens.
export function focusOffset(zoom,width,height) {
  const pan=clamp((zoom-.16)/.5)
  return .59*clamp((1.25-width/height)*2)*pan*pan*(3-2*pan)
}

const travel=[7,10,8,11]
const clamp=x=>Math.max(0,Math.min(1,x))

// A position of n centres the nth ticket on the front of the drum.
export function position(ms,column,selected) {
  const start=752+column*26, stop=stops[column]
  const u=clamp((ms-start)/(stop-start))
  const brake=(1-u)**2*(1+1.65*u)
  const settle=clamp((ms-stop)/110)
  return selected-travel[column]*brake+.065*Math.sin(2*Math.PI*settle)*(1-settle)**2
}

export const paperWidth=256
export const cellHeight=346
export const paperHeight=cellHeight*ticketCount

// Print one continuous band. Both renderers use the exact ticket silhouettes.
export function printStrip(c) {
  const ink='#091632'
  c.fillStyle='#fff2d4'
  c.fillRect(0,0,paperWidth,paperHeight)
  for(let i=0;i<ticketCount;i++){
    const {path,base,light,shadow}=ticketInfo(i)
    const mark=new Path2D(path)
    c.save()
    c.translate(0,i*cellHeight)
    c.fillStyle='#e9d2a4'
    c.fillRect(0,0,paperWidth,4)
    c.fillRect(0,cellHeight-3,paperWidth,3)
    c.fillStyle='#fffdf0'
    c.fillRect(0,4,paperWidth,4)
    c.translate(32,cellHeight/2-100)
    c.scale(12,12)
    c.lineWidth=1.45
    c.strokeStyle=ink
    c.translate(0,.55)
    c.stroke(mark)
    c.fillStyle=ink
    c.fill(mark)
    c.translate(0,-.55)
    c.stroke(mark)
    c.fillStyle=shadow
    c.fill(mark)
    c.clip(mark)
    c.translate(0,-.85)
    c.fillStyle=light
    c.fill(mark)
    c.clip(mark)
    c.translate(0,1.35)
    c.fillStyle=base
    c.fill(mark)
    c.restore()
  }
}
