import * as T from './lib/three.js'
import {colors,sprite,paint} from './pixels.js'

export const glass={w:4.69,h:2.35,y:1.415,z:1.204}
const question=['011110','110011','000011','001110','001100','000000','001100']
const spark=['00100','00100','11111','00100','00100']
const width=96,height=48

export function marquee() {
  const source=document.createElement('canvas')
  source.width=width
  source.height=height
  const c=source.getContext('2d',{alpha:false})
  const map=new T.CanvasTexture(source)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  const uniforms={picture:{value:map},tilt:{value:new T.Vector2()},stretch:{value:1},reveal:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec2 vUv;
      void main(){
        vUv=uv;
        vec2 p=uv*2.-1.;
        vec3 point=position;
        point.z+=.088*(1.-p.x*p.x)*(1.-p.y*p.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D picture;
      uniform float stretch,reveal;
      uniform vec2 tilt;
      void main(){
        vec2 p=vUv-.5;
        vec2 q=abs(p)*vec2(2.,1.)-vec2(.904,.404);
        float sd=length(max(q,0.))-.096;
        if(sd>0.)discard;
        vec2 pitch=vec2(96.,48.);
        vec2 field=p*stretch;
        vec2 loc=field*pitch+pitch*.5;
        vec2 cell=(floor(loc)+.5)/pitch;
        vec3 on=texture2D(picture,cell).rgb;
        float rad=length(fract(loc)-.5);
        float aa=clamp(.58*fwidth(loc.x),.018,.27);
        float dotMask=1.-smoothstep(.417-aa,.417+aa,rad);
        vec3 color=vec3(.017,.036,.087)+vec3(.052,.065,.10)*dotMask;
        color+=on*(.94*dotMask+.17*exp(-3.1*rad*rad));
        color+=.047*texture2D(picture,loc/pitch).rgb;
        float edge=smoothstep(-.069,.0,sd);
        color*=1.-.37*edge;
        float arc=p.y-.35+.32*p.x*p.x-.09*p.x-tilt.y*.048;
        float stripe=(1.-smoothstep(.008,.08,abs(arc)))*.52;
        float side=pow(max(0.,.63-.77*p.x+.08*tilt.x+.15*p.y),5.);
        float line=smoothstep(.215,.22,p.y-.38*p.x+tilt.x*.092);
        float glint=exp(-abs(arc-.045)*78.)*max(0.,.5-p.x);
        color+=reveal*vec3(.74,.88,1.)*(.14*side+.12*stripe+.125*glint+.045*line+.16*pow(edge,4.));
        gl_FragColor=vec4(color,1.);
      }`
  })
  function stamp(rows,x,y,color) {
    c.fillStyle=color
    rows.forEach((line,j)=>[...line].forEach((bit,i)=>{if(bit==='1')c.fillRect(x+i,y+j,1,1)}))
  }
  // Sample each font cell once, avoiding browser-dependent antialiasing at 12px.
  const letters=new Map()
  function glyph(letter) {
    if(letters.has(letter))return letters.get(letter)
    const tile=document.createElement('canvas')
    tile.width=tile.height=96
    const g=tile.getContext('2d')
    g.font='700 96px Arcade,Screen,sans-serif'
    g.fillText(letter,0,96)
    const {data}=g.getImageData(0,0,96,96)
    const dots=[]
    for(let y=0;y<12;y++)for(let x=0;x<12;x++) {
      if(data[4*((y*8+4)*96+x*8+4)+3]>=128)dots.push([x,y])
    }
    letters.set(letter,dots)
    return dots
  }
  function message(label,time) {
    let x=13
    for(const letter of label) {
      const age=time-840-(x-12)*4.45
      if(age>0){
        c.fillStyle=age<85?'#fffce2':'#ffd041'
        const baseline=21+Math.max(0,Math.ceil(2-age/32))
        for(const [i,j] of glyph(letter))c.fillRect(x+i,baseline+j,1,1)
      }
      x+=letter===' '?5:12
    }
    const n=Math.max(0,Math.min(18,Math.floor((time-990)/46)))
    for(let i=0;i<18;i++){
      c.fillStyle=i<n?(i===n-1?'#fff7b4':'#5cebc1'):'#203a64'
      c.fillRect(13+4*i,39,3,3)
    }
    if(time>1120){
      stamp(spark,4,time%560<300?24:25,'#ffbf32')
      stamp(spark,87,time%560<300?25:24,'#7abaff')
    }
  }
  function pixels(ms, intro, hover, label='', time=0) {
    c.fillStyle='#000'
    c.fillRect(0,0,width,height)
    for(let i=0;i<4;i++){
      const turn=(ms+1110*i)%4200
      const a=intro-i*145
      if (a<0) continue
      const open=intro>=1280
      const blink=open ? turn>3980&&turn<4120 : i===1 && a>620 && a<720
      const look=open?(turn<1950?0:turn<2800?1:-1):intro<650?0:intro<910?1:-1
      const dx=9+21*i
      const step=hover==='players'?170:280
      const lift=Math.min(1,Math.max(0,(time-510-i*48)/325))
      const hop=label?Math.max(0,1-Math.abs(time-1080-i*187)/155):0
      const bounce=Math.sin(ms/step+i*1.8)*(hover==='players'?2.4:1)
      const dy=17+(open?Math.round(bounce*(1-lift)-13*lift*(2-lift)-3*hop):0)
      const cells=sprite(i,blink&&!label,label?0:look,label?hop>.04||time<740:hover==='players')
      cells.forEach((row,y)=>row.forEach((cell,x)=>{
        if (cell===' ')return
        if (open && y<=Math.min(14,(intro-1280)*.055)) c.fillStyle=paint(i,cell)
        else if (cell==='e' && a>y*10) c.fillStyle=colors[i]
        else return
        c.fillRect(dx+x,dy+y,1,1)
      }))
    }
    if(label&&time>465){
      if(time>815)message(label,time)
    } else if (intro>935)stamp(question,83,9+Math.round(Math.sin(ms/260)),'#ffd94b')
    if (intro>=1400&&(!label||time<=465)) {
      stamp(spark,7,10,'#ffbe43')
      stamp(spark,62,6,'#82e6ff')
      stamp(spark,vis(ms)?29:30,34,'#ff8560')
      c.fillStyle='#628adb'
      for(let x=9;x<88;x+=3) if (x<27||x>37)c.fillRect(x,36,2,1)
      c.fillStyle='#e6dfbe'
      for(const [x,y] of [[14,34],[42,10],[82,33],[26,13]])c.fillRect(x,y,1,1)
      if(label){
        c.fillStyle='#5cebc1'
        for(let x=9;x<9+78*time/460;x+=3)c.fillRect(x,36,2,2)
      }
    }
    map.needsUpdate=true
  }
  return {material,uniforms,pixels}
}
const vis = ms => ms%1400>700
