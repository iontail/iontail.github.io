// A short mechanical strike with two resonances and a softer wooden tail.
function strike(audio,high,urgent) {
  const rate=audio.sampleRate
  const sample=audio.createBuffer(1,Math.ceil(rate*.105),rate)
  const values=sample.getChannelData(0)
  const note=(high?1350:950)*(urgent?1.14:1)
  const tau=2*Math.PI
  for(let i=0;i<values.length;i++) {
    const t=i/rate
    const snap=(Math.random()*2-1)*.075*Math.exp(-520*t)
    const metal=Math.sin(tau*note*2.31*t)*.047*Math.exp(-240*t)
    const wood=Math.sin(tau*note*t)*.082*Math.exp(-110*t)
    const body=Math.sin(tau*note*.43*t)*.057*Math.exp(-67*t)
    const bell=urgent?Math.sin(tau*(high?880:660)*t)*.052*Math.exp(-45*t):0
    values[i]=Math.min(t*2500,1)*(snap+metal+wood+body+bell)
  }
  return sample
}

const samples=new Map()
let current
export function stopTick() {
  current?.stop()
  current=null
}
export function tickSound(audio,beat,output) {
  const urgent=beat<=10000
  const period=beat<=3000?500:urgent?1000:2000
  const high=beat%period===0
  const index=Number(high)+2*Number(urgent)
  if(!samples.has(index))samples.set(index,strike(audio,high,urgent))
  const tick=audio.createBufferSource()
  tick.buffer=samples.get(index)
  tick.playbackRate.value=urgent?1+(10000-beat)/52000:1
  tick.connect(output)
  tick.start()
  current=tick
}
